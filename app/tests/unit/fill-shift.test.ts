import { describe, expect, it } from 'vitest'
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
    expect(s.map((x) => x.fullName)).toEqual(['Ana Medic']) // Ben is signed up; Cy lacks the skill (under 50%)
    expect(s[0]).toMatchObject({
      userId: medic.id,
      score: 50,
      invited: false,
      note: 'Uses their skill: First aid'
    })
  })

  it('gives each suggestion its own reason when the shift needs no skills', () => {
    const w = makeWorld()
    const id = w.activity() // Food Bank, Tuesday 9–12, no skills: every volunteer scores the same on skills
    const [free, keen] = [w.volunteer('Ana Free'), w.volunteer('Ben Keen'), w.volunteer('Cy Plain')]
    run(w.db, "INSERT INTO availability (user_id, weekday, start_time, end_time) VALUES (?, 2, '08:00', '20:00')", free.id)
    run(w.db, `UPDATE volunteer_profiles SET interests = '["Food Bank"]' WHERE user_id = ?`, keen.id)
    const notes = Object.fromEntries(suggestVolunteers(w.as(w.admin), id).map((s) => [s.fullName, s.note]))
    expect(notes['Ana Free']).toBe('Fits their Tuesday availability')
    expect(notes['Ben Keen']).toBe('Interested in Food Bank')
    expect(notes['Cy Plain']).toBe('No special skills needed') // nothing else in their favour: never a reason against
  })

  it('leaves out anyone whose own shift overlaps', () => {
    const w = makeWorld()
    const [busy, free] = [w.volunteer(), w.volunteer()]
    signUp(w.as(busy), w.activity({ startAt: '2026-11-10T11:00', endAt: '2026-11-10T14:00' }))
    const id = w.activity() // the same day, 9 to 12
    expect(suggestVolunteers(w.as(w.admin), id).map((s) => s.userId)).toEqual([free.id])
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
