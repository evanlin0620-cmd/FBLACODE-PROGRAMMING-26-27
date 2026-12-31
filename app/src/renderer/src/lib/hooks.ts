/**
 * Small React hooks for loading data and submitting forms through the API.
 * They keep loading, error, and field-error state in one place so every
 * screen handles them the same way.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type KeyboardEvent, type MouseEvent, type RefObject, type SetStateAction } from 'react'
import { flushSync } from 'react-dom'
import { useLocation } from 'react-router'
import { toast } from 'sonner'
import type { ZodType } from 'zod'
import type { ApiMap, ApiName } from '@shared/api'
import { fieldErrors as zodFieldErrors } from '@shared/schemas'
import { api, ApiError } from './api'
import { markLeft, useLeaving } from './leaving'
import { withViewTransition } from './utils'

// A delayed cancellation can finish after its original page has unmounted.
const signupQueries = new Set<ApiName>([
  'dashboard.volunteer',
  'signups.mine',
  'activities.list',
  'activities.get'
])
export const refreshSignups = (): void => void window.dispatchEvent(new Event('servehub:signups'))

/** Cancellations not saved yet. Each sends itself, without refreshing the page when `quiet`, and says whether it was saved. */
export const pendingCancels = new Set<(quiet: boolean) => Promise<boolean>>()
/** Signing out or closing the app sends queued cancellations, and waits for any already in flight. False if one failed. */
export async function flushCancels(): Promise<boolean> {
  const saved = await Promise.all(Array.from(pendingCancels, (send) => send(true)))
  return saved.every(Boolean)
}
window.addEventListener('pagehide', () => void flushCancels())

type Args<K extends ApiName> = ApiMap[K]['in'] extends void ? [] : [ApiMap[K]['in']]

export interface Query<T> {
  data: T | undefined
  error: ApiError | null
  loading: boolean
  /** Loads again. Resolves once the new data is on screen, so a view transition can wrap it. */
  reload: () => Promise<void>
}

/** Loads data when the screen opens, and again whenever `input` changes. */
export function useQuery<K extends ApiName>(name: K, ...args: Args<K>): Query<ApiMap[K]['out']> {
  const [data, setData] = useState<ApiMap[K]['out']>()
  const [error, setError] = useState<ApiError | null>(null)
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  const waiting = useRef<(() => void)[]>([])
  const key = JSON.stringify(args[0] ?? null)

  useEffect(() => {
    let alive = true // ignore answers that arrive after the input changed
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the request starts here, so loading does too
    setLoading(true)
    api(name, ...((JSON.parse(key) === null ? [] : [JSON.parse(key)]) as Args<K>))
      // flushSync commits to the DOM right away, so the reload promise below resolves after the screen updated.
      .then(
        (d) => {
          if (!alive) return
          flushSync(() => {
            setData(d)
            setError(null)
            setLoading(false)
          })
        },
        (e: ApiError) => {
          if (alive)
            flushSync(() => {
              setError(e)
              setLoading(false)
            })
        }
      )
      .finally(() => alive && waiting.current.splice(0).forEach((done) => done()))
    return () => {
      alive = false
    }
  }, [name, key, tick])

  const reload = useCallback(
    () =>
      new Promise<void>((done) => {
        waiting.current.push(done)
        setTick((t) => t + 1)
      }),
    []
  )
  useEffect(() => {
    if (!signupQueries.has(name)) return
    const refresh = (): void => void withViewTransition(reload)
    window.addEventListener('servehub:signups', refresh)
    return () => window.removeEventListener('servehub:signups', refresh)
  }, [name, reload])
  // A cancel still waiting for Undo already counts, on every screen.
  const left = useLeaving()
  const shown = useMemo(() => (signupQueries.has(name) ? markLeft(data, left) : data), [name, data, left])
  return { data: shown, error, loading, reload }
}

const kept = new Map<string, unknown>()
/**
 * useState that is still there when Back returns to the page: its search, filters, how far a list was opened. A fresh
 * visit is a new history entry, so it starts from `initial`. Gone when the app closes.
 */
