/** Recommendations, the Help assistant, reports, and the demo seed. */
import { describe, expect, it } from 'vitest'
import { rankByPicks, recommend, scoreActivity, shiftFit, shiftsNeedingPeople, timeWarning, topReason } from '../../src/shared/recommendations'
import { answer } from '../../src/shared/help'
import type { Activity, Profile, ShiftNeed } from '../../src/shared/types'
import { openDb } from '../../src/main/db'
import { seedDemo } from '../../src/main/db/seed'
import { DEMO_ADMIN, DEMO_VOLUNTEER } from '../../src/shared/types'
import { login } from '../../src/main/services/auth'
import { hoursReport, impactStats, reportToCsv, volunteerDashboard } from '../../src/main/services/reports'
import { toStamp } from '../../src/shared/time'
import { makeWorld } from './helpers'
import { signUp } from '../../src/main/services/signups'
import { logHours, reviewHours } from '../../src/main/services/hours'

const activity = (patch: Partial<Activity> = {}): Activity => ({
  id: 1,
  title: 'Health Screening',
  type: 'Health',
  description: '',
  location: '',
  startAt: '2026-11-14T09:00', // a Saturday
  endAt: '2026-11-14T12:00',
  capacity: 5,
  status: 'open',
  skills: [{ id: 1, name: 'Spanish translator' }, { id: 2, name: 'First aid / CPR' }],
  confirmed: 0,
  waitlisted: 0,
  mySignup: null,
  myWaitlistPosition: null,
  myPlan: '',
  ...patch
})

const profile = (patch: Partial<Profile> = {}): Profile => ({
  userId: 1,
  email: '',
  fullName: '',
  phone: '',
  bio: '',
  interests: [],
  skills: [],
  availability: [],
  hourGoal: 20,
  ...patch
})

describe('recommendation score', () => {
  it('counts free times that touch as one, like the coordinator’s list does', () => {
    const a = activity()
    const availability = [{ weekday: 6, start: '08:00', end: '10:00' }, { weekday: 6, start: '10:00', end: '13:00' }]
    expect(shiftFit(a, availability)).toBe('full')
    expect(scoreActivity(a, profile({ availability })).factors.find((f) => f.label === 'Availability')).toMatchObject({ points: 30, note: 'Fits your Saturday availability' })
  })

  it('gives 100 for full skill, availability, and interest match', () => {
    const p = profile({
      skills: [{ id: 1, name: 'Spanish translator' }, { id: 2, name: 'First aid / CPR' }],
      availability: [{ weekday: 6, start: '08:00', end: '13:00' }],
      interests: ['Health']
    })
    const r = scoreActivity(activity(), p)
    expect(r.score).toBe(100)
    expect(r.reasons).toContain('Fits your Saturday availability')
  })

  it('gives partial credit for half the skills and half the time', () => {
    const p = profile({ skills: [{ id: 1, name: 'Spanish translator' }], availability: [{ weekday: 6, start: '10:30', end: '15:00' }] })
    const r = scoreActivity(activity(), p)
    expect(r.score).toBe(25 + 15)
    expect(r.factors.map((f) => [f.label, f.points, f.max])).toEqual([
      ['Skills', 25, 50],
      ['Availability', 15, 30],
      ['Interest', 0, 20]
    ])
    expect(r.reasons).not.toContain(r.factors[2]!.note) // a factor that earned nothing isn't listed as a reason
  })

  it('only recommends matches of 50% or better', () => {
    const weak = profile({ skills: [{ id: 1, name: 'Spanish translator' }], availability: [{ weekday: 6, start: '10:30', end: '15:00' }] }) // scores 40
    const strong = profile({ skills: [{ id: 1, name: 'Spanish translator' }, { id: 2, name: 'First aid / CPR' }], availability: [{ weekday: 6, start: '08:00', end: '13:00' }] })
    expect(recommend([activity()], weak)).toEqual([])
    expect(recommend([activity()], strong)).toHaveLength(1)
  })

  it('offers an opening without claiming a personal match for a new volunteer', () => {
    const anyone = activity({ skills: [] })
    expect(scoreActivity(anyone, profile()).score).toBe(50)
    expect(topReason(recommend([anyone], profile())[0]!)).toBe('Coming up with an open spot')
    expect(recommend([anyone], profile({ interests: ['Health'] }))).toHaveLength(1)
  })

  it('prefers openings within free times and never pads a good match with fallback shifts', () => {
    const p = profile({ availability: [{ weekday: 6, start: '08:00', end: '13:00' }] })
    const early = activity({ id: 2, startAt: '2026-11-13T09:00', endAt: '2026-11-13T12:00' })
    const options = [early, activity({ id: 3, confirmed: 5 }), activity({ id: 4, mySignup: 'confirmed' }), activity()]
    const picks = recommend(options, p)
    expect(picks.map((r) => r.activity.id)).toEqual([1])
    expect(topReason(picks[0]!)).toBe('Open spot during your free time')
    const strong = recommend([activity({ skills: [] }), early], p)
    expect(strong).toHaveLength(1)
    expect(topReason(strong[0]!)).toBe('Fits your Saturday availability')
  })

  it('moves full activities down', () => {
    const p = profile({ interests: ['Health'] })
    expect(scoreActivity(activity({ confirmed: 5 }), p).score).toBeLessThan(scoreActivity(activity(), p).score)
  })
})

