import { afterEach, describe, expect, it, vi } from 'vitest'
import { addVolunteerSchema } from '../../src/shared/schemas'
import { pastStart } from '../../src/shared/time'
import { chunkCode, closedLabel, fmtCount, fmtDay, initials, spotsLabel } from '../../src/renderer/src/lib/format'

describe('spotsLabel', () => {
  it('counts open spots with separators', () => {
    expect(spotsLabel({ confirmed: 2, capacity: 1500, waitlisted: 0 })).toBe('1,498 of 1,500 spots left')
  })
  it('says "Last spot" when one is left', () => {
    expect(spotsLabel({ confirmed: 4, capacity: 5, waitlisted: 0 })).toBe('Last spot')
    expect(spotsLabel({ confirmed: 0, capacity: 1, waitlisted: 0 })).toBe('1 spot open') // nobody took the others
  })
  it('shows the waitlist once full', () => {
    expect(spotsLabel({ confirmed: 1, capacity: 1, waitlisted: 1284 })).toBe('Full, 1,284 on waitlist')
    expect(spotsLabel({ confirmed: 3, capacity: 3, waitlisted: 0 })).toBe('Full, waitlist open')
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

it.each([
  ['Maya Chen', 'MC'],
  ['🦊 Fox Hollis', 'FH'],
  ['Jo', 'J'],
  ['Đặng Thị Ánh', 'ĐT'],
  ['(Bob) O’Hara', 'BO'],
  ['👩‍👩‍👧 42', '👩‍👩‍👧'],
  ['', '']
])('initials of “%s” are %s', (name, want) => expect(initials(name)).toBe(want))

describe('dates', () => {
  afterEach(() => vi.useRealTimers())
  it('names the year only once a day is far off', () => {
    vi.useFakeTimers({ now: new Date('2026-12-30T09:00') })
    expect(fmtDay('2027-01-08')).toBe('Fri, Jan 8')
    expect(fmtDay('2028-01-08')).toBe('Sat, Jan 8, 2028')
    expect(fmtDay('2025-12-30T09:00')).toBe('Tue, Dec 30, 2025')
  })
  it('says whether the day or only the time is too early', () => {
    const now = '2026-12-30T09:00'
    expect(pastStart('2026-12-29T18:00', now)).toMatch(/later date/)
    expect(pastStart('2026-12-30T08:00', now)).toMatch(/time/)
    expect(pastStart('2026-12-30T09:01', now)).toBeUndefined()
  })
})

it.each([
  ['(555) 123-4567', true],
  ['555-0177 ext. 204', true],
  ['+1 555 010 0177 x9', true],
  ['12 ext. 34567', false],
  ['555-0177 ext.', false],
  ['call me', false]
])('phone “%s” is accepted: %s', (phone, ok) =>
  expect(addVolunteerSchema.safeParse({ fullName: 'Rosa Delgado', email: 'rosa@example.test', phone, password: 'Welcome12' }).success).toBe(ok))

describe('chunkCode', () => {
  it('groups a typed or pasted certificate code in fours', () => {
    expect(chunkCode('abcd1234')).toBe('ABCD-1234')
    expect(chunkCode('ab')).toBe('AB')
    expect(chunkCode('ABCD-12')).toBe('ABCD-12')
    expect(chunkCode(' ab cd-12 34 99')).toBe('ABCD-1234')
  })
})
