/**
 * Shifts the volunteer has just cancelled. A cancel waits for Undo before it is sent, but every screen has to say it's
 * cancelled at once, so it's kept here, outside the button and the page it was pressed on.
 */
import { useSyncExternalStore } from 'react'
import type { Activity } from '@shared/types'

export interface Leaving {
  /** `sent` once the backend has it; the entry then only covers data loaded before that. */
  stage: 'waiting' | 'sending' | 'sent'
  undo: () => void
  /** Sends it now. False if it couldn't be saved. */
  send: () => Promise<boolean>
  startAt: string
  endAt: string
}

let now: ReadonlyMap<number, Leaving> = new Map()
const listeners = new Set<() => void>()

/** Adds or changes one shift's cancel; undefined takes it away (undone, failed, or signed up again). */
export function setLeaving(id: number, entry: Leaving | undefined): void {
  if (!entry && !now.has(id)) return
  const next = new Map(now)
  if (entry) next.set(id, entry)
  else next.delete(id)
  now = next
  listeners.forEach((tell) => tell())
}
/** Before signing up: sends the waiting cancels that overlap, since the backend still counts those shifts. */
export async function leaveClashing(a: Pick<Activity, 'startAt' | 'endAt'>): Promise<boolean> {
  const clashing = [...now.values()].filter((l) => l.stage !== 'sent' && l.startAt < a.endAt && a.startAt < l.endAt)
  return (await Promise.all(clashing.map((l) => l.send()))).every(Boolean)
}

/** Someone else is signing in. */
export function clearLeaving(): void {
  now = new Map()
  listeners.forEach((tell) => tell())
}

export const useLeaving = (): ReadonlyMap<number, Leaving> =>
  useSyncExternalStore((tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, () => now)

/** The shift as it will be once the cancel is through: a free spot goes to the waitlist first. `mySignup` says 'cancelled'. */
export function asLeft(a: Activity): Activity {
  if (a.mySignup !== 'confirmed' && a.mySignup !== 'waitlisted') return a
  const moved = a.mySignup === 'waitlisted' || a.waitlisted > 0 // the line gets shorter, by you or by the next person moving up
  return {
    ...a,
    mySignup: 'cancelled',
    myWaitlistPosition: null,
    confirmed: a.confirmed - (moved ? 0 : 1),
    waitlisted: a.waitlisted - (moved ? 1 : 0)
  }
}

/** An answer about shifts (one, a list, or the volunteer's home) with the cancelled ones marked. */
export function markLeft<T>(data: T, left: ReadonlyMap<number, Leaving>): T {
  if (left.size === 0 || !data) return data
  const one = (a: Activity): Activity => (left.has(a.id) ? asLeft(a) : a)
  if (Array.isArray(data)) return data.map(one) as T
  if (typeof data === 'object' && 'upcoming' in data) return { ...data, upcoming: (data.upcoming as Activity[]).map(one) }
  return one(data as unknown as Activity) as T
}
