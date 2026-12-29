/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant G: every shared piece. LANGUAGE.md says when to use which. */
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtRange, fmtTime, today } from '@/lib/format'
import { spotsLabel } from '../spots'
import { usePageTitle } from '@/lib/hooks'
import { motionMs } from '@/lib/motion'
import { Spring } from '@/lib/spring'
import { cn } from '@/lib/utils'
import { toStamp } from '@shared/time'
import { timeWarning, topReason } from '@shared/recommendations'
import type { Activity, ActivityType, Recommendation } from '@shared/types'
import { PullTab, SignUp, usePull, type Pull } from './pull'

// ---------- Dates ----------

/** "2027-01-02" or a stamp -> a local Date at midnight. */
export const dayOf = (s: string): Date => new Date(`${s.slice(0, 10)}T00:00`)
export const keyOf = (d: Date): string => toStamp(d).slice(0, 10)
export const addDays = (key: string, n: number): string => {
  const d = dayOf(key)
  d.setDate(d.getDate() + n)
  return keyOf(d)
}
/** The Sunday on or before a day. */
export const weekOf = (s: string): string => addDays(s, -dayOf(s).getDay())
const say = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-US', o)
  return (s: string): string => f.format(dayOf(s))
}
export const weekday = say({ weekday: 'short' })
export const weekdayLong = say({ weekday: 'long' })
export const month = say({ month: 'short' })
export const monthDay = say({ month: 'short', day: 'numeric' })
export const longDay = say({ weekday: 'long', month: 'long', day: 'numeric' })

/** "today", "tomorrow", "Saturday" within a week, then "Friday, Jan 8". For headlines. */
export function dayWord(s: string): string {
  const days = Math.round((dayOf(s).getTime() - dayOf(today()).getTime()) / 86_400_000)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return days > 1 && days < 7 ? weekdayLong(s) : `${weekdayLong(s)}, ${monthDay(s)}`
}
/** "This week", "Next week", then "Jan 10 to 16". */
export function weekName(sunday: string): string {
  if (sunday === weekOf(today())) return 'This week'
  if (sunday === addDays(weekOf(today()), 7)) return 'Next week'
  return weekRange(sunday)
}
export function weekRange(sunday: string): string {
  const end = addDays(sunday, 6)
  return `${monthDay(sunday)} to ${month(sunday) === month(end) ? dayOf(end).getDate() : monthDay(end)}`
}
/** Items grouped under a key, in the order they came. */
export function groupBy<T>(items: readonly T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>()
  for (const t of items) m.set(key(t), [...(m.get(key(t)) ?? []), t])
  return [...m]
}

// ---------- Page ----------

/** The page's opening line: one large sentence or name, with the page's actions on its baseline. */
export function Masthead({
  title,
  children,
  sub,
  actions
}: {
  /** The window title, and the heading unless `children` says it differently. */
  title: string
  children?: ReactNode
  sub?: ReactNode
  actions?: ReactNode
}): React.JSX.Element {
  usePageTitle(title)
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-5 gap-y-5 pt-9 pb-6 [@media(max-height:720px)]:pt-6 [@media(max-height:720px)]:pb-5" data-print-hide>
      <div className="min-w-0 flex-1 basis-64">
        <h1 tabIndex={-1} className="c-h1 max-w-[26ch] [overflow-wrap:anywhere] outline-none">
          {children ?? title}
        </h1>
        {sub && <p className="mt-2 max-w-[62ch] text-base text-text-2">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1">{actions}</div>}
    </header>
  )
}

/** Page width and the clear space at the bottom. Every page is one of these. Clipped sideways: a thrown card leaves by the edge. */
export function Page({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('mx-auto w-full max-w-[1180px] overflow-x-clip px-9 pb-24 max-[1099px]:px-7', className)}>{children}</div>
}

