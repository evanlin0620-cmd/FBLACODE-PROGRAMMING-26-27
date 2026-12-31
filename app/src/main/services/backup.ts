/**
 * Backup and restore: the whole organization as one file, to keep safe or to move to a new computer.
 *
 * A picked file is untrusted. It is opened read-only, checked, and copied row by row into the tables this app already
 * has, so nothing in the file (its own tables, triggers or rules) ever becomes part of the live database.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { all, one, tx, type Db } from '../db'
import { DATA_TABLES, clearData } from '../db/seed'
import { SCHEMA_VERSION } from '../db/schema'
import { AppError } from '@shared/errors'
import { toStamp } from '@shared/time'
import { DEFAULT_ORGANIZATION, type BackupSummary } from '@shared/types'
import { type Ctx, requireAdmin } from './context'
import { audit } from './log'
import { backfillSkills, hasUsers, isExample, migrateLegacyInstall, orgName } from './settings'

export const BACKUP_FILTER = { name: 'Turnout backup', extensions: ['turnout'] }

/** SQLite's application_id, "TURN": says whose file this is. A copy of the database made by hand has 0. */
const APP_ID = 0x5455524e
/** A settings row only a backup file has. Never restored. */
const SAVED_AT = 'backup_saved_at'
/** Tables added after the first release. A backup without one of the others isn't Turnout's. */
const LATER_TABLES = ['invites', 'settings']
const KEEP_COPIES = 5
const KEEP_MS = 30 * 24 * 60 * 60 * 1000

const notOurs = (): AppError => new AppError('CONFLICT', 'That file isn’t a Turnout backup. Pick the file you made with “Save a backup”.')
const damaged = (): AppError => new AppError('CONFLICT', 'That backup is damaged, so it can’t be restored. Nothing has changed. Try another backup if you have one.')

// ---------- Saving ----------

