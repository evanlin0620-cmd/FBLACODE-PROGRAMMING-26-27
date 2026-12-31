import { describe, expect, it } from 'vitest'
import type { Activity } from '@shared/types'
import { asLeft, clearLeaving, leaveClashing, markLeft, setLeaving, type Leaving } from '../../src/renderer/src/lib/leaving'

const shift = (over: Partial<Activity>): Activity => ({
  id: 1, title: 'A', type: 'Tutoring', description: '', location: '', startAt: '2027-01-01T09:00', endAt: '2027-01-01T10:00',
  capacity: 3, status: 'open', skills: [], confirmed: 3, waitlisted: 0, mySignup: 'confirmed', myWaitlistPosition: null, myPlan: '',
  ...over
})

const waiting = (over: Partial<Leaving> = {}): Leaving => ({
  stage: 'waiting', undo: () => {}, send: async () => true, startAt: '2027-01-01T09:00', endAt: '2027-01-01T10:00', ...over
})

describe('a cancel waiting for Undo', () => {
  it('frees the spot, or hands it to the first person waiting', () => {
    expect(asLeft(shift({}))).toMatchObject({ mySignup: 'cancelled', confirmed: 2, waitlisted: 0 })
    expect(asLeft(shift({ waitlisted: 2 }))).toMatchObject({ mySignup: 'cancelled', confirmed: 3, waitlisted: 1 })
  })
  it('only shortens the line when you were waiting yourself', () => {
    expect(asLeft(shift({ mySignup: 'waitlisted', myWaitlistPosition: 2, waitlisted: 2 })))
      .toMatchObject({ mySignup: 'cancelled', myWaitlistPosition: null, confirmed: 3, waitlisted: 1 })
  })
  it('leaves an answer alone that already has the cancel in it', () => {
    const a = shift({ mySignup: null, confirmed: 2 })
    expect(asLeft(a)).toBe(a)
  })
  it('marks only those shifts, in a list, on the home page and on their own', () => {
    const left = new Map<number, Leaving>([[1, waiting()]])
    const list = [shift({}), shift({ id: 2 })]
    const states = (l: Activity[]): unknown[] => l.map((a) => a.mySignup)
    expect(states(markLeft(list, left))).toEqual(['cancelled', 'confirmed'])
    expect(states(markLeft({ upcoming: list, hourGoal: 5 }, left).upcoming)).toEqual(['cancelled', 'confirmed'])
    expect(markLeft(list[0]!, left).mySignup).toBe('cancelled')
    expect(markLeft(list, new Map())).toBe(list)
  })
  it('is sent before signing up for a shift at the same time, and only then', async () => {
    const sent: number[] = []
    setLeaving(1, waiting({ send: async () => sent.push(1) > 0 }))
    setLeaving(2, waiting({ startAt: '2027-01-02T09:00', endAt: '2027-01-02T10:00', send: async () => sent.push(2) < 0 }))
    expect(await leaveClashing({ startAt: '2027-01-01T10:00', endAt: '2027-01-01T11:00' })).toBe(true) // back to back is fine
    expect(sent).toEqual([])
    expect(await leaveClashing({ startAt: '2027-01-01T09:30', endAt: '2027-01-01T11:00' })).toBe(true)
    expect(sent).toEqual([1])
    expect(await leaveClashing({ startAt: '2027-01-02T09:30', endAt: '2027-01-02T11:00' })).toBe(false) // couldn't be saved
    clearLeaving()
  })
})
