/**
 * Opens the SQLite database using Node's built-in node:sqlite module,
 * so the app needs no native database package.
 */
import { DatabaseSync } from 'node:sqlite'
import { SCHEMA } from './schema'
import { fold } from '@shared/fold'

export type Db = DatabaseSync

/** Opens (or creates) the database file and makes sure all tables exist. Pass ':memory:' in tests. */
export function openDb(file: string): Db {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;')
  db.function('fold', { deterministic: true }, (s) => fold(String(s ?? '')))
  db.exec(SCHEMA)
  // Columns added after release: CREATE IF NOT EXISTS won't add them to an existing database.
  addColumn(db, 'signups', 'reminded_at TEXT')
  addColumn(db, 'signups', "plan TEXT NOT NULL DEFAULT ''")
  addColumn(db, 'certificates', 'activities TEXT')
  addColumn(db, 'certificates', 'volunteer_name TEXT')
  addColumn(db, 'certificates', 'organization TEXT')
  return db
}

function addColumn(db: Db, table: string, column: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
  if (!cols.some((c) => c.name === column.split(' ')[0])) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column}`)
}

/**
 * Runs fn inside one transaction. If anything throws, every change is undone.
 * BEGIN IMMEDIATE takes the write lock up front, so two sign-ups can't both
 * read "1 slot left" and both take it.
 */
export function tx<T>(db: Db, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

/** A LIKE pattern for "contains q", with q's own % _ and \ taken literally. Use it as `fold(column) LIKE ? ESCAPE '\'`. */
export const contains = (q: string): string => `%${fold(q).replace(/[\\%_]/g, '\\$&')}%`

/** The volunteer's email when somebody else has the same name, so a list can tell them apart, else ''. `u` is the users row. */
export const SAME_NAME_EMAIL = `CASE WHEN fold(u.full_name) IN
  (SELECT fold(full_name) FROM users WHERE role = 'volunteer' GROUP BY 1 HAVING COUNT(*) > 1) THEN u.email ELSE '' END`

/** Shorthand: one row or undefined. */
export function one<T>(db: Db, sql: string, ...params: (string | number | null)[]): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined
}

/** Shorthand: all rows. */
export function all<T>(db: Db, sql: string, ...params: (string | number | null)[]): T[] {
  return db.prepare(sql).all(...params) as T[]
}

/** Shorthand: run a write and return the new row id. */
export function run(db: Db, sql: string, ...params: (string | number | null)[]): number {
  return Number(db.prepare(sql).run(...params).lastInsertRowid)
}
