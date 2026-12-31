/** Backup and restore, with real files: the copy is complete, a bad file is refused, and a failure changes nothing. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { all, one, openDb, run, type Db } from '../../src/main/db'
import { DATA_TABLES } from '../../src/main/db/seed'
import { SCHEMA_VERSION } from '../../src/main/db/schema'
import { login, signup } from '../../src/main/services/auth'
import { readBackup, restoreBackup, saveBackup } from '../../src/main/services/backup'
import type { Ctx } from '../../src/main/services/context'
import * as settings from '../../src/main/services/settings'
import { DEMO_ADMIN, DEMO_VOLUNTEER, EXAMPLE_ORGANIZATION } from '../../src/shared/types'

const root = mkdtempSync(join(tmpdir(), 'turnout-backup-'))
afterAll(() => rmSync(root, { recursive: true, force: true }))

const NOW = '2026-11-01T12:00'
let dir: string
let copies: string
let file: string
let opened: Db[]
beforeEach(() => {
  dir = mkdtempSync(join(root, 't-'))
  copies = join(dir, 'backups')
  file = join(dir, 'my.turnout')
  opened = []
})
afterEach(() => opened.forEach((db) => db.close()))

const install = (name: string): Ctx => {
  const db = openDb(join(dir, name))
  opened.push(db)
  return { db, user: null, now: () => NOW }
}
/** The example organization, as its coordinator, with a row in every table. */
const example = (name = 'example.db'): Ctx => {
  const ctx = install(name)
  settings.loadExample(ctx)
  run(ctx.db, "INSERT INTO certificates (code, user_id, total_hours, issued_at, activities) VALUES ('ABC', 2, 1.5, '2026-11-01', '[]')")
  run(ctx.db, "INSERT INTO invites (activity_id, user_id, invited_at) VALUES (1, 2, '2026-11-01')")
  return { ...ctx, user: login(ctx, DEMO_ADMIN) }
}
/** A real organization, as its coordinator. */
const real = (name = 'real.db'): Ctx => {
  const ctx = install(name)
  const org = { orgName: 'Eastside Food Shelf', fullName: 'Sam Rivera', email: 'sam@eastside.test', password: 'Password1', confirmPassword: 'Password1' }
  return { ...ctx, user: settings.createOrganization(ctx, org) }
}
const dump = (db: Db): Record<string, unknown[]> => Object.fromEntries(DATA_TABLES.map((t) => [t, all(db, `SELECT * FROM ${t} ORDER BY 1, 2`)]))
/** Changes a file the way something outside Turnout would. */
const edit = (path: string, sql: string): void => {
  const db = new DatabaseSync(path)
  db.exec(sql)
  db.close()
}
const restore = (ctx: Ctx, path = file): ReturnType<typeof restoreBackup> => restoreBackup(ctx, path, readBackup(ctx, path), copies)

describe('saving a backup', () => {
  it('restores on a new computer as exactly what was saved', () => {
    const from = example()
    const before = dump(from.db)
    for (const [table, rows] of Object.entries(before)) expect(rows.length, table).toBeGreaterThan(0) // or this proves nothing about it
    saveBackup(from, file)
    expect(readdirSync(dir).filter((f) => f.includes('.part'))).toEqual([])
    expect(one(from.db, 'SELECT action FROM audit_log ORDER BY id DESC LIMIT 1')).toEqual({ action: 'save_backup' })

    const to = install('new.db')
    expect(readBackup(to, file)).toEqual({ orgName: EXAMPLE_ORGANIZATION, coordinators: [DEMO_ADMIN.email], volunteers: 8, shifts: 17, savedAt: NOW })
    expect(restore(to)).toEqual({ orgName: EXAMPLE_ORGANIZATION, safetyCopy: null })
    const after = dump(to.db)
    expect(after.audit_log!.pop()).toMatchObject({ actor_id: null, action: 'restore_backup' })
    expect(after).toEqual(before)
    expect(login(to, DEMO_VOLUNTEER).fullName).toBe('Maria Lopez')
  })

  it('leaves the old backup alone when a new one can’t be written, and never overwrites the live database', () => {
    const ctx = real()
    saveBackup(ctx, file)
    const good = readFileSync(file)
    ctx.db.exec('BEGIN') // VACUUM can't run inside a transaction
    expect(() => saveBackup(ctx, file)).toThrow(/couldn’t be saved there/)
    ctx.db.exec('ROLLBACK')
    expect(readFileSync(file).equals(good)).toBe(true)
    expect(() => saveBackup(ctx, join(dir, 'real.db'))).toThrow(/using that file/)
    saveBackup(ctx, file) // replacing a finished one is fine
    expect(readBackup(ctx, file).orgName).toBe('Eastside Food Shelf')
  })
})