describe('help assistant', () => {
  it('answers typed questions in everyday words', () => {
    expect(answer('how do i register for an event', 'volunteer')[0].id).toBe('signup-shift')
    expect(answer('my hours are missing from my total', 'volunteer')[0].id).toBe('hours-pending')
    expect(answer('where do I get a certificate for school?', 'volunteer')[0].id).toBe('certificate')
    expect(answer('find a spanish translator', 'admin')[0].id).toBe('admin-find-volunteer')
  })

  it('only shows answers meant for the user’s role', () => {
    expect(answer('approve hours', 'volunteer').map((f) => f.id)).not.toContain('admin-approve')
  })

  it('returns nothing for gibberish', () => {
    expect(answer('qwzx plorb', 'volunteer')).toEqual([])
  })
})

describe('sign-up picker order', () => {
  const full = { capacity: 3, confirmed: 3 }
  const deck = [
    activity({ id: 1, type: 'Environmental', skills: [], startAt: '2026-11-21T08:00' }), // Saturday
    activity({ id: 2, type: 'Food Bank', startAt: '2026-11-19T09:00', ...full }), // Thursday
    activity({ id: 3, type: 'Health', startAt: '2026-11-16T09:00' }), // Monday
    activity({ id: 4, type: 'Food Bank', startAt: '2026-11-28T09:00' }) // Saturday
  ]
  const order = (...picks: [Activity['type'][], number[]]): number[] => rankByPicks(deck, ...picks).map((r) => r.activity.id)
  const matches = (...picks: [Activity['type'][], number[]]): number[] =>
    rankByPicks(deck, ...picks).filter((r) => r.match).map((r) => r.activity.id)

  it('puts a full Food Bank shift above one that needs no skills when Food Bank is picked', () => {
    expect(order(['Food Bank'], [])).toEqual([4, 2, 3, 1]) // the open match first, then the full one
    expect(matches(['Food Bank'], [])).toEqual([4, 2])
  })

  it('ranks on a day alone, and higher when type and day both fit', () => {
    expect(order([], [6])).toEqual([1, 4, 3, 2])
    expect(matches([], [6])).toEqual([1, 4])
    expect(order(['Food Bank'], [6])).toEqual([4, 1, 2, 3])
  })

  it('lists the soonest first with no picks, full shifts after the open ones, and claims no matches', () => {
    expect(order([], [])).toEqual([3, 1, 4, 2])
    expect(matches([], [])).toEqual([])
  })
})