export function useKept<T>(name: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const { key } = useLocation()
  const at = `${key}:${name}`
  // A hand-written hash has the key "default", shared by every such entry.
  const [value, set] = useState<T>(() => (key !== 'default' && kept.has(at) ? (kept.get(at) as T) : initial))
  useEffect(() => void kept.set(at, value), [at, value])
  return [value, set]
}

export interface Paged<T> {
  shown: readonly T[]
  total: number
  step: number
  showMore: () => void
  showAll: () => void
}

/**
 * Long lists draw a page at a time: a big organization has thousands of rows, and drawing them all makes a screen
 * take seconds to open and lag while typing. `view` names what's being looked at (the search, filters, tab): a new
 * view starts again at one page, while a reload of the same view (after approving, signing up, reading) keeps
 * what's open, so the row someone just acted on never vanishes.
 */
export function useShowMore<T>(
  items: readonly T[] | undefined,
  view: unknown = '',
  step = 100
): Paged<T> {
  const key = JSON.stringify(view)
  const [state, setState] = useKept(`more:${step}`, { key, count: step })
  const count = state.key === key ? state.count : step // stored against its view, so no reset effect is needed
  const list = items ?? []
  return {
    shown: count >= list.length ? list : list.slice(0, count),
    total: list.length,
    step,
    showMore: () => setState({ key, count: count + step }),
    showAll: () => setState({ key, count: Infinity })
  }
}

/** Names the window after the page, for the taskbar and screen readers. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Turnout`
  }, [title])
}

/**
 * Keeps a keyboard user where they were when the control they pressed goes away: Sign up becomes Cancel, an approved
 * card leaves the stack, a cancelled row disappears. Left alone, focus drops to the page body and Tab starts over.
 * Goes to `to()`, or the first button left in `box`; waits while `busy`, since a disabled button can't take focus.
 */
export function useKeepFocus(box: RefObject<HTMLElement | null>, busy: boolean, to?: () => HTMLElement | null | undefined): void {
  const inside = useRef(false)
  useEffect(() => {
    const note = (e: Event): void => {
      inside.current = box.current?.contains(e.target as Node) ?? false
    }
    document.addEventListener('focusin', note)
    document.addEventListener('pointerdown', note) // a click on empty page lets go of the focus on purpose
    return () => {
      document.removeEventListener('focusin', note)
      document.removeEventListener('pointerdown', note)
    }
  }, [box])
  // After every render: the control can go at any of them.
  useLayoutEffect(() => {
    if (busy || !inside.current || document.activeElement !== document.body) return
    ;(to?.() ?? box.current?.querySelector<HTMLElement>('button:not(:disabled)'))?.focus({ preventScroll: true })
  })
}

/** Tells the sidebar to reload its badge counts (after approving hours in place, say). */
export const refreshNavCounts = (): void => void window.dispatchEvent(new Event('servehub:counts'))

/** True when this page was opened straight from signing in (the login screen sets it). */
export function useWelcome(): boolean {
  const welcome = (useLocation().state as { welcome?: boolean } | null)?.welcome === true
  useEffect(() => {
    // Wipe the flag from this history entry so pressing Back later doesn't replay the entrance.
    // shortcut: writes React Router's internal `usr` slot directly; switch to navigate(replace) if the router changes it.
    if (welcome) window.history.replaceState({ ...window.history.state, usr: null }, '')
  }, [welcome])
  return welcome
}

export interface LiveCheck {
  /** onBlur handler for a field: from then on it's checked on every keystroke. */
  touch: (field: string) => () => void
  /** On submit: check every field. */
  touchAll: () => void
  /** The message to show under a field, if any. */
  error: (field: string) => string | undefined
  /** After a successful send that empties the form: start fresh, so blank fields aren't flagged. */
  reset: () => void
}

/**
 * Inline validation with the same zod rules the backend runs (shared/schemas.ts). A field is judged once it's been
 * left or the form was submitted, then on every keystroke, so nobody is told off mid-word for an email they haven't
 * finished typing, and an error clears the moment it's fixed. `extra` adds rules zod can't see from one field
 * ("passwords match", "no more than the shift's length"). A backend error for a field wins until that field changes.
 */
