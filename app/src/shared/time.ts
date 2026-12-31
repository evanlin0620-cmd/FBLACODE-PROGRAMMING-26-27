/**
 * Date helpers. All dates are stored as local-time strings like "2026-11-14T09:00"
 * (the same format an <input type="datetime-local"> produces). Strings in this
 * format sort in time order, so the database can compare them directly.
 */

const pad = (n: number): string => String(n).padStart(2, '0')

/** Formats a Date as "YYYY-MM-DDTHH:mm" in local time. */
export function toStamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Length of a shift in hours. */
export function hoursBetween(start: string, end: string): number {
  return (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000
}

const HOURS = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
/** 2 -> "2", 2.5 -> "2.5", 1284 -> "1,284" */
export const fmtHours = (h: number): string => HOURS.format(h)
/** "1 hour", "2.5 hours" */
export const hoursText = (h: number): string => `${fmtHours(h)} ${h === 1 ? 'hour' : 'hours'}`

/** Weekday (0 = Sunday) of a stamp. */
export function weekdayOf(stamp: string): number {
  return new Date(stamp).getDay()
}

/** "HH:mm" part of a stamp. */
export function timeOf(stamp: string): string {
  return stamp.slice(11, 16)
}

/** Ten months or more from today: a day named without its year would be read as the nearer one. */
export const isFar = (stamp: string): boolean =>
  Math.abs(new Date(stamp.length === 10 ? `${stamp}T00:00` : stamp).getTime() - Date.now()) > 300 * 86_400_000

/** What to say when a new shift would start in the past, or undefined when it wouldn't. */
export const pastStart = (startAt: string, now: string): string | undefined =>
  startAt > now ? undefined : startAt.slice(0, 10) < now.slice(0, 10) ? 'Pick today or a later date' : 'Pick a time later than now'

/** Friendly form for emails, e.g. "Thu, Dec 3 at 9:00 AM". */
export function prettyStamp(stamp: string): string {
  const d = new Date(stamp)
  const day = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: isFar(stamp) ? 'numeric' : undefined })
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return `${day} at ${time}`
}