describe('demo data and reports', () => {
  const now = new Date('2026-11-05T12:00')
  const db = openDb(':memory:')
  seedDemo(db, now)
  const ctxFor = (email: string, password: string) => {
    const guest = { db, user: null, now: () => toStamp(now) }
    return { ...guest, user: login(guest, { email, password }) }
  }

  it('seeds working demo accounts', () => {
    expect(ctxFor(DEMO_ADMIN.email, DEMO_ADMIN.password).user.role).toBe('admin')
    expect(ctxFor(DEMO_VOLUNTEER.email, DEMO_VOLUNTEER.password).user.role).toBe('volunteer')
  })

  it('fills the dashboards', () => {
    const stats = impactStats(ctxFor(DEMO_ADMIN.email, DEMO_ADMIN.password))
    expect(stats.totalApprovedHours).toBeGreaterThan(0)
    expect(stats.pendingApprovals).toBeGreaterThan(0)
    expect(stats.hoursByMonth).toHaveLength(6)
    const dash = volunteerDashboard(ctxFor(DEMO_VOLUNTEER.email, DEMO_VOLUNTEER.password))
    expect(dash.upcoming.length).toBeGreaterThan(0)
    expect(dash.recommendations.length).toBeGreaterThan(0)
  })

  it('gives the journey rail stages that agree with the hour totals', () => {
    const vol = ctxFor(DEMO_VOLUNTEER.email, DEMO_VOLUNTEER.password)
    const dash = volunteerDashboard(vol)
    const sum = (status: string): number => dash.logs.filter((l) => l.status === status).reduce((t, l) => t + l.hours, 0)
    expect(dash.logs.every((l) => l.userId === vol.user.id)).toBe(true) // only their own records
    expect(sum('approved')).toBe(dash.approvedHours)
    expect(sum('pending')).toBe(dash.pendingHours)
    // A shift is never both waiting to be logged and already logged.
    const logged = new Set(dash.logs.filter((l) => l.status !== 'rejected').map((l) => l.activityId))
    expect(dash.toLog.every((s) => !logged.has(s.activityId) && s.type.length > 0)).toBe(true)
  })

  it('fills missing months across New Year without adding entries to the CSV', () => {
    const w = makeWorld('2026-11-01T08:00')
    const admin = w.as(w.admin)
    const volunteer = w.as(w.volunteer())
    expect(hoursReport(admin).byMonth).toEqual([])
    for (const day of ['2026-11-02', '2027-02-02']) {
      const activityId = w.activity({ startAt: `${day}T09:00`, endAt: `${day}T12:00` })
      signUp(volunteer, activityId)
      w.clock.now = `${day}T13:00`
      const log = logHours(volunteer, { activityId, hours: 3, note: '' })
      reviewHours(admin, { ids: [log.id], decision: 'approved', note: '' })
    }
    const report = hoursReport(admin)
    expect(report.byMonth).toEqual([
      { month: '2026-11', hours: 3 },
      { month: '2026-12', hours: 0 },
      { month: '2027-01', hours: 0 },
      { month: '2027-02', hours: 3 }
    ])
    expect(report.totalHours).toBe(6)
    expect(reportToCsv(report).split('\r\n')).toHaveLength(4)
    expect(hoursReport(admin, { from: '2027-01-01' }).byMonth).toEqual([{ month: '2027-02', hours: 3 }])
  })

  it('filters the report and exports CSV that matches the totals', () => {
    const admin = ctxFor(DEMO_ADMIN.email, DEMO_ADMIN.password)
    const all = hoursReport(admin, {})
    const food = hoursReport(admin, { type: 'Food Bank' })
    expect(food.rows.every((r) => r.activityType === 'Food Bank')).toBe(true)
    expect(food.totalHours).toBeLessThan(all.totalHours)
    expect(() => hoursReport(admin, { from: '2026-11-01', to: '2026-10-01' })).toThrow(/fix the highlighted/)
    const csv = reportToCsv(food).split('\r\n')
    expect(csv[0]).toBe('"Volunteer","Email","Shift","Type","Date","Hours"')
    expect(csv).toHaveLength(food.rows.length + 2)
  })

  it('stops CSV cells from running as spreadsheet formulas', () => {
    const row = { volunteerName: '=HYPERLINK("http://x")', volunteerEmail: '@a', sameNameEmail: '', activityTitle: 'Plain', activityType: 'Health' as const, date: '2026-11-01', hours: 2 }
    const line = reportToCsv({ ...hoursReport(ctxFor(DEMO_ADMIN.email, DEMO_ADMIN.password), {}), rows: [row] }).split('\r\n')[1]
    expect(line).toBe(`"'=HYPERLINK(""http://x"")","'@a","Plain","Health","2026-11-01","2"`)
  })
})

describe('shifts that need people', () => {
  const now = '2026-10-28T12:00' // the clocks go back on Nov 1
  const need = (id: number, startAt: string, confirmed: number, capacity: number, missingSkills: string[] = []): ShiftNeed => ({
    id, title: `Shift ${id}`, type: 'Health', startAt, confirmed, capacity, missingSkills
  })
  const order = (...shifts: ShiftNeed[]): number[] => shiftsNeedingPeople(shifts, now).map((s) => s.id)

  it('puts this week before next week, and the emptiest first within a week', () => {
    expect(
      order(
        need(1, '2026-11-04T08:00', 0, 6), // seven days off, so next week
        need(2, '2026-11-03T23:00', 2, 5),
        need(3, '2026-10-30T09:00', 1, 5),
        need(4, '2026-10-29T09:00', 1, 5)
      )
    ).toEqual([4, 3, 2, 1])
  })

  it('leaves out full shifts and ones at least half full, unless a skill is missing', () => {
    expect(order(need(1, '2026-10-29T09:00', 3, 6), need(2, '2026-10-29T09:00', 6, 6, ['Cooking']), need(3, '2026-10-29T09:00', 5, 6, ['Cooking']))).toEqual([3])
  })
})

describe('why a shift is suggested', () => {
  it('never gives "no skills needed" as the reason, and warns when the time doesn’t fit', () => {
    const r = scoreActivity(activity({ skills: [] }), profile({ interests: ['Health'], availability: [{ weekday: 1, start: '08:00', end: '12:00' }] }))
    expect(topReason(r)).toBe('You’re interested in Health')
    expect(timeWarning(r)).toBe('Outside your usual free times')
  })
  it('says the free times are missing instead of calling the shift outside them', () => {
    expect(timeWarning(scoreActivity(activity(), profile({ interests: ['Health'] })))).toBe('You haven’t added your free times yet')
  })
  it('has no warning when the shift fits', () => {
    const r = scoreActivity(activity(), profile({ availability: [{ weekday: 6, start: '08:00', end: '13:00' }] }))
    expect(timeWarning(r)).toBeNull()
  })
})
