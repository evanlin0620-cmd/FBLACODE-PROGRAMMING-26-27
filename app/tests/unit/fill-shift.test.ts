import { describe, expect, it, vi } from 'vitest'
import { makeWorld, type World } from './helpers'
import type { SessionUser } from '../../src/shared/types'
import { run } from '../../src/main/db'
import { inviteVolunteer, suggestVolunteers } from '../../src/main/services/profiles'
import { cancelActivity } from '../../src/main/services/activities'
import { signUp } from '../../src/main/services/signups'
import { myNotifications } from '../../src/main/services/log'

describe('fill-a-shift assist', () => {
  function setup(): { w: World; id: number; medic: SessionUser; medic2: SessionUser; other: SessionUser } {
    const w = makeWorld()
    const firstAid = w.skill('First aid')
    const id = w.activity({ title: 'Health Fair', capacity: 2 })
    run(w.db, 'INSERT INTO activity_skills (activity_id, skill_id) VALUES (?, ?)', id, firstAid)
    const [medic, medic2, other] = [
      w.volunteer('Ana Medic'),
      w.volunteer('Ben Medic'),
      w.volunteer('Cy Other')
    ]
    for (const v of [medic, medic2])
      run(w.db, 'INSERT INTO volunteer_skills (user_id, skill_id) VALUES (?, ?)', v.id, firstAid)
    return { w, id, medic, medic2, other }
  }

  it('suggests matching volunteers who are not signed up, best first, with the reason', () => {
    const { w, id, medic, medic2 } = setup()
    signUp(w.as(medic2), id)
    const s = suggestVolunteers(w.as(w.admin), id)
    expect(s.map((x) => x.fullName)).toEqual(['Ana Medic', 'Cy Other']) // Ben is signed up. Cy can still help.
    expect(s[0]).toMatchObject({
      userId: medic.id,
      invited: false,
      fit: 'unknown',
      skills: ['First aid']
    })
  })

  it('gives each suggestion its own reason when the shift needs no skills', () => {
    const w = makeWorld()
    const id = w.activity() // Food Bank, Tuesday 9–12, no skills: every volunteer scores the same on skills
    const [free, keen] = [w.volunteer('Ana Free'), w.volunteer('Ben Keen'), w.volunteer('Cy Plain')]
    run(w.db, "INSERT INTO availability (user_id, weekday, start_time, end_time) VALUES (?, 2, '08:00', '20:00')", free.id)
    run(w.db, `UPDATE volunteer_profiles SET interests = '["Food Bank"]' WHERE user_id = ?`, keen.id)
    const people = suggestVolunteers(w.as(w.admin), id)
    expect(people[0]).toMatchObject({ fullName: 'Ana Free', fit: 'full' })
    expect(people[1]).toMatchObject({ fullName: 'Ben Keen', fit: 'unknown', interested: true })
    expect(people[2]).toMatchObject({ fullName: 'Cy Plain', fit: 'unknown', interested: false, skills: [] })
  })

  it('puts free time first and returns everyone, including partial, missing and nonmatching days', () => {
    const { w, id, medic, medic2, other } = setup()
    const add = (u: SessionUser, day: number, start: string, end: string): void => {
      run(w.db, 'INSERT INTO availability (user_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)', u.id, day, start, end)
    }
    add(other, 2, '09:00', '10:00')
    add(other, 2, '10:00', '12:00')
    add(medic, 2, '11:00', '13:00')
    add(medic2, 3, '16:00', '20:00')
    add(medic2, 6, '08:00', '14:00')
    for (let i = 0; i < 3; i++) w.volunteer()
    const people = suggestVolunteers(w.as(w.admin), id)
    expect(people.map((v) => v.fit)).toEqual(['full', 'partial', 'unknown', 'unknown', 'unknown', 'outside'])
    expect(people[5]?.availability).toEqual([
      { weekday: 3, start: '16:00', end: '20:00' },
      { weekday: 6, start: '08:00', end: '14:00' }
    ])
    inviteVolunteer(w.as(w.admin), { activityId: id, userId: medic2.id })
  })

  it('favours a missing skill over one covered by a confirmed volunteer', () => {
    const { w, id, medic2, other } = setup()
    const skill = w.skill('Translator')
    run(w.db, 'INSERT INTO activity_skills (activity_id, skill_id) VALUES (?, ?)', id, skill)
    run(w.db, 'INSERT INTO volunteer_skills (user_id, skill_id) VALUES (?, ?)', other.id, skill)
    signUp(w.as(medic2), id)
    expect(suggestVolunteers(w.as(w.admin), id)[0]?.userId).toBe(other.id)
  })

  it('leaves out anyone whose own shift overlaps', () => {
    const w = makeWorld()
    const [busy, free] = [w.volunteer(), w.volunteer()]
    signUp(w.as(busy), w.activity({ startAt: '2026-11-10T11:00', endAt: '2026-11-10T14:00' }))
    const id = w.activity() // the same day, 9 to 12
    expect(suggestVolunteers(w.as(w.admin), id).map((s) => s.userId)).toEqual([free.id])
    expect(() => inviteVolunteer(w.as(w.admin), { activityId: id, userId: busy.id })).toThrow(/another shift/)
  })

  it('loads two thousand candidates with a fixed number of queries', () => {
    const w = makeWorld()
    const id = w.activity()
    w.db.exec(`
      WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i + 1 FROM n WHERE i < 2000)
      INSERT INTO users (email, password_hash, role, full_name, created_at)
      SELECT i || '@test.test', '', 'volunteer', 'Volunteer ' || i, '2026-01-01T09:00' FROM n;
      INSERT INTO volunteer_profiles (user_id) SELECT id FROM users WHERE role = 'volunteer';
      INSERT INTO availability (user_id, weekday, start_time, end_time)
      SELECT user_id, 2, '08:00', '20:00' FROM volunteer_profiles;
    `)
    const queries = vi.spyOn(w.db, 'prepare')
    try {
      expect(suggestVolunteers(w.as(w.admin), id)).toHaveLength(2000)
      expect(queries.mock.calls.length).toBeLessThan(10)
    } finally {
      queries.mockRestore()
    }
  })

  it('invites once, notifies the volunteer, and refuses repeat, full, cancelled and non-admin invites', () => {
    const { w, id, medic, medic2, other } = setup()
    inviteVolunteer(w.as(w.admin), { activityId: id, userId: medic.id })
    expect(
      myNotifications(w.as(medic)).some(
        (n) => n.type === 'shift_invite' && n.subject === 'You’re invited: Health Fair'
      )
    ).toBe(true)
    expect(suggestVolunteers(w.as(w.admin), id)[0]!.invited).toBe(true)

    expect(() => inviteVolunteer(w.as(w.admin), { activityId: id, userId: medic.id })).toThrow(
      /already been invited/
    )
    expect(() => inviteVolunteer(w.as(medic), { activityId: id, userId: medic2.id })).toThrow(
      /Only coordinators/
    )

    signUp(w.as(medic2), id)
    signUp(w.as(other), id)
    expect(() =>
      inviteVolunteer(w.as(w.admin), { activityId: id, userId: w.volunteer().id })
    ).toThrow(/already full/)

    cancelActivity(w.as(w.admin), id)
    expect(() =>
      inviteVolunteer(w.as(w.admin), { activityId: id, userId: w.volunteer().id })
    ).toThrow(/cancelled/)
  })
})