/** A titled part of a page: a heading, and an optional quiet link or legend at the right. Space separates parts, not lines. */
export function Section({
  title,
  aside,
  children,
  className
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <section className={cn('mt-12', className)}>
      <div className="mb-4 flex break-after-avoid flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="c-h2">{title}</h2>
        {aside && <div className="text-sm text-text-2">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/** White paper: forms, lists, tables, anything that isn't a shift. */
export function Sheet({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('c-sheet bg-card text-card-foreground', className)}>{children}</div>
}

export function TextLink({ to, children }: { to: string; children: ReactNode }): React.JSX.Element {
  return (
    <Link to={to} className="font-medium text-foreground underline decoration-1 underline-offset-4 hover:decoration-2">
      {children}
    </Link>
  )
}

/** Two to four views of one page. The pressed one is the piece of paper on top. */
export function Switch<T extends string>({
  label,
  value,
  onChange,
  options
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: readonly { key: T; label: string }[]
}): React.JSX.Element {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-xl bg-secondary p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={o.key === value}
          onClick={() => onChange(o.key)}
          className={cn(
            'h-8 rounded-[0.55rem] px-4 text-sm font-semibold text-text-2 hover:text-foreground',
            o.key === value && 'bg-card text-foreground shadow-[var(--lift-1)] dark:bg-[#434b5e]'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------- Posters ----------

/** A date set as one lockup: a huge day number with the weekday and month stacked beside it. */
export function DateMark({
  stamp,
  size = '5rem',
  className
}: {
  stamp: string
  /** Height of the number. The small words stay readable at any size. */
  size?: string
  className?: string
}): React.JSX.Element {
  return (
    <p className={cn('flex items-end gap-2', className)}>
      <span className="sr-only">{longDay(stamp)}</span>
      <span className="c-num" style={{ fontSize: size }} aria-hidden>
        {dayOf(stamp).getDate()}
      </span>
      <span className="-mb-0.5 text-sm leading-[1.15] font-semibold" aria-hidden>
        {weekday(stamp)}
        <br />
        {month(stamp)}
      </span>
    </p>
  )
}

/**
 * A shift's spots as strips under a flyer. Hanging is free, a short stub is taken, an ink stub is yours. Always beside
 * words that say the same (spotsText), so it's hidden from screen readers. `pull` adds the one a volunteer can pull off.
 */
export function TearTabs({
  confirmed,
  capacity,
  mine = false,
  height = 26,
  pull
}: {
  confirmed: number
  capacity: number
  mine?: boolean
  height?: number
  pull?: Pull
}): React.JSX.Element {
  // The wide place at the right is the volunteer's own: the tab to pull, then their stub. It counts as one spot.
  const own = pull !== undefined && (mine || confirmed < capacity) && !closedLabel(pull.a)
  const had = useRef(mine)
  useLayoutEffect(() => {
    had.current = mine
  }, [mine])
  const spots = own ? capacity - 1 : capacity
  const taken = own && mine ? confirmed - 1 : confirmed
  // shortcut: at most 20 tabs (12 beside the wide one), scaled past that; the words beside it carry the exact count.
  const n = Math.min(spots, own ? 12 : 20)
  const torn = taken >= spots ? n : taken <= 0 ? 0 : Math.min(n - 1, Math.max(1, Math.floor((taken / spots) * n)))
  return (
    <div className="c-tabs" style={{ height }} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="c-tab" data-torn={i < torn || undefined} data-mine={(mine && !own && i === torn - 1) || undefined} />
      ))}
      {n === 0 && <span className="flex-1" />}
      {own &&
        (mine ? (
          <span className="c-pull">
            <span className="c-tab block" data-torn data-mine />
          </span>
        ) : (
          <PullTab pull={pull} height={height} emerge={had.current} />
        ))}
    </div>
  )
}

export type PosterShift = Pick<Activity, 'id' | 'title' | 'type' | 'startAt' | 'confirmed' | 'capacity'> &
  Partial<Pick<Activity, 'endAt' | 'location' | 'waitlisted' | 'mySignup' | 'myWaitlistPosition'>>

/** Where a volunteer stands on a shift, in words; undefined when they haven't signed up. */
export function standing(a: PosterShift): string | undefined {
  if (a.mySignup === 'confirmed') return 'You’re in'
  if (a.mySignup === 'waitlisted') return `You’re #${a.myWaitlistPosition ?? '?'} on the waitlist`
  return undefined
}

/** "4 of 6 spots left". For someone who's in, a full shift is just "Full": the waitlist isn't their concern. */
export const spotsText = (a: PosterShift): string =>
  a.mySignup === 'confirmed' && a.confirmed >= a.capacity ? `${a.confirmed} of ${a.capacity} filled` : spotsLabel({ waitlisted: 0, ...a })

/**
 * Opens a flyer into its page: the same piece of paper grows from where it hung to where it goes. Transform only (the
 * browser's own version animates width and height). The page's flyer carries `data-flyer-page`.
 */
export function useOpenFlyer(): (flyer: HTMLElement, to: string, state?: object) => void {
  const navigate = useNavigate()
  return (flyer, to, state) => {
    const go = async (): Promise<void> => void (await navigate(to, { state: { preview: true, ...state }, flushSync: true }))
    if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) return void go()
    const name = (el: HTMLElement, v: string): string => (el.style.viewTransitionName = v)
    const from = flyer.getBoundingClientRect()
    name(flyer, 'flyer')
    let page: HTMLElement | null = null
    const t = document.startViewTransition(async () => {
      name(flyer, '')
      await go()
      // The page draws once its data is here: milliseconds. Never hold the old picture for longer than a blink.
      for (let i = 0; i < 40 && !(page = document.querySelector('[data-flyer-page]')); i++) await new Promise((r) => setTimeout(r, 5))
      if (page) name(page, 'flyer')
    })
    t.ready
      .then(() => {
        if (!page) return
        const to = page.getBoundingClientRect()
        document.documentElement.animate(
          {
            transform: [
              `translate(${from.left}px, ${from.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
              `translate(${to.left}px, ${to.top}px)`
            ]
          },
          { duration: motionMs('transition-duration-travel'), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', pseudoElement: '::view-transition-group(flyer)' }
        )
      })
      .catch(() => name(flyer, ''))
    void t.finished.finally(() => page && name(page, ''))
  }
}

/** One shift as a flyer. The whole flyer opens `to`; `action` sits above that link at the bottom right. */
export function Poster({
  a,
  to,
  children,
  action,
  onJoin,
  flag,
  wide = false,
  level: H = 'h3',
  className
}: {
  a: PosterShift
  /** Leave out on a screen where posters aren't links (sign-in). */
  to?: string
  /** Extra lines under the place: match reasons, missing skills. */
  children?: ReactNode
  action?: ReactNode
  /** For a volunteer who can sign up here: adds the tab to pull and the button beside it. Reloads the data. Needs a whole Activity. */
  onJoin?: () => Promise<unknown>
  /** A word above the extra lines: "Suggested". */
  flag?: string
  /** Lays out the date, details and action side by side when space allows. */
  wide?: boolean
  level?: 'h2' | 'h3'
  className?: string
}): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const mine = standing(a)
  const pull = usePull(a as Activity, onJoin ?? (async () => undefined))
  const openFlyer = useOpenFlyer()
  const does = onJoin ? <SignUp pull={pull} size="sm" /> : action
  return (
    <article data-poster={a.type} className={cn('c-poster @container flex min-w-0 flex-col', className)}>
      <div className={cn('c-face c-paper flex flex-1 flex-col p-5', wide && '@min-[34rem]:grid @min-[34rem]:grid-cols-[8.5rem_minmax(0,1fr)_auto] @min-[34rem]:gap-5')}>
        <div className={cn('flex items-start justify-between gap-2', wide && '@min-[34rem]:flex-col')}>
          <DateMark stamp={a.startAt} size="clamp(3rem, 22cqw, 4.25rem)" className="pt-1" />
          <span className="sr-only">{a.type}</span>
          <Icon className="size-9 shrink-0 opacity-80 @max-[11.5rem]:hidden" strokeWidth={1.4} aria-hidden />
        </div>
        <div className={cn('mt-5 flex-1', wide && '@min-[34rem]:mt-0')}>
          <div className="min-w-0">
            <H className="c-title [overflow-wrap:anywhere]">
              {to ? (
                <Link
                  to={to}
                  onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                    e.preventDefault()
                    openFlyer(e.currentTarget.closest('article')!, to, 'description' in a ? { preview: a } : undefined)
                  }}
                  className="after:absolute after:inset-0 after:rounded-[var(--c-corner)] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid"
                >
                  {a.title}
                </Link>
              ) : (
                a.title
              )}
            </H>
            <p className="mt-2 text-sm tabular-nums">{a.endAt ? fmtRange(a.startAt, a.endAt) : fmtTime(a.startAt)}</p>
            {a.location && <p title={a.location} className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{a.location}</p>}
          </div>
          {(flag || children) && (
            <div className="mt-3 min-w-0 text-sm">
              {flag && <p className="font-semibold">{flag}</p>}
              {children}
            </div>
          )}
        </div>
        <div className={cn('mt-5 flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2', wide && '@min-[34rem]:mt-0 @min-[34rem]:max-w-40 @min-[34rem]:flex-col @min-[34rem]:items-end @min-[34rem]:text-right')}>
          <p className="text-sm font-semibold tabular-nums">
            {/* Someone who's in cares about that; the spots stay in the tabs, and one line keeps the flyer its size. */}
            {mine ?? spotsText(a)}
            {mine && <span className="sr-only">, {spotsText(a)}</span>}
          </p>
          {does && <div className="relative z-[1]">{does}</div>}
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} pull={onJoin && pull} height={onJoin ? 32 : 22} />
    </article>
  )
}

/**
 * A wall of flyers that settles when it changes: each one slides from where it was to where it belongs, on its own
 * spring, so filtering again mid-way just sends it somewhere else. Mark each child `data-wall={id}`.
 */
export function Wall({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null)
  const places = useRef(new Map<string, { left: number; top: number; x: Spring; y: Spring }>())
  useLayoutEffect(() => {
    const root = box.current!.getBoundingClientRect()
    const next: typeof places.current = new Map()
    for (const el of box.current!.querySelectorAll<HTMLElement>('[data-wall]')) {
      const id = el.dataset.wall!
      const old = places.current.get(id)
      const draw = (): void => {
        const p = places.current.get(id)
        if (p) el.style.transform = p.x.x || p.y.x ? `translate3d(${p.x.x}px, ${p.y.x}px, 0)` : ''
      }
      el.style.transform = ''
      const r = el.getBoundingClientRect()
      const left = r.left - root.left
      const top = r.top - root.top
      const x = new Spring(old ? old.left + old.x.x - left : 0, draw, 0.85, 0.36)
      const y = new Spring(old ? old.top + old.y.x - top : 0, draw, 0.85, 0.36)
      old?.x.stop()
      old?.y.stop()
      next.set(id, { left, top, x, y })
      // Coming from far off the screen it would only streak past.
      if (old && (x.x || y.x) && Math.abs(y.x) < innerHeight) {
        x.to(0, { velocity: old.x.v })
        y.to(0, { velocity: old.y.v })
      } else {
        x.x = y.x = 0
      }
    }
    places.current = next
    for (const [id, p] of next) if (p.x.x || p.y.x) box.current!.querySelector<HTMLElement>(`[data-wall="${id}"]`)!.style.transform = `translate3d(${p.x.x}px, ${p.y.x}px, 0)`
  })
  return <div ref={box} className={className}>{children}</div>
}

/** Why a shift is suggested, then anything to check before saying yes. */
export function Reasons({ r }: { r: Recommendation }): React.JSX.Element {
  const late = timeWarning(r)
  return (
    <>
      <p>{topReason(r)}</p>
      {late && <p className="mt-1">Check the time: {late.charAt(0).toLowerCase() + late.slice(1)}</p>}
    </>
  )
}

/** A shift in a calendar cell. `look`: solid (yours, or any for a coordinator), outline (suggested), past (faded). */
export function MiniPoster({
  a,
  look = 'solid',
  note,
  to
}: {
  a: PosterShift
  look?: 'solid' | 'outline' | 'past'
  /** The last line; the spots by default. */
  note?: string
  to: string
}): React.JSX.Element {
  return (
    <Link to={to} data-poster={a.type} title={a.title} className="group c-poster block w-full">
      <span
        className={cn(
          'c-face block px-2 pt-1.5 pb-2 text-left',
          look === 'solid' && 'c-paper',
          look === 'outline' && 'border-2 border-dashed border-[var(--m)] bg-transparent shadow-none!',
          look === 'past' && 'bg-muted text-text-2 shadow-none!'
        )}
      >
        <span className="flex items-center gap-1.5 text-2xs tabular-nums">
          {look === 'past' && <span className="size-2.5 rounded-full bg-[var(--m)]" />}
          {fmtTime(a.startAt)}
        </span>
        <span className="line-clamp-3 text-sm leading-tight font-semibold [overflow-wrap:anywhere] group-hover:underline">
          {a.title}
        </span>
        <span className="mt-1 block text-2xs">{note ?? spotsText(a)}</span>
      </span>
      {look === 'solid' && (
        <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={8} />
      )}
    </Link>
  )
}

// ---------- Time ----------

/** The calendar: seven columns, a thin rule above each week, a number for each day. Starts on any day. */
export function Board({
  start,
  weeks,
  children
}: {
  start: string
  weeks: number
  /** What hangs on a day, or null. */
  children: (day: string) => ReactNode
}): React.JSX.Element {
  const now = today()
  return (
    <div className="space-y-4">
      {Array.from({ length: weeks }, (_, w) => (
        <ol key={w} className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-x-2 border-t">
          {Array.from({ length: 7 }, (_, i) => {
            const k = addDays(start, w * 7 + i)
            const first = dayOf(k).getDate() === 1 || (w === 0 && i === 0)
            return (
              <li key={k} className="min-w-0 pt-2 pb-2">
                <p className={cn('mb-2 flex items-baseline gap-1.5', k < now && 'text-muted-foreground')}>
                  <span className="sr-only">{longDay(k)}</span>
                  <span
                    className={cn('text-lg leading-none font-semibold tabular-nums', k === now && 'c-ink rounded-md px-1.5 py-1')}
                    aria-hidden
                  >
                    {dayOf(k).getDate()}
                  </span>
                  <span className="truncate text-xs" aria-hidden>
                    {k === now ? 'Today' : weekday(k)}
                    {first && k !== now && <b className="font-semibold"> {month(k)}</b>}
                  </span>
                </p>
                <div className="space-y-2">{children(k)}</div>
              </li>
            )
          })}
        </ol>
      ))}
    </div>
  )
}

/** Four weeks as one line: a narrow column per day, a colour block per shift. Press a day to see only that day. */
export function Ruler({
  shifts,
  picked,
  onPick,
  days = 28
}: {
  shifts: readonly { startAt: string; type: ActivityType }[]
  picked: string | null
  onPick: (day: string | null) => void
  days?: number
}): React.JSX.Element {
  const now = today()
  const on = new Map(groupBy(shifts, (s) => s.startAt.slice(0, 10)))
  return (
    <div
      role="group"
      aria-label="Pick a day"
      className="c-sheet grid bg-card px-2 py-1"
      style={{ gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: days }, (_, i) => {
        const k = addDays(now, i)
        const d = dayOf(k)
        const has = on.get(k) ?? []
        const sel = picked === k
        return (
          <button
            key={k}
            type="button"
            disabled={has.length === 0 && !sel}
            aria-pressed={sel}
            aria-label={`${longDay(k)}, ${has.length} ${has.length === 1 ? 'shift' : 'shifts'}`}
            onClick={() => onPick(sel ? null : k)}
            className={cn(
              'flex min-h-[5.25rem] min-w-0 flex-col items-center pb-1 text-muted-foreground',
              'my-1 rounded-lg',
              d.getDay() === 0 && i > 0 && 'relative before:absolute before:inset-y-1 before:left-0 before:w-px before:bg-border',
              has.length > 0 && 'text-foreground hover:bg-accent',
              sel && 'c-ink hover:bg-[var(--c-slab)]'
            )}
          >
            <span className="h-5 pt-1 text-2xs leading-4 font-semibold whitespace-nowrap">
              {i === 0 || d.getDate() === 1 ? month(k) : ''}
            </span>
            <span className="text-2xs">{weekday(k).slice(0, 2)}</span>
            <span className={cn('text-base tabular-nums', has.length > 0 && 'font-bold')}>{d.getDate()}</span>
            <span className="mt-1 flex w-full max-w-12 flex-1 flex-col gap-[2px] px-[3px]">
              {has.slice(0, 3).map((s, j) => (
                <span key={j} data-poster={s.type} className="block h-2 rounded-full bg-[var(--m)]" />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
