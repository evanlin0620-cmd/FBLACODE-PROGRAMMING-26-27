import { describe, expect, it } from 'vitest'
import { makeWorld } from './helpers'
import { cancelSignup, remindUpcoming, signUp } from '../../src/main/services/signups'
import { myNotifications } from '../../src/main/services/log'

describe('shift reminders at sign-in', () => {
  it('reminds once for each confirmed shift in the next 7 days, and skips the rest', () => {
    const w = makeWorld('2026-11-01T12:00')
    const v = w.volunteer()
    const soon = w.activity({
      title: 'Soon',
      startAt: '2026-11-04T09:00',
      endAt: '2026-11-04T12:00'
    })
    const later = w.activity({
      title: 'Later',
      startAt: '2026-11-20T09:00',
      endAt: '2026-11-20T12:00'
    })
    const full = w.activity({
      title: 'Full',
      startAt: '2026-11-05T09:00',
      endAt: '2026-11-05T12:00',
      capacity: 1
    })
    signUp(w.as(w.volunteer()), full)
    for (const id of [soon, later, full]) signUp(w.as(v), id) // v is waitlisted on Full

    expect(remindUpcoming(w.as(v))).toBe(1)
    const reminders = myNotifications(w.as(v)).filter((n) => n.type === 'shift_reminder')
    expect(reminders.map((n) => n.subject)).toEqual(['Coming up: Soon'])

    expect(remindUpcoming(w.as(v))).toBe(0) // a second sign-in sends nothing new
    w.clock.now = '2026-11-14T12:00'
    expect(remindUpcoming(w.as(v))).toBe(1) // Later is now inside the week
  })

  it('reminds again after a volunteer cancels and signs back up', () => {
    const w = makeWorld('2026-11-01T12:00')
    const v = w.volunteer()
    const id = w.activity({ startAt: '2026-11-04T09:00', endAt: '2026-11-04T12:00' })
    signUp(w.as(v), id)
    expect(remindUpcoming(w.as(v))).toBe(1)
    cancelSignup(w.as(v), id)
    signUp(w.as(v), id)
    expect(remindUpcoming(w.as(v))).toBe(1)
  })

  it('includes a shift starting exactly a week out, and nothing already started or past the week', () => {
    const w = makeWorld('2026-10-31T09:00')
    const v = w.volunteer()
    const join = (startAt: string, endAt: string): void => {
      signUp(w.as(v), w.activity({ title: startAt, startAt, endAt }))
    }
    join('2026-11-01T12:00', '2026-11-01T13:00') // starts the moment they sign in: out
    join('2026-11-08T12:00', '2026-11-08T12:01') // exactly 7 days: in
    join('2026-11-08T12:01', '2026-11-08T12:30') // a minute past the week: out
    w.clock.now = '2026-11-01T12:00'
    expect(remindUpcoming(w.as(v))).toBe(1)
    expect(myNotifications(w.as(v)).filter((n) => n.type === 'shift_reminder').map((n) => n.subject)).toEqual([
      'Coming up: 2026-11-08T12:00'
    ])
  })

  it('counts a week in calendar days across a month end', () => {
    const w = makeWorld('2026-01-28T12:00')
    const v = w.volunteer()
    signUp(w.as(v), w.activity({ startAt: '2026-02-04T12:00', endAt: '2026-02-04T13:00' }))
    expect(remindUpcoming(w.as(v))).toBe(1)
  })

  it('counts a week in calendar days across a daylight-saving change', () => {
    const tz = process.env.TZ
    process.env.TZ = 'America/New_York' // clocks go back an hour on 2026-11-01
    try {
      const w = makeWorld('2026-10-29T12:00')
      const v = w.volunteer()
      signUp(w.as(v), w.activity({ startAt: '2026-11-05T12:00', endAt: '2026-11-05T13:00' }))
      expect(remindUpcoming(w.as(v))).toBe(1) // 168 hours would end at 11:00 and miss it
    } finally {
      if (tz === undefined) delete process.env.TZ
      else process.env.TZ = tz
    }
  })

  it('is for volunteers only', () => {
    const w = makeWorld()
    expect(() => remindUpcoming(w.as(w.admin))).toThrow(/Only volunteers/)
  })
})
