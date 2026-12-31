/** Changing your own sign-in details, a coordinator resetting a volunteer's, and searching names with accents. */
import { describe, expect, it } from 'vitest'
import { makeWorld } from './helpers'
import { all, openDb } from '../../src/main/db'
import { seedDemo } from '../../src/main/db/seed'
import { addVolunteer, login } from '../../src/main/services/auth'
import { changePassword, resetVolunteerPassword, updateAccount } from '../../src/main/services/account'
import { getActivity, loadActivities, roster } from '../../src/main/services/activities'
import { listAudit, myNotifications } from '../../src/main/services/log'
import { getVolunteer, searchVolunteers } from '../../src/main/services/profiles'
import { signUp } from '../../src/main/services/signups'
import { createOrganization, getContact, loadExample, setContact } from '../../src/main/services/settings'
import { DEMO_ADMIN, DEMO_VOLUNTEER } from '../../src/shared/types'

const NEXT = { password: 'Password2', confirmPassword: 'Password2' }

describe('my account', () => {
  it('changes the email only with the current password, and never to one in use', () => {
    const w = makeWorld()
    const [v, other] = [w.volunteer('Ana'), w.volunteer('Ben')]
    const change = (patch: object) =>
      updateAccount(w.as(v), { fullName: 'Ana', email: 'new@test.test', currentPassword: 'Password1', ...patch })
    expect(() => change({ currentPassword: 'wrong' })).toThrow(/isn’t your current password/)
    expect(() => change({ email: other.email })).toThrow(/Another account/)
    expect(change({}).email).toBe('new@test.test')
    expect(login(w.as(null), { email: 'new@test.test', password: 'Password1' }).id).toBe(v.id)
    expect(() => login(w.as(null), { email: v.email, password: 'Password1' })).toThrow()
  })

  it('changes the password only with the current one', () => {
    const w = makeWorld()
    const a = w.as(w.admin)
    expect(() => changePassword(a, { currentPassword: 'wrong', ...NEXT })).toThrow(/isn’t your current password/)
    changePassword(a, { currentPassword: 'Password1', ...NEXT })
    expect(() => login(w.as(null), { email: w.admin.email, password: 'Password1' })).toThrow()
    expect(login(w.as(null), { email: w.admin.email, password: 'Password2' }).id).toBe(w.admin.id)
  })

  it('lets a coordinator reset a volunteer’s password, tells them, and never logs it', () => {
    const w = makeWorld()
    const v = w.volunteer()
    const a = w.as(w.admin)
    expect(() => resetVolunteerPassword(a, { userId: w.admin.id, password: 'Password2' })).toThrow(/doesn’t exist/)
    resetVolunteerPassword(a, { userId: v.id, password: 'Password2' })
    expect(login(w.as(null), { email: v.email, password: 'Password2' }).id).toBe(v.id)
    expect(myNotifications(w.as(v))[0]!.subject).toBe('Your password was reset')
    expect(JSON.stringify([all(w.db, 'SELECT * FROM audit_log'), all(w.db, 'SELECT * FROM notifications')])).not.toContain('Password2')
  })

  it('keeps the example’s two “Try as…” accounts working', () => {
    const db = openDb(':memory:')
    seedDemo(db, new Date('2026-11-05T12:00'))
    const ctx = { db, user: null, now: () => '2026-11-05T12:00' }
    const [admin, maria] = [login(ctx, DEMO_ADMIN), login(ctx, DEMO_VOLUNTEER)]
    expect(() => changePassword({ ...ctx, user: admin }, { currentPassword: DEMO_ADMIN.password, ...NEXT })).toThrow(/Try as/)
    expect(() => resetVolunteerPassword({ ...ctx, user: admin }, { userId: maria.id, password: 'Password2' })).toThrow(/Try as/)
  })
})

it('lets a coordinator add a volunteer, who gets the usual welcome and can sign in', () => {
  const w = makeWorld()
  const input = { fullName: 'Rosa Delgado', email: 'Rosa@test.test', phone: '(555) 555-0110', password: 'Welcome12' }
  const added = addVolunteer(w.as(w.admin), input)
  expect(login(w.as(null), { email: 'rosa@test.test', password: 'Welcome12' })).toEqual({ id: added.id, email: 'rosa@test.test', role: 'volunteer', fullName: 'Rosa Delgado' })
  expect(getVolunteer(w.as(w.admin), added.id).profile.phone).toBe('(555) 555-0110')
  expect(myNotifications(w.as(added)).map((n) => n.type)).toEqual(['welcome'])
  const entry = listAudit(w.as(w.admin))[0]!
  expect([entry.actorName, entry.action]).toEqual(['Admin Person', 'add_volunteer'])
  expect(entry.detail).not.toContain('Welcome12')
  expect(() => addVolunteer(w.as(w.admin), input)).toThrow(/already exists/)
  expect(() => addVolunteer(w.as(w.admin), { ...input, email: 'b@test.test', phone: 'call me' })).toThrow(/highlighted/)
})

it('keeps one coordinator contact that anyone signed in can read', () => {
  const w = makeWorld()
  const a = w.as(w.admin)
  const none = { name: '', phone: '', email: '' }
  expect(getContact(a)).toEqual(none)
  const dana = { name: 'Dana Whitfield', phone: '(555) 555-0142', email: 'dana@servehub.test' }
  expect(setContact(a, dana)).toEqual(dana)
  expect(getContact(w.as(w.volunteer()))).toEqual(dana)
  expect(() => getContact(w.as(null))).toThrow(/log in/)
  expect(() => setContact(a, { ...none, name: 'Dana Whitfield' })).toThrow(/highlighted/) // a name alone reaches nobody
  expect(() => setContact(a, { ...none, email: 'dana' })).toThrow(/highlighted/)
  expect(setContact(a, none)).toEqual(none)
})

it('never carries the example’s contact into a new organization', () => {
  const ctx = { db: openDb(':memory:'), user: null, now: () => '2026-11-01T12:00' }
  loadExample(ctx)
  const user = createOrganization(ctx, { orgName: 'Eastside', fullName: 'Sam Rivera', email: 'sam@test.test', ...NEXT })
  expect(getContact({ ...ctx, user })).toEqual({ name: '', phone: '', email: '' })
})

it('finds names with accents when they are typed without', () => {
  const w = makeWorld()
  w.volunteer('Đặng Nguyễn')
  w.activity({ title: 'Café setup' })
  const names = (q: string) => searchVolunteers(w.as(w.admin), { q }).map((v) => v.fullName)
  expect(names('nguyen')).toEqual(['Đặng Nguyễn'])
  expect(names('DANG')).toEqual(['Đặng Nguyễn'])
  expect(names('Nguyễn')).toEqual(['Đặng Nguyễn'])
  expect(names('%')).toEqual([])
})

it('keeps the plan made while signing up, for the volunteer and the roster', () => {
  const w = makeWorld()
  const v = w.volunteer()
  const id = w.activity()
  signUp(w.as(v), id, 'by bus, with your friend')
  expect(getActivity(w.as(v), id).myPlan).toBe('by bus, with your friend')
  expect(loadActivities(w.db, w.volunteer().id)[0]!.myPlan).toBe('')
  expect(roster(w.as(w.admin), id)[0]!.plan).toBe('by bus, with their friend')
})
