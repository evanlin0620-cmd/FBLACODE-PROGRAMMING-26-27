import { describe, expect, it } from 'vitest'
import { monthBars } from '../../src/renderer/src/lib/chart'

/** n months in a row, ending at `last`. */
const range = (n: number, last: string, hours = 1290.75): { month: string; hours: number }[] => {
  const end = Number(last.slice(0, 4)) * 12 + Number(last.slice(5)) - 1
  return Array.from({ length: n }, (_, i) => {
    const m = end - n + 1 + i
    return { month: `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`, hours }
  })
}

describe('monthBars', () => {
  it('writes the exact figure on six bars, zero included, and marks only the month in progress', () => {
    const bars = monthBars([{ month: '2026-10', hours: 1290.75 }, { month: '2026-11', hours: 0 }, { month: '2026-12', hours: 17 }], '2026-12')
    expect(bars.map((b) => b.value)).toEqual(['1,290.75', '0', '17'])
    expect(bars.map((b) => b.under)).toEqual(['2026', '', 'so far'])
    expect(bars.every((b) => b.exact)).toBe(true)
  })
  it('names every month over 13, drops a year that would touch the next one, and owns up to rounding', () => {
    const bars = monthBars(range(13, '2026-12'), '2026-12')
    expect(bars.map((b) => b.name)).toEqual(['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
    expect(bars.map((b) => b.under).filter(Boolean)).toEqual(['2026', 'so far'])
    expect(bars[0]).toMatchObject({ value: '1,291', exact: false })
  })
  it('thins the labels over three years without losing the last month', () => {
    const months = range(37, '2026-12', 10)
    months[5]!.hours = 99
    const bars = monthBars(months, '2027-01')
    expect(bars.at(-1)!.name).toBe('Dec')
    expect(bars.filter((b) => b.name).length).toBeLessThanOrEqual(13)
    expect(bars.filter((b) => b.value).map((b) => b.value)).toEqual(['99'])
    expect(bars.map((b) => b.under).filter(Boolean)).toEqual(['2024', '2025', '2026']) // Dec 2023 has no room beside 2024
  })
  it('handles no months', () => expect(monthBars([], '2026-12')).toEqual([]))
})
