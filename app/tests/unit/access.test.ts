/**
 * Role-based access control: every admin function must refuse volunteers,
 * and every function must refuse a logged-out caller.
 */
import { describe, expect, it } from 'vitest'
import { makeWorld } from './helpers'
import * as account from '../../src/main/services/account'
import * as activities from '../../src/main/services/activities'
import * as hours from '../../src/main/services/hours'
import * as profiles from '../../src/main/services/profiles'
import * as reports from '../../src/main/services/reports'
import * as log from '../../src/main/services/log'
import * as signups from '../../src/main/services/signups'
import * as settings from '../../src/main/services/settings'
import * as backup from '../../src/main/services/backup'
import { addVolunteer, createAdmin, login, signup } from '../../src/main/services/auth'

describe('role-based access', () => {
  it('blocks volunteers from every admin action', () => {
    const w = makeWorld()
    const v = w.as(w.volunteer())
    const id = w.activity()
    const adminOnly: [string, () => unknown][] = [
      ['createActivity', () => activities.createActivity(v, {})],
      ['updateActivity', () => activities.updateActivity(v, id, {})],
      ['cancelActivity', () => activities.cancelActivity(v, id)],
      ['deleteActivity', () => activities.deleteActivity(v, id)],
      ['roster', () => activities.roster(v, id)],
      ['hoursForReview', () => hours.hoursForReview(v)],
      ['reviewHours', () => hours.reviewHours(v, { ids: [1], decision: 'approved', note: '' })],
      ['reopenHours', () => hours.reopenHours(v, { id: 1, note: 'Wrong day' })],
      [
        'resetVolunteerPassword',
        () => account.resetVolunteerPassword(v, { userId: 1, password: 'Password2' })
      ],
      ['searchVolunteers', () => profiles.searchVolunteers(v)],
      ['getVolunteer', () => profiles.getVolunteer(v, 1)],
      ['impactStats', () => reports.impactStats(v)],
      ['hoursReport', () => reports.hoursReport(v)],
      ['verifyCertificate', () => reports.verifyCertificate(v, 'ABCD-2345')],
      ['outbox', () => log.outbox(v)],
      ['listAudit', () => log.listAudit(v)],
      ['setOrgName', () => settings.setOrgName(v, { name: 'Hijacked' })],
      ['setContact', () => settings.setContact(v, { name: '', phone: '', email: '' })],
      ['backupName', () => backup.backupName(v)],
      ['saveBackup', () => backup.saveBackup(v, 'x.turnout')],
      ['readBackup', () => backup.readBackup(v, 'x.turnout')],
      ['addVolunteer', () => addVolunteer(v, { fullName: 'Sneaky', email: 'x@y.test', phone: '', password: 'Password1' })],
      [
        'createAdmin',
        () => createAdmin(v, { fullName: 'Sneaky', email: 'x@y.test', password: 'Password1' })
      ]
    ]
    for (const [name, call] of adminOnly) {
      expect(call, name).toThrow(/Only coordinators/)
    }
  })

  it('blocks admins from volunteer-only actions', () => {
    const w = makeWorld()
    const a = w.as(w.admin)
    expect(() => signups.signUp(a, w.activity())).toThrow(/Only volunteers/)
    expect(() => hours.logHours(a, { activityId: 1, hours: 1, note: '' })).toThrow(
      /Only volunteers/
    )
    expect(() => profiles.getMyProfile(a)).toThrow(/Only volunteers/)
  })

  it('stores the organization name an admin sets, for everyone', () => {
    const w = makeWorld()
    expect(settings.orgName(w.as(null))).toBe('Your organization') // nothing saved yet: setup always saves one
    expect(settings.setOrgName(w.as(w.admin), { name: '  Hope Street Food Bank ' })).toBe(
      'Hope Street Food Bank'
    )
    expect(settings.orgName(w.as(null))).toBe('Hope Street Food Bank')
    expect(() => settings.setOrgName(w.as(w.admin), { name: 'x' })).toThrow(/fix the highlighted/)
  })

  it('keeps the sign-up answers as the starting profile', () => {
    const w = makeWorld()
    const u = signup(w.as(null), {
      fullName: 'New Person',
      email: 'deck@test.test',
      password: 'abcdefg1',
      confirmPassword: 'abcdefg1',
      interests: ['Tutoring', 'Tutoring'],
      freeDays: [3, 6],
      hourGoal: 40
    })
    const p = profiles.getMyProfile(w.as(u))
    expect(p.interests).toEqual(['Tutoring'])
    expect(p.hourGoal).toBe(40)
    expect(p.availability.map((b) => [b.weekday, b.start, b.end])).toEqual([
      [3, '08:00', '20:00'],
      [6, '08:00', '20:00']
    ])
  })

  it('shows the sign-up deck to logged-out visitors without anyone’s sign-up status', () => {
    const w = makeWorld()
    const id = w.activity()
    signups.signUp(w.as(w.volunteer()), id)
    const deck = activities.previewActivities(w.as(null))
    expect(deck.map((a) => a.id)).toContain(id)
    expect(deck.every((a) => a.mySignup === null)).toBe(true)
  })

  it('gives the sign-up deck every open shift, so a later match can still be ranked first', () => {
    const w = makeWorld()
    const ids = Array.from({ length: 10 }, () => w.activity())
    expect(activities.previewActivities(w.as(null)).map((a) => a.id).sort((a, b) => a - b)).toEqual(ids)
  })

  it('leaves shifts already under way out of the sign-up deck, since sign-up would refuse them', () => {
    const w = makeWorld('2026-11-10T10:00')
    const started = w.activity({ startAt: '2026-11-10T09:00', endAt: '2026-11-10T12:00' })
    const later = w.activity({ startAt: '2026-11-10T13:00', endAt: '2026-11-10T15:00' })
    const ids = activities.previewActivities(w.as(null)).map((a) => a.id)
    expect(ids).toContain(later)
    expect(ids).not.toContain(started)
  })

  it('blocks logged-out callers', () => {
    const w = makeWorld()
    expect(() => activities.listActivities(w.as(null))).toThrow(/log in/)
    expect(() => log.myNotifications(w.as(null))).toThrow(/log in/)
  })

  it('hides cancelled activities from volunteers but not admins', () => {
    const w = makeWorld()
    const id = w.activity()
    activities.cancelActivity(w.as(w.admin), id)
    expect(activities.listActivities(w.as(w.volunteer()))).toHaveLength(0)
    expect(activities.listActivities(w.as(w.admin))).toHaveLength(1)
  })

  it('lets a volunteer mark only their own notifications as read', () => {
    const w = makeWorld()
    const [a, b] = [w.volunteer(), w.volunteer()]
    const id = w.activity()
    signups.signUp(w.as(a), id)
    const theirs = log.myNotifications(w.as(a))[0].id
    log.markRead(w.as(b), [theirs])
    expect(log.myNotifications(w.as(a))[0].readAt).toBeNull()
  })
})