const filled = (v: unknown): boolean =>
  typeof v === 'string' ? v.trim() !== '' : typeof v === 'number' ? Number.isFinite(v) : v != null

export function useLiveCheck(
  schema: ZodType,
  values: Record<string, unknown>,
  server: Record<string, string>,
  extra: Record<string, string | undefined> = {}
): LiveCheck {
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const parsed = schema.safeParse(values)
  const local = parsed.success ? {} : zodFieldErrors(parsed.error)
  return {
    // Leaving a field blank isn't judged until submit: flagging it on blur would push the page down under the
    // pointer (tabbing past, or clicking a link below an autofocused field) and scold people who haven't started.
    touch: (field) => () =>
      filled(values[field]) && setTouched((t) => (t.has(field) ? t : new Set(t).add(field))),
    touchAll: () => setTouched(new Set(Object.keys(values))),
    error: (field) =>
      server[field] ?? (touched.has(field) ? (extra[field] ?? local[field]) : undefined),
    reset: () => setTouched(new Set())
  }
}

export interface Mutation<I, O> {
  run: (input: I) => Promise<O | undefined>
  pending: boolean
  fieldErrors: Record<string, string>
  clearField: (name: string) => void
}

/** One id for every failed action's toast: a repeat replaces it, and App clears it when the page changes. */
export const ACTION_ERROR = 'action-error'
/** A cancelled shift's message, which holds its Undo, starts its id with this: it outlives a page change. */
export const LEAVE_TOAST = 'leave-'

/**
 * Sends a change to the backend. Field errors come back for the form to show
 * under each input; other errors show as a toast. Returns undefined on failure.
 */

export function useMutation<K extends ApiName>(
  name: K,
  opts: { success?: string } = {}
): Mutation<ApiMap[K]['in'], ApiMap[K]['out']> {
  const [pending, setPending] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const busy = useRef(false)

  const run = useCallback(
    async (input: ApiMap[K]['in']) => {
      if (busy.current) return undefined // ignore double clicks
      busy.current = true
      setPending(true)
      try {
        const out = await api(name, ...([input] as unknown as Args<K>))
        setFieldErrors({})
        if (opts.success) toast.success(opts.success)
        return out
      } catch (e) {
        const err = e as ApiError
        const fields = err.fields ?? {}
        setFieldErrors(fields)
        // Field errors already show under each input, so only other problems get a toast.
        if (Object.keys(fields).length === 0) toast.error(err.message, { id: ACTION_ERROR })
        // The submit button is disabled while pending, which drops keyboard focus to the page.
        // Once the errors have rendered, put it on the first field that needs fixing.
        else
          requestAnimationFrame(() =>
            document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
          )
        return undefined
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [name, opts.success]
  )

  const clearField = useCallback((field: string) => {
    setFieldErrors((f) => {
      if (!(field in f)) return f
      const next = { ...f }
      delete next[field]
      return next
    })
  }, [])

  return { run, pending, fieldErrors, clearField }
}

/** How long a button that took another's place ignores the mouse, so the second half of a double click can't undo the first. */
const SETTLE_MS = 700

/** For a box whose button is swapped for its opposite in place: `kind` names the button that's there now. */
export function useSettled(kind: string): {
  onPointerDownCapture: () => void
  onClickCapture: (e: MouseEvent) => void
  onKeyDownCapture: (e: KeyboardEvent) => void
} {
  const since = useRef(-SETTLE_MS)
  const early = useRef(false)
  const was = useRef(kind)
  useLayoutEffect(() => {
    if (was.current === kind) return
    was.current = kind
    since.current = performance.now()
  }, [kind])
  return {
    // Judged when it's pressed, not when it's let go.
    onPointerDownCapture: () => {
      early.current = performance.now() - since.current < SETTLE_MS
    },
    onClickCapture: (e) => {
      if (e.detail > 0 && early.current) e.stopPropagation()
    },
    // Holding Enter down clicks again and again.
    onKeyDownCapture: (e) => {
      if (e.repeat && e.key === 'Enter') e.preventDefault()
    }
  }
}
