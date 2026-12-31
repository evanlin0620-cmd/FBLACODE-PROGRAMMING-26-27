/** What is written on and under each bar of the month chart. */
import { fmtCount, fmtHours, fmtMonth } from './format'

export interface MonthBar {
  month: string // "2026-11"
  hours: number
  /** Month name, or '' where a long range has no room for every one. */
  name: string
  /** Under the name: the year at the first bar and each January, or "so far" for the month in progress. */
  under: string
  soFar: boolean
  /** Written above the bar; '' on long ranges, except on the highest month. */
  value: string
  /** The label is the whole figure, not a rounded one. */
  exact: boolean
}

const ROOM = 13 // names and rounded figures fit side by side up to about a year; exact figures up to six

export function monthBars(months: { month: string; hours: number }[], thisMonth: string): MonthBar[] {
  const n = months.length
  const every = Math.ceil(n / ROOM)
  const gap = n > 6 ? Math.max(2, every) : every // columns between two years; one is too narrow past six bars
  const top = months.reduce((best, m, i) => (m.hours > months[best]!.hours ? i : best), 0)
  const january = months.findIndex((m, i) => i > 0 && m.month.endsWith('-01'))
  const endsSoFar = months[n - 1]?.month === thisMonth
  return months.map(({ month, hours }, i) => {
    const soFar = month === thisMonth
    // A year is dropped where it would run into the next label on that line.
    const year = i === 0 ? january === -1 || january >= gap : month.endsWith('-01') && (!endsSoFar || n - 1 - i >= gap)
    const shown = n <= ROOM || i === top
    const value = !shown ? '' : n <= 6 || hours < 100 ? fmtHours(hours) : fmtCount(Math.round(hours))
    return {
      month,
      hours,
      name: (n - 1 - i) % every === 0 ? fmtMonth(month) : '',
      under: soFar ? 'so far' : year ? month.slice(0, 4) : '',
      soFar,
      value,
      exact: value === fmtHours(hours)
    }
  })
}