describe('accounts', () => {
  it('always creates volunteers from public sign-up and logs them in', () => {
    const w = makeWorld()
    const u = signup(w.as(null), {
      fullName: 'New Person',
      email: ' New@Example.com ',
      password: 'abcdefg1',
      confirmPassword: 'abcdefg1'
    })
    expect(u.role).toBe('volunteer')
    expect(u.email).toBe('new@example.com')
    expect(login(w.as(null), { email: 'new@example.com', password: 'abcdefg1' }).id).toBe(u.id)
  })

  it('leaves no half-made account when a later sign-up write fails', () => {
    const w = makeWorld()
    w.db.exec(
      `CREATE TRIGGER fail_audit BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT, 'boom'); END`
    )
    const input = {
      fullName: 'Half Made',
      email: 'half@example.com',
      password: 'abcdefg1',
      confirmPassword: 'abcdefg1',
      freeDays: [1]
    }
    expect(() => signup(w.as(null), input)).toThrow(/boom/)
    expect(
      w.db.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'half@example.com'").get()
    ).toEqual({ n: 0 })
    expect(w.db.prepare('SELECT COUNT(*) AS n FROM availability').get()).toEqual({ n: 0 })
    // The email is free again, so the person can retry
    w.db.exec('DROP TRIGGER fail_audit')
    expect(signup(w.as(null), input).fullName).toBe('Half Made')
  })

  it('records who created a coordinator, and leaves no account when that record fails', () => {
    const w = makeWorld()
    const input = { fullName: 'New Lead', email: 'lead@example.com', password: 'abcdefg1' }
    const audits = (): number => (w.db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'create_admin'").get() as { n: number }).n
    w.db.exec(`CREATE TRIGGER fail_audit BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT, 'boom'); END`)
    expect(() => createAdmin(w.as(w.admin), input)).toThrow(/boom/)
    expect(w.db.prepare("SELECT COUNT(*) AS n FROM users WHERE email = 'lead@example.com'").get()).toEqual({ n: 0 })
    w.db.exec('DROP TRIGGER fail_audit')

    const lead = createAdmin(w.as(w.admin), input)
    expect(lead.role).toBe('admin')
    expect(w.db.prepare("SELECT actor_id, entity_id FROM audit_log WHERE action = 'create_admin'").get()).toEqual({
      actor_id: w.admin.id,
      entity_id: lead.id
    })
    expect(() => createAdmin(w.as(w.admin), input)).toThrow(/already exists/)
    expect(audits()).toBe(1) // a refused duplicate adds no record
  })

  it('rejects a wrong password with a message that does not reveal which part was wrong', () => {
    const w = makeWorld()
    expect(() => login(w.as(null), { email: 'admin@test.test', password: 'nope' })).toThrow(
      /don’t match/
    )
    expect(() => login(w.as(null), { email: 'nobody@test.test', password: 'nope' })).toThrow(
      /don’t match/
    )
    // Shown under the Password field, not as a toast that fades.
    expect(() => login(w.as(null), { email: 'admin@test.test', password: 'nope' })).toThrow(
      expect.objectContaining({ fields: { password: expect.stringMatching(/don’t match/) } })
    )
  })

  it('rejects bad emails, weak passwords, mismatched confirmations and duplicate emails', () => {
    const w = makeWorld()
    const fieldsFor = (input: object): string[] => {
      try {
        signup(w.as(null), input)
      } catch (e) {
        return Object.keys((e as { fields: object }).fields)
      }
      return []
    }
    expect(
      fieldsFor({
        fullName: 'A Person',
        email: 'not-an-email',
        password: 'abcdefg1',
        confirmPassword: 'abcdefg1'
      })
    ).toContain('email')
    expect(
      fieldsFor({
        fullName: 'A Person',
        email: 'a@b.test',
        password: 'short1',
        confirmPassword: 'short1'
      })
    ).toContain('password')
    expect(
      fieldsFor({
        fullName: 'A Person',
        email: 'a@b.test',
        password: 'abcdefgh',
        confirmPassword: 'abcdefgh'
      })
    ).toContain('password')
    expect(
      fieldsFor({
        fullName: 'A Person',
        email: 'a@b.test',
        password: 'abcdefg1',
        confirmPassword: 'abcdefg2'
      })
    ).toContain('confirmPassword')
    expect(
      fieldsFor({
        fullName: 'A Person',
        email: 'ADMIN@test.test',
        password: 'abcdefg1',
        confirmPassword: 'abcdefg1'
      })
    ).toContain('email')
  })
})
