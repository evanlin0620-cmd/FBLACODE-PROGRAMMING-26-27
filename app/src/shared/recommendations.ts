/**
 * "Recommended for you": ranks upcoming activities for one volunteer.
 *
 * Score (0-100) =
 *   50 points for skills:        share of the activity's required skills the volunteer has
 *                                (activities with no required skills get the full 50)
 *   30 points for availability:  the shift fits inside one of their weekly time blocks
 *                                (partial overlap earns part of the points)
 *   20 points for interest:      the activity type is one of their interests
 * Full activities are moved down by 25 points, because the volunteer would only
 * join a waitlist. Each match also adds a plain-English reason to show on the card.
 */
import type { Activity, AvailabilityBlock, Factor, Profile, Recommendation, ShiftNeed, VolunteerSuggestion } from './types'
import { WEEKDAYS } from './types'
import { timeOf, weekdayOf } from './time'

/** A day ticked as "free" on the sign-up screen becomes this availability block. */
export const FREE_DAY = { start: '08:00', end: '20:00' } as const

const minutes = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/** Profiles can have consecutive free blocks. Count all the covered minutes, including a shared boundary. */
export function shiftFit(activity: Activity, blocks: AvailabilityBlock[]): VolunteerSuggestion['fit'] {
  if (!blocks.length) return 'unknown'
  const day = weekdayOf(activity.startAt)
  const start = minutes(timeOf(activity.startAt))
  const end = minutes(timeOf(activity.endAt))
  let covered = 0
  for (const b of blocks) {
    if (b.weekday === day) covered += Math.max(0, Math.min(end, minutes(b.end)) - Math.max(start, minutes(b.start)))
  }
  return covered >= end - start ? 'full' : covered ? 'partial' : 'outside'
}

export function scoreActivity(activity: Activity, profile: Pick<Profile, 'skills' | 'availability' | 'interests'>): Recommendation {
  // Skills
  const mySkills = new Set(profile.skills.map((s) => s.id))
  const matched = activity.skills.filter((s) => mySkills.has(s.id))
  const skillPoints = activity.skills.length === 0 ? 50 : (50 * matched.length) / activity.skills.length
  const skillNote =
    matched.length > 0
      ? `Uses your skill${matched.length > 1 ? 's' : ''}: ${matched.map((s) => s.name).join(', ')}`
      : activity.skills.length === 0
        ? 'No special skills needed'
        : 'Needs skills you haven’t listed'

  // Availability: best overlap between the shift and any block on the same weekday
  const day = weekdayOf(activity.startAt)
  const shiftStart = minutes(timeOf(activity.startAt))
  const shiftEnd = minutes(timeOf(activity.endAt))
  let bestFit = 0
  for (const b of profile.availability) {
    if (b.weekday !== day) continue
    const overlap = Math.min(shiftEnd, minutes(b.end)) - Math.max(shiftStart, minutes(b.start))
    bestFit = Math.max(bestFit, overlap / (shiftEnd - shiftStart))
  }
  const availabilityPoints = 30 * Math.max(0, bestFit)
  const availabilityNote =
    bestFit >= 1
      ? `Fits your ${WEEKDAYS[day]} availability`
      : bestFit > 0
        ? `Partly fits your ${WEEKDAYS[day]} availability`
        : profile.availability.length === 0
          ? 'You haven’t added your free times yet'
          : 'Outside your usual free times'

  // Interest
  const interested = profile.interests.includes(activity.type)

  const factors: Factor[] = [
    { label: 'Skills', points: Math.round(skillPoints), max: 50, note: skillNote },
    { label: 'Availability', points: Math.round(availabilityPoints), max: 30, note: availabilityNote },
    { label: 'Interest', points: interested ? 20 : 0, max: 20, note: interested ? `You’re interested in ${activity.type}` : `${activity.type} isn’t one of your interests` }
  ]
  // Reasons are the factors that earned points, so the card only lists what helped.
  const reasons = factors.filter((f) => f.points > 0).map((f) => f.note)

  let score = skillPoints + availabilityPoints + (interested ? 20 : 0)
  const full = activity.confirmed >= activity.capacity
  if (full) {
    score -= 25
    reasons.push('Full right now, so you’d join the waitlist')
  }
  return { activity, score: Math.max(0, Math.min(100, Math.round(score))), reasons, factors }
}

