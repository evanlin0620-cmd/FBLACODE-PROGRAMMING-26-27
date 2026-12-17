/** An installed app has no console, so unexpected errors must land in errors.log in the data folder. */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

const dir = mkdtempSync(join(tmpdir(), 'turnout-log-'))
vi.mock('electron', () => ({ app: { getPath: () => dir } }))
const { logError } = await import('../../src/main/error-log')

describe('logError', () => {
  it('appends each error, with its label and stack, to errors.log', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('[api] hours.log failed:', new Error('disk on fire'))
    logError('Unexpected error:', 'plain string')
    const lines = readFileSync(join(dir, 'errors.log'), 'utf8').trim().split('\n')
    expect(lines[0]).toMatch(/^\d{4}-\d\d-\d\dT.* \[api\] hours\.log failed: Error: disk on fire/)
    expect(lines.at(-1)).toMatch(/Unexpected error: plain string$/)
  })

  it('writes odd values without throwing', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const noStack = new Error('no stack')
    noStack.stack = undefined
    for (const v of [null, undefined, { code: 7 }, noStack]) expect(() => logError('odd:', v)).not.toThrow()
    const text = readFileSync(join(dir, 'errors.log'), 'utf8')
    expect(text).toContain('odd: null')
    expect(text).toContain('odd: undefined')
    expect(text).toContain('odd: [object Object]')
    expect(text).toContain('odd: no stack')
  })

  it('never throws when the log file cannot be written', async () => {
    vi.resetModules()
    vi.doMock('electron', () => ({ app: { getPath: () => join(dir, 'missing', 'folder') } }))
    const fresh = await import('../../src/main/error-log')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => fresh.logError('lost:', new Error('x'))).not.toThrow()
  })
})