describe('restoring', () => {
  it('replaces everything, after keeping what was there', () => {
    saveBackup(example(), file)
    const ctx = real()
    const before = dump(ctx.db)
    const { safetyCopy } = restore(ctx)
    expect(settings.orgName(ctx)).toBe(EXAMPLE_ORGANIZATION)
    expect(() => login(ctx, { email: 'sam@eastside.test', password: 'Password1' })).toThrow()

    // And back again, from the copy it made.
    restore({ ...ctx, user: login(ctx, DEMO_ADMIN) }, safetyCopy!)
    const after = dump(ctx.db)
    after.audit_log!.pop()
    expect(after).toEqual(before)
  })

  it('keeps every recent copy, and the newest five of the old ones', () => {
    const ctx = real()
    saveBackup(ctx, file)
    const made = Array.from({ length: 7 }, () => restore(ctx).safetyCopy!)
    expect(readdirSync(copies)).toHaveLength(7) // trying file after file never pushes out the first, real one
    const old = Date.now() / 1000 - 31 * 24 * 3600
    made.forEach((path, i) => utimesSync(path, old + i, old + i))
    const last = restore(ctx).safetyCopy!
    expect(readdirSync(copies)).toHaveLength(5)
    expect(existsSync(last)).toBe(true)
    expect(existsSync(made[0]!)).toBe(false)
  })

  it('restores a file from before the later columns and tables', () => {
    saveBackup(example(), file)
    edit(
      file,
      `ALTER TABLE signups DROP COLUMN plan; ALTER TABLE signups DROP COLUMN reminded_at;
       ALTER TABLE certificates DROP COLUMN activities; ALTER TABLE certificates DROP COLUMN volunteer_name; ALTER TABLE certificates DROP COLUMN organization;
       DROP TABLE invites; DROP TABLE settings; PRAGMA user_version = 0; PRAGMA application_id = 0;`
    )
    const to = install('new.db')
    restore(to)
    expect(one(to.db, 'SELECT plan, reminded_at FROM signups LIMIT 1')).toEqual({ plan: '', reminded_at: null })
    expect(settings.setupStatus(to)).toEqual({ needed: false, example: true, orgName: EXAMPLE_ORGANIZATION })
  })

  it('refuses files it can’t trust, in plain words, and changes nothing', () => {
    const source = example()
    const ctx = real()
    const before = dump(ctx.db)
    const refuse = (message: RegExp, change: () => void): void => {
      rmSync(file, { force: true })
      saveBackup(source, file)
      change()
      expect(() => restore(ctx)).toThrow(message)
      expect(dump(ctx.db)).toEqual(before)
    }
    refuse(/isn’t a Turnout backup/, () => writeFileSync(file, 'Dear diary, this is not a database at all.'.repeat(40)))
    refuse(/isn’t a Turnout backup/, () => writeFileSync(file, ''))
    refuse(/isn’t a Turnout backup/, () => {
      rmSync(file)
      edit(file, 'CREATE TABLE songs (title TEXT)')
    })
    refuse(/isn’t a Turnout backup/, () => edit(file, 'PRAGMA application_id = 7'))
    refuse(/damaged/, () => {
      const bytes = readFileSync(file)
      writeFileSync(file, bytes.fill(0xff, 4096, bytes.length / 2))
    })
    refuse(/damaged/, () => writeFileSync(file, readFileSync(file).subarray(0, 20000))) // a copy that stopped early
    refuse(/couldn’t open/, () => rmSync(file))
    refuse(/newer version/, () => edit(file, `PRAGMA user_version = ${SCHEMA_VERSION + 1}`))
    refuse(/changed outside Turnout/, () => edit(file, 'CREATE TRIGGER t AFTER INSERT ON users BEGIN DELETE FROM users; END'))
    refuse(/changed outside Turnout/, () => edit(file, 'CREATE VIEW v AS SELECT * FROM users'))
    refuse(/no coordinator/, () => edit(file, "UPDATE users SET role = 'volunteer'"))
    refuse(/damaged/, () => edit(file, "UPDATE activities SET capacity = 'lots' WHERE id = 1")) // text passes CHECK (capacity > 0)
    refuse(/damaged/, () => edit(file, 'PRAGMA ignore_check_constraints = 1; UPDATE hour_logs SET hours = -5 WHERE id = 1'))
    refuse(/damaged/, () => edit(file, "UPDATE volunteer_profiles SET interests = 'nope'"))
    // A file whose own tables have no rules: the live ones still apply, half-way through the copy.
    refuse(/damaged/, () =>
      edit(file, 'CREATE TABLE h AS SELECT * FROM hour_logs; DROP TABLE hour_logs; ALTER TABLE h RENAME TO hour_logs; UPDATE hour_logs SET hours = -5 WHERE id = 1')
    )
    expect(existsSync(copies) ? readdirSync(copies) : []).toEqual([]) // no copy kept for a restore that didn't happen
  })

  it('leaves the data as it was when it fails half way', () => {
    saveBackup(example(), file)
    const ctx = real()
    const before = dump(ctx.db)
    ctx.db.exec("CREATE TRIGGER fail BEFORE INSERT ON notifications BEGIN SELECT RAISE(FAIL, 'disk trouble'); END")
    expect(() => restore(ctx)).toThrow()
    expect(dump(ctx.db)).toEqual(before)
  })

  it('checks again on the yes: a different file at that path is refused', () => {
    saveBackup(example(), file)
    const ctx = real()
    const seen = readBackup(ctx, file)
    saveBackup(ctx, file)
    expect(() => restoreBackup(ctx, file, seen, copies)).toThrow(/changed after you picked it/)
  })

  it('is for a signed-in coordinator, unless nothing real is there yet', () => {
    const sam = real()
    saveBackup(sam, file)
    const seen = readBackup(sam, file)
    const out = { ...sam, user: null }
    const vol = {
      ...sam,
      user: signup(out, { fullName: 'Vic Volunteer', email: 'vic@test.test', password: 'Password1', confirmPassword: 'Password1' })
    }
    for (const [ctx, message] of [[out, /log in/], [vol, /Only coordinators/]] as const) {
      expect(() => readBackup(ctx, file)).toThrow(message)
      expect(() => restoreBackup(ctx, file, seen, copies)).toThrow(message)
    }
    // The example can be replaced by anyone signed out, as setting up an organization already does.
    const shown = { ...example(), user: null }
    restore(shown)
    expect(settings.setupStatus(shown)).toEqual({ needed: false, example: false, orgName: 'Eastside Food Shelf' })
  })
})