/**
 * The sign-up screen's order, from the types and weekdays someone just tapped (they have no skills or profile yet):
 * most picks met first, then open before full, then soonest. Meeting any pick is a match.
 */
export function rankByPicks(
  activities: Activity[],
  types: Activity['type'][],
  weekdays: number[]
): { activity: Activity; match: boolean }[] {
  return activities
    .map((activity) => ({
      activity,
      hits: Number(types.includes(activity.type)) + Number(weekdays.includes(weekdayOf(activity.startAt))),
      full: activity.confirmed >= activity.capacity
    }))
    .sort(
      (a, b) =>
        b.hits - a.hits ||
        Number(a.full) - Number(b.full) ||
        a.activity.startAt.localeCompare(b.activity.startAt)
    )
    .map(({ activity, hits }) => ({ activity, match: hits > 0 }))
}

/**
 * Why a shift is suggested, in one line: the strongest factor that earned points. A shift that asks for no skills gives
 * everyone full skill points, so that never counts as a reason.
 */
export function topReason(r: Pick<Recommendation, 'activity' | 'factors' | 'fallbackReason'>): string {
  if (r.fallbackReason) return r.fallbackReason
  const earned = r.factors.filter((f) => f.points > 0 && (f.label !== 'Skills' || r.activity.skills.length > 0))
  return ([...earned].sort((x, y) => y.points / y.max - x.points / x.max)[0] ?? r.factors[0])?.note ?? ''
}

/** What to know before saying yes: the shift is outside, or only partly inside, the times the volunteer gave. */
export function timeWarning(r: Pick<Recommendation, 'activity' | 'factors'>): string | null {
  const time = r.factors.find((f) => f.label === 'Availability')
  return time && time.points < time.max && time.note !== topReason(r) ? time.note : null
}

/**
 * The coordinator's to-do list: upcoming shifts with a free spot that are under half full or missing a skill.
 * This week's come first, then next week's, and so on; within a week the emptiest leads, then the soonest.
 */
export function shiftsNeedingPeople(shifts: ShiftNeed[], now: string): ShiftNeed[] {
  const midnight = (stamp: string): number => new Date(`${stamp.slice(0, 10)}T00:00`).getTime()
  // Rounded: a day is 23 or 25 hours long when the clocks change.
  const week = (s: ShiftNeed): number => Math.floor(Math.round((midnight(s.startAt) - midnight(now)) / 86_400_000) / 7)
  return shifts
    .filter((s) => s.confirmed < s.capacity && (s.confirmed * 2 < s.capacity || s.missingSkills.length > 0))
    .sort((a, b) => week(a) - week(b) || a.confirmed / a.capacity - b.confirmed / b.capacity || a.startAt.localeCompare(b.startAt))
}

/** Minimum for a personal match. */
export const MIN_MATCH = 50

/**
 * Ranks activities the volunteer hasn't joined yet, best match first. Weak matches (under MIN_MATCH) aren't shown,
 * nor is one that earned only skill points: a shift that needs no skills gives everyone 50, which says nothing about them.
 */
export function recommend(activities: Activity[], profile: Profile, limit = 3): Recommendation[] {
  const candidates = activities
    .filter((a) => a.mySignup === null && a.status === 'open')
    .map((a) => scoreActivity(a, profile))
  const matches = candidates
    .filter((r) => r.score >= MIN_MATCH && r.factors.some((f) => f.label !== 'Skills' && f.points > 0))
    .sort((x, y) => y.score - x.score || x.activity.startAt.localeCompare(y.activity.startAt))
    .slice(0, limit)
  // Sign-up collects days and interests, but no skills. If nothing qualifies yet,
  // offer actual openings, starting with ones inside those hours.
  if (matches.length || profile.skills.length) return matches
  const openings = candidates.filter(({ activity: a }) => a.confirmed < a.capacity)
    .sort((a, b) => a.activity.startAt.localeCompare(b.activity.startAt))
  const free = openings.filter((r) => shiftFit(r.activity, profile.availability) === 'full')
  return (free.length ? free : openings).slice(0, limit).map((r) => {
    const fallbackReason = free.length ? 'Open spot during your free time' : 'Coming up with an open spot'
    return { ...r, fallbackReason, reasons: [fallbackReason] }
  })
}
