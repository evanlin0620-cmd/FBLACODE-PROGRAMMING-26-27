/** Unexpected errors, kept where someone can find them: an installed app has no console. */
import { app } from 'electron'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'

/** Prints the error and appends it, with the time, to errors.log in the data folder. */
export function logError(label: string, err: unknown): void {
  console.error(label, err)
  const detail = err instanceof Error ? (err.stack ?? err.message) : String(err)
  try {
    // shortcut: the file is never trimmed, fine while it only holds unexpected errors; rotate it if that changes.
    appendFileSync(join(app.getPath('userData'), 'errors.log'), `${new Date().toISOString()} ${label} ${detail}\n`)
  } catch {
    // A full or read-only disk must not turn one error into a crash.
  }
}
