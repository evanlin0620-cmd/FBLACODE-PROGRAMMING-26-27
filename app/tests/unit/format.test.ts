import { describe, expect, it } from 'vitest'
import { chunkCode, closedLabel, fmtCount, spotsLabel } from '../../src/renderer/src/lib/format'

describe('spotsLabel', () => {
  it('counts open spots with separators', () => {
    expect(spotsLabel({ confirmed: 2, capacity: 1500, waitlisted: 0 })).toBe('1,498 of 1,500 spots left')
  })
  it('says "Last spot" when one is left', () => {
    expect(spotsLabel({ confirmed: 4, capacity: 5, waitlisted: 0 })).toBe('Last spot')
    expect(spotsLabel({ confirmed: 0, capacity: 1, waitlisted: 0 })).toBe('1 spot open') // nobody took the others
  })
  it('shows the waitlist once full', () => {
    expect(spotsLabel({ confirmed: 1, capacity: 1, waitlisted: 1284 })).toBe('Full · 1,284 on waitlist')
    expect(spotsLabel({ confirmed: 3, capacity: 3, waitlisted: 0 })).toBe('Full · waitlist open')
  })
  it('counts filled spots once the shift is closed', () => {
    expect(spotsLabel({ confirmed: 1, capacity: 4, waitlisted: 0 }, true)).toBe('1 of 4 filled')
  })
  it('formats counts', () => expect(fmtCount(1284)).toBe('1,284'))
})

describe('closedLabel', () => {
  const shift = (startAt: string, endAt: string, status: 'open' | 'cancelled' = 'open') =>
    closedLabel({ startAt, endAt, status })
  it('says why a shift is closed, and nothing while it is still open', () => {
    expect(shift('2999-01-01T09:00', '2999-01-01T12:00')).toBeNull()
    expect(shift('2020-01-01T09:00', '2999-01-01T12:00')).toBe('Already started')
    expect(shift('2020-01-01T09:00', '2020-01-01T12:00')).toBe('Finished')
    expect(shift('2020-01-01T09:00', '2020-01-01T12:00', 'cancelled')).toBe('Cancelled')
  })
})

describe('chunkCode', () => {
  it('groups a typed or pasted certificate code in fours', () => {
    expect(chunkCode('abcd1234')).toBe('ABCD-1234')
    expect(chunkCode('ab')).toBe('AB')
    expect(chunkCode('ABCD-12')).toBe('ABCD-12')
    expect(chunkCode(' ab cd-12 34 99')).toBe('ABCD-1234')
  })
})
