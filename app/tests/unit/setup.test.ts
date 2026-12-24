import { describe, expect, it } from 'vitest'
import { all, one, openDb, run } from '../../src/main/db'
import type { Ctx } from '../../src/main/services/context'
import * as settings from '../../src/main/services/settings'
import { login, signup } from '../../src/main/services/auth'
import { DEMO_ADMIN, EXAMPLE_ORGANIZATION } from '../../src/shared/types'
import { makeWorld } from './helpers'

const fresh = (): Ctx => ({ db: openDb(':memory:'), user: null, now: () => '2026-11-01T12:00' })
const org = { orgName: 'Eastside Food Shelf', fullName: 'Sam Rivera', email: 'sam@eastside.test', password: 'Password1', confirmPassword: 'Password1' }

describe('first-run setup', () => {
  it('starts needed on an empty install', () => {
    expect(settings.setupStatus(fresh())).toEqual({ needed: true, example: false, orgName: 'Your organization' })
  })

  it('names the nonprofit and creates its first coordinator, who can then sign in', () => {
    const ctx = fresh()
    const admin = settings.createOrganization(ctx, org)
    expect(admin.role).toBe('admin')
    expect(settings.setupStatus(ctx)).toEqual({ needed: false, example: false, orgName: 'Eastside Food Shelf' })
    expect(login(ctx, { email: 'sam@eastside.test', password: 'Password1' }).id).toBe(admin.id)
  })

  it('checks the setup form like every other form', () => {
    expect(() => settings.createOrganization(fresh(), { ...org, confirmPassword: 'Other1234' })).toThrow(/fix the highlighted fields/)
  })

  it('refuses to run again once anyone has an account, so nobody can make themselves a coordinator', () => {
    const w = makeWorld()
    const ctx = w.as(null)
    expect(() => settings.createOrganization(ctx, org)).toThrow(/already set up/)
    expect(() => settings.loadExample(ctx)).toThrow(/already set up/)
  })

  it('refuses to replace a real organization, whoever asks', () => {
    const ctx = fresh()
    const admin = settings.createOrganization(ctx, org)
    for (const user of [null, admin]) {
      expect(() => settings.createOrganization({ ...ctx, user }, { ...org, orgName: 'Takeover' })).toThrow(/already set up/)
    }
    expect(settings.orgName(ctx)).toBe('Eastside Food Shelf')
  })

  /** Every row of every table, to compare before and after. */
  const dump = (ctx: Ctx): Record<string, unknown[]> =>
    Object.fromEntries(
      all<{ name: string }>(ctx.db, "SELECT name FROM sqlite_master WHERE type = 'table'").map(({ name }) => [name, all(ctx.db, `SELECT * FROM ${name}`)])
    )

  it('replaces the example, and everything added to it, with the new organization', () => {
    const ctx = fresh()
    settings.loadExample(ctx)
    const added = signup(ctx, { fullName: 'Added Later', email: org.email, password: 'Password1', confirmPassword: 'Password1' })
    run(ctx.db, "INSERT INTO certificates (code, user_id, total_hours, issued_at) VALUES ('ABC', ?, 1, '2026-11-01')", added.id)
    run(ctx.db, "INSERT INTO invites (activity_id, user_id, invited_at) VALUES (1, ?, '2026-11-01')", added.id)
    // Every table must hold something first, or this proves nothing about a table added later.
    for (const [table, rows] of Object.entries(dump(ctx))) expect(rows.length, table).toBeGreaterThan(0)

    const admin = settings.createOrganization(ctx, org)
    expect(settings.setupStatus(ctx)).toEqual({ needed: false, example: false, orgName: org.orgName })
    expect(login(ctx, { email: org.email, password: org.password })).toEqual(admin)
    const left = Object.entries(dump(ctx)).filter(([, rows]) => rows.length > 0)
    expect(Object.fromEntries(left.map(([table, rows]) => [table, rows.length]))).toEqual({ users: 1, skills: 12, settings: 2, audit_log: 1 })
    expect(one(ctx.db, 'SELECT actor_id, action FROM audit_log')).toEqual({ actor_id: admin.id, action: 'Set up Turnout' })
  })

  it('leaves the example untouched when the form is invalid or the change fails half-way', () => {
    const ctx = fresh()
    settings.loadExample(ctx)
    const before = dump(ctx)
    expect(() => settings.createOrganization(ctx, { ...org, email: 'nope' })).toThrow(/fix the highlighted fields/)
    expect(dump(ctx)).toEqual(before)
    // The audit row is the last write, so by then everything has been deleted.
    ctx.db.exec("CREATE TRIGGER fail BEFORE INSERT ON audit_log BEGIN SELECT RAISE(ABORT, 'disk trouble'); END")
    expect(() => settings.createOrganization(ctx, org)).toThrow(/disk trouble/)
    expect(dump(ctx)).toEqual(before)
  })

  it('gives a new organization the starter skills, and an older one only if it has none', () => {
    const ctx = fresh()
    const skills = (): string[] => all<{ name: string }>(ctx.db, 'SELECT name FROM skills ORDER BY id').map((s) => s.name)
    settings.backfillSkills(ctx.db)
    expect(skills()).toEqual([]) // not set up yet
    settings.createOrganization(ctx, org)
    const starter = skills()
    expect(starter).toHaveLength(12)

    ctx.db.exec('DELETE FROM skills')
    settings.backfillSkills(ctx.db)
    expect(skills()).toEqual(starter)
    ctx.db.exec('DELETE FROM skills WHERE id > 1')
    settings.backfillSkills(ctx.db)
    expect(skills()).toEqual([starter[0]])
  })

  it('loads the example organization, labelled as example data', () => {
    const ctx = fresh()
    settings.loadExample(ctx)
    expect(settings.setupStatus(ctx)).toEqual({ needed: false, example: true, orgName: EXAMPLE_ORGANIZATION })
  })

  it('labels an install from before setup existed as the example, keeping a name someone chose', () => {
    const w = makeWorld()
    run(w.db, 'UPDATE users SET email = ? WHERE id = 1', DEMO_ADMIN.email)
    run(w.db, "INSERT INTO settings (key, value) VALUES ('org_name', 'Renamed Before')")
    settings.migrateLegacyInstall(w.db)
    expect(settings.setupStatus(w.as(null))).toEqual({ needed: false, example: true, orgName: 'Renamed Before' })
  })

  it('never labels an install without the demo coordinator as the example, which could then be replaced', () => {
    const w = makeWorld()
    settings.migrateLegacyInstall(w.db)
    expect(settings.setupStatus(w.as(null)).example).toBe(false)
  })
})
