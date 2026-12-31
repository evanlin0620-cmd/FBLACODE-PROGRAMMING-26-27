/** Date and number formatting for display. Stored values stay "YYYY-MM-DDTHH:mm". */
import { isFar, toStamp } from '@shared/time'
import type { Activity } from '@shared/types'

export { fmtHours, hoursText } from '@shared/time'

const asDate = (stamp: string): Date => new Date(stamp.length === 10 ? `${stamp}T00:00` : stamp)

// Built once: toLocaleDateString(locale, options) builds a new formatter on every call, which made a long list
// (a year of report entries) take seconds to draw.
const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const DAY_YEAR = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const TIME = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' })
const MONTH_YEAR = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const COUNT = new Intl.NumberFormat('en-US')

/** "Fri, Jan 8", with the year once it's far off. */
export const fmtDay = (s: string): string => (isFar(s) ? DAY_YEAR : DAY).format(asDate(s))

export const fmtDate = (s: string): string => DATE.format(asDate(s))

export const fmtTime = (s: string): string => TIME.format(asDate(s))

export const fmtRange = (start: string, end: string): string => `${fmtTime(start)} – ${fmtTime(end)}`

export const fmtMonth = (ym: string): string => MONTH.format(asDate(`${ym}-01`))

/** "2026-11" -> "November 2026" */
export const fmtMonthYear = (ym: string): string => MONTH_YEAR.format(asDate(`${ym}-01`))

export const fmtWhen = (s: string): string => `${fmtDate(s)}, ${fmtTime(s)}`

/** 1284 -> "1,284" */
export const fmtCount = (n: number): string => COUNT.format(n)

/** Why nobody can sign up or cancel any more, or null while they can. */
export function closedLabel(a: Pick<Activity, 'status' | 'startAt' | 'endAt'>): 'Cancelled' | 'Finished' | 'Already started' | null {
  const now = nowStamp()
  if (a.status === 'cancelled') return 'Cancelled'
  return a.endAt < now ? 'Finished' : a.startAt <= now ? 'Already started' : null
}

/** "3 of 20 spots left", "Last spot" ("1 spot open" when it's the only one), or "Full, 12 on waitlist"; "3 of 20 filled" once the shift is closed. */
export function spotsLabel(
  { confirmed, capacity, waitlisted }: Pick<Activity, 'confirmed' | 'capacity' | 'waitlisted'>,
  closed = false
): string {
  if (closed) return `${fmtCount(confirmed)} of ${fmtCount(capacity)} filled`
  const left = capacity - confirmed
  if (left <= 0) return waitlisted > 0 ? `Full, ${fmtCount(waitlisted)} on waitlist` : 'Full, waitlist open'
  if (capacity === 1) return '1 spot open' // "last" would say the others were taken
  return left === 1 ? 'Last spot' : `${fmtCount(left)} of ${fmtCount(capacity)} spots left`
}

/** A name for a message or a button, with the email when two people share the name. */
export const whoIs = (name: string, sameNameEmail: string): string => (sameNameEmail ? `${name} (${sameNameEmail})` : name)

const CHARACTERS = new Intl.Segmenter()
/** The first letter of the first two words that have one: "🦊 Fox Hollis" is FH. A name with no letters gives its first character. */
export const initials = (name: string): string => {
  const words = name.split(/\s+/).filter(Boolean).map((w) => Array.from(CHARACTERS.segment(w), (c) => c.segment))
  const letters = words.flatMap((w) => w.find((c) => /^\p{L}/u.test(c)) ?? [])
  return (letters.length ? letters.slice(0, 2).join('') : (words[0]?.[0] ?? '')).toUpperCase()
}

/** Now as "YYYY-MM-DDTHH:mm" in local time, the same format the database stores. */
export const nowStamp = (): string => toStamp(new Date())

/** Today's date as "YYYY-MM-DD" in local time. */
export const today = (): string => nowStamp().slice(0, 10)

/** "abcd1234" -> "ABCD-1234": a certificate code typed or pasted is grouped in fours as it's entered, like the printed one. */
export const chunkCode = (raw: string): string => {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c
}

/** Hours per tally mark: one hour up to a 50-hour goal, then enough that the row stays at about 50 marks. */
export const tallyUnit = (goal: number): number => (goal <= 50 ? 1 : Math.ceil(goal / 50))
