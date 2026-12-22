/**
 * Runs before every Playwright command: removes data folders that earlier test runs left in the temp folder (they had
 * reached 2.4 GB). Only the names our own tests create, and only after two hours, so a run in another window
 * keeps its folder and a failure can still be looked into.
 */
import { readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export default function cleanTemp(): void {
  const cutoff = Date.now() - 2 * 60 * 60_000
  for (const entry of readdirSync(tmpdir(), { withFileTypes: true })) {
    // mkdtemp's exact shape: our prefix, then six random characters
    if (!entry.isDirectory() || !/^(servehub-(e2e|qa(-(auth|gate|pdf|resize))?)|turnout-(ics|log))-[A-Za-z0-9]{6}$/.test(entry.name))
      continue
    const path = join(tmpdir(), entry.name)
    try {
      if (statSync(path).mtimeMs < cutoff) rmSync(path, { recursive: true, force: true })
    } catch {
      // still open in another program; the next run gets it
    }
  }
}