/** The name offered in the save dialog. Also the access check, run before the dialog opens. */
export function backupName(ctx: Ctx): string {
  requireAdmin(ctx)
  const org = orgName(ctx).replace(/[^\p{L}\p{M}\p{N} &'’.-]+/gu, ' ').trim()
  return `${org} backup ${ctx.now().slice(0, 10)}.turnout`
}

/** Writes a complete copy beside the target, then moves it into place, so a good file is never left half overwritten. */
function writeCopy(db: Db, target: string, savedAt: string): void {
  const part = `${target}.${randomUUID().slice(0, 8)}.part`
  try {
    db.prepare('VACUUM INTO ?').run(part) // consistent even while the live database has a write-ahead log
    const copy = new DatabaseSync(part)
    try {
      copy.exec(`PRAGMA application_id = ${APP_ID}; PRAGMA user_version = ${SCHEMA_VERSION};`)
      // This write also flushes the file to disk, which VACUUM INTO doesn't promise.
      copy.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(SAVED_AT, savedAt)
    } finally {
      copy.close()
    }
    renameSync(part, target)
  } catch (err) {
    rmSync(part, { force: true })
    throw err
  }
}

const samePath = (a: string, b: string): boolean => resolve(a).toLowerCase() === resolve(b).toLowerCase()

export function saveBackup(ctx: Ctx, path: string): void {
  const admin = requireAdmin(ctx)
  const live = ctx.db.location()
  if (live && samePath(live, path)) throw new AppError('CONFLICT', 'Turnout is using that file right now. Pick another name or folder.')
  try {
    writeCopy(ctx.db, path, ctx.now())
  } catch {
    throw new AppError('CONFLICT', 'The backup couldn’t be saved there. Check that the drive has room, or pick another folder. A file already there is unchanged.')
  }
  audit(ctx.db, ctx.now(), admin.id, 'save_backup', 'system', null, orgName(ctx))
}

// ---------- Restoring ----------

/**
 * On a real organization only a signed-in coordinator. An empty install or the example has nothing to protect
 * (createOrganization replaces them too), and a new computer has no account to sign in with yet.
 */
export function requireRestore(ctx: Ctx): void {
  if (ctx.user || (hasUsers(ctx.db) && !isExample(ctx.db))) requireAdmin(ctx)
}

interface Column {
  name: string
  type: string
  notnull: number
  dflt_value: string | null
  pk: number
}
const columnsOf = (db: Db, table: string): Column[] => all<Column>(db, `PRAGMA table_info(${table})`)

/** Opens the file read-only, checks it, and hands it over with its summary. Everything sees one unchanging view of it. */
function withBackup<T>(path: string, read: (src: Db, info: BackupSummary) => T): T {
  let src: Db | undefined
  try {
    let info: BackupSummary
    try {
      src = new DatabaseSync(path, { readOnly: true })
      src.exec('PRAGMA trusted_schema = OFF; BEGIN;')
      info = check(src, path)
    } catch (err) {
      if (err instanceof AppError) throw err
      const code = (err as { errcode?: number }).errcode
      if (code === 26) throw notOurs() // SQLITE_NOTADB
      // SQLITE_CANTOPEN and friends: a locked file, or a drive that can't be written beside it
      if (code === undefined || [5, 6, 8, 10, 14].includes(code & 0xff)) {
        throw new AppError('CONFLICT', 'Turnout couldn’t open that file. Copy it to this computer, then try again.')
      }
      throw damaged()
    }
    return read(src, info)
  } finally {
    src?.close()
  }
}

function check(src: Db, path: string): BackupSummary {
  const objects = all<{ type: string; name: string; sql: string | null }>(src, 'SELECT type, name, sql FROM sqlite_master')
  const tables = new Set(objects.filter((o) => o.type === 'table').map((o) => o.name))
  const appId = one<{ application_id: number }>(src, 'PRAGMA application_id')!.application_id
  if ((appId !== 0 && appId !== APP_ID) || DATA_TABLES.some((t) => !tables.has(t) && !LATER_TABLES.includes(t))) throw notOurs()
  if (one<{ user_version: number }>(src, 'PRAGMA user_version')!.user_version > SCHEMA_VERSION) {
    throw new AppError('CONFLICT', 'That backup was saved by a newer version of Turnout. Update Turnout on this computer, then restore it.')
  }
  // Turnout never makes these. A trigger, view or virtual table can run its own commands when it is read.
  if (objects.some((o) => !['table', 'index'].includes(o.type) || /^\s*create\s+virtual/i.test(o.sql ?? ''))) {
    throw new AppError('CONFLICT', 'That file has been changed outside Turnout, so it isn’t safe to restore. Pick another backup.')
  }
  const health = all<{ integrity_check: string }>(src, 'PRAGMA integrity_check(1)')
  if (health[0]?.integrity_check !== 'ok') throw damaged()

  const count = (where: string): number => one<{ n: number }>(src, `SELECT COUNT(*) AS n FROM ${where}`)!.n
  if (count("users WHERE role = 'admin'") === 0) {
    throw new AppError('CONFLICT', 'That backup has no coordinator, so nobody could manage it. Pick another backup.')
  }
  const setting = (key: string): string | undefined => {
    if (!tables.has('settings')) return undefined
    const value: unknown = one<{ value: unknown }>(src, 'SELECT value FROM settings WHERE key = ?', key)?.value
    return typeof value === 'string' ? value : undefined
  }
  const savedAt = setting(SAVED_AT) ?? ''
  return {
    orgName: (setting('org_name') ?? DEFAULT_ORGANIZATION).slice(0, 80),
    coordinators: all<{ email: unknown }>(src, "SELECT email FROM users WHERE role = 'admin' ORDER BY id").flatMap(({ email }) => (typeof email === 'string' ? [email] : [])),
    volunteers: count("users WHERE role = 'volunteer'"),
    shifts: count('activities'),
    // A hand-made copy has no date inside; the file's own date is the closest there is.
    savedAt: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(savedAt) && !Number.isNaN(Date.parse(savedAt)) ? savedAt : toStamp(statSync(path).mtime)
  }
}

/** Checks a picked file and says what is in it. Changes nothing. */
export function readBackup(ctx: Ctx, path: string): BackupSummary {
  requireRestore(ctx)
  return withBackup(path, (_src, info) => info)
}

/** Columns that hold a JSON list. The pages that read them would fail on anything else. */
const JSON_LISTS: Record<string, string> = { volunteer_profiles: 'interests', certificates: 'activities' }
function isList(text: string): boolean {
  try {
    return Array.isArray(JSON.parse(text))
  } catch {
    return false
  }
}

/** Copies one table's rows. Columns the file lacks (an older backup) get their defaults; ones we don't know are left out. */
function copyTable(src: Db, db: Db, table: string): void {
  const theirs = new Set(columnsOf(src, table).map((c) => c.name))
  if (theirs.size === 0) return // a table added since the backup was made
  const live = columnsOf(db, table)
  if (live.some((c) => !theirs.has(c.name) && (c.pk || (c.notnull && c.dflt_value === null)))) throw notOurs()
  const cols = live.filter((c) => theirs.has(c.name))
  const names = cols.map((c) => c.name).join(', ')
  const insert = db.prepare(`INSERT INTO ${table} (${names}) VALUES (${cols.map(() => '?').join(', ')})`)
  for (const row of src.prepare(`SELECT ${names} FROM ${table}`).iterate() as Iterable<Record<string, string | number | null>>) {
    // SQLite would store text in a number column, and a CHECK like "capacity > 0" lets it through.
    if (cols.some((c) => row[c.name] !== null && typeof row[c.name] !== (c.type === 'TEXT' ? 'string' : 'number'))) throw damaged()
    const list = JSON_LISTS[table]
    if (list && typeof row[list] === 'string' && !isList(row[list])) throw damaged()
    if (table === 'settings' && row.key === SAVED_AT) continue
    insert.run(...cols.map((c) => row[c.name]!))
  }
}

/** Keeps what is here now in `dir`, and returns the new file. Null on an empty install: there is nothing to keep. */
function saveSafetyCopy(ctx: Ctx, dir: string): string | null {
  if (!hasUsers(ctx.db)) return null
  const base = `Before restore ${ctx.now().replace('T', ' ').replace(':', '-')}`
  try {
    mkdirSync(dir, { recursive: true })
    let path = join(dir, `${base}.turnout`)
    for (let n = 2; existsSync(path); n++) path = join(dir, `${base} (${n}).turnout`)
    writeCopy(ctx.db, path, ctx.now())
    return path
  } catch {
    throw new AppError('CONFLICT', 'Turnout couldn’t save a copy of what’s here now, so it stopped and nothing changed. Check that this computer has free space, then try again.')
  }
}

/** Someone trying several old files must not push out the copy of their real data, so nothing recent goes. */
function dropOldCopies(dir: string): void {
  const copies = readdirSync(dir)
    .filter((f) => /^Before restore .+\.turnout$/.test(f))
    .map((f) => ({ path: join(dir, f), at: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.at - a.at)
  for (const { path, at } of copies.slice(KEEP_COPIES)) if (Date.now() - at > KEEP_MS) rmSync(path, { force: true })
}

/**
 * Replaces everything with the backup, or changes nothing. `seen` is the summary the person said yes to: the file is
 * checked again, and a different one now at that path is refused. The caller must log everyone out.
 */
export function restoreBackup(ctx: Ctx, path: string, seen: BackupSummary, copiesDir: string): { orgName: string; safetyCopy: string | null } {
  const { db } = ctx
  requireRestore(ctx)
  const safetyCopy = withBackup(path, (src, info) => {
    if (JSON.stringify(info) !== JSON.stringify(seen)) throw new AppError('CONFLICT', 'That file changed after you picked it. Pick it again.')
    const copy = saveSafetyCopy(ctx, copiesDir)
    try {
      tx(db, () => {
        const by = ctx.user ? `By ${ctx.user.fullName} (${ctx.user.email}). ` : ''
        clearData(db)
        for (const table of DATA_TABLES) copyTable(src, db, table)
        migrateLegacyInstall(db) // a backup from before first-run setup doesn't say whether it is the example
        // No actor: whoever restored it may have no account in the restored data, or a different person may have their number.
        audit(db, ctx.now(), null, 'restore_backup', 'system', null, `${by}Backup saved ${info.savedAt.replace('T', ' ')}`)
      })
    } catch (err) {
      if (copy) rmSync(copy, { force: true }) // nothing changed, so it would only push out a useful one
      const { errcode, code } = err as { errcode?: number; code?: string }
      // SQLITE_CONSTRAINT: a rule of ours refused a row. ERR_OUT_OF_RANGE: a number too big to be real.
      if ((errcode !== undefined && (errcode & 0xff) === 19) || code === 'ERR_OUT_OF_RANGE') throw damaged()
      throw err
    }
    return copy
  })
  backfillSkills(db)
  try {
    if (safetyCopy) dropOldCopies(copiesDir)
  } catch {
    // An old copy that can't be deleted is no reason to report a finished restore as failed.
  }
  return { orgName: orgName(ctx), safetyCopy }
}
