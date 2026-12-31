/* eslint-disable react-refresh/only-export-components */
/** The pieces every screen is built from. DESIGN.md says when to use which. */
import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check } from 'lucide-react'
import { SignupButton } from '@/components/activity'
import { PullTab, usePull, type Pull } from '@/components/pull-tab'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtHours, fmtRange, fmtTime, today, spotsLabel } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'
import { motionMs } from '@/lib/motion'
import { unsaved } from '@/lib/unsaved'
import { cn, withViewTransition } from '@/lib/utils'
import { isFar, toStamp } from '@shared/time'
import { timeWarning, topReason } from '@shared/recommendations'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type Recommendation } from '@shared/types'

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
/** The same, with the year once the day is far off. */
const sayFar = (o: Intl.DateTimeFormatOptions) => {
  const near = say(o)
  const far = say({ ...o, year: 'numeric' })
  return (s: string): string => (isFar(s) ? far : near)(s)
}
export const weekday = say({ weekday: 'short' })
export const weekdayLong = say({ weekday: 'long' })
export const month = sayFar({ month: 'short' })
export const monthDay = sayFar({ month: 'short', day: 'numeric' })
export const longDay = sayFar({ weekday: 'long', month: 'long', day: 'numeric' })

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
  if (isFar(sunday)) return `${monthDay(sunday)} to ${monthDay(end)}`
  return `${monthDay(sunday)} to ${month(sunday) === month(end) ? dayOf(end).getDate() : monthDay(end)}`
}
/** Items grouped under a key, in the order they came. */
export function groupBy<T>(items: readonly T[], key: (t: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>()
  for (const t of items) m.set(key(t), [...(m.get(key(t)) ?? []), t])
  return [...m]
}

// ---------- Page ----------

/** The page's opening line: its name, or the answer the page exists to give, with the actions on its baseline. */
export function Masthead({
  title,
  children,
  sub,
  actions,
  className
}: {
  /** The window title, and the heading unless `children` says it differently. */
  title: string
  children?: ReactNode
  sub?: ReactNode
  actions?: ReactNode
  className?: string
}): React.JSX.Element {
  usePageTitle(title)
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-10 pb-8 [@media(max-height:720px)]:pt-7 [@media(max-height:720px)]:pb-6', className)} data-print-hide>
      <div className="min-w-0 flex-1 basis-72">
        <h1 tabIndex={-1} className="type-page max-w-[24ch] [overflow-wrap:anywhere] outline-none">
          {children ?? title}
        </h1>
        {sub && <p className="mt-2.5 max-w-[60ch] text-base text-text-2">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 pb-0.5 max-md:shrink">{actions}</div>}
    </header>
  )
}

/** Page width and the clear space at the bottom. Every page is one of these. */
export function Page({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('mx-auto w-full max-w-[1200px] px-8 pb-28 max-lg:px-6', className)}>{children}</div>
}

/** A titled part of a page: space above it, a heading, and an optional quiet link or legend at the right. No rule. */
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
    <section className={cn('mt-14 [@media(max-height:720px)]:mt-12', className)}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="type-section">{title}</h2>
        {aside && <div className="text-sm text-text-2">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/** A panel: forms, lists, tables, anything that isn't a shift. A pale tint on the white page, never inside another. */
export function Panel({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('panel bg-card text-card-foreground', className)}>{children}</div>
}

/** A run of rows under a small heading: a week, a month, a day. */
export function Group({ title, note, children, className }: {
  title: string
  note?: ReactNode
  children: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <section aria-label={title} className={cn('mt-8 first:mt-0', className)}>
      <h2 className="mb-3 flex flex-wrap items-baseline gap-x-3 text-lg font-bold tracking-tight">
        {title}
        {note && <span className="text-sm font-normal tracking-normal text-text-2">{note}</span>}
      </h2>
      {children}
    </section>
  )
}

/** The list inside a Group or Section. Children are `Row`s. */
export function Rows({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <Panel className={className}><ul className="divide-y">{children}</ul></Panel>
}

/**
 * One line about a shift: its date tile, its name, a line of detail, then status or actions at the right.
 * `to` makes the whole row open that page. `name` lets it slide when a neighbour leaves (withViewTransition).
 */
export function Row({ type, stamp, title, to, meta, children, fresh, name, className }: {
  type: ActivityType
  stamp: string
  title: string
  to?: string
  /** Under the title, in the quiet colour. */
  meta?: ReactNode
  /** The right side: status words, hours, buttons. */
  children?: ReactNode
  /** Just added: holds a wash, then lets it go. */
  fresh?: boolean
  /** Unique per row on the page, e.g. `log-12`. */
  name?: string
  className?: string
}): React.JSX.Element {
  return (
    <li
      className={cn('relative flex items-center gap-4 px-5 py-4 max-lg:px-4 max-md:flex-wrap max-md:gap-y-2', to && 'has-[[data-row-link]:hover]:bg-accent', fresh && 'flash-wash', className)}
      style={name ? { viewTransitionName: name } : undefined}
    >
      <DayTile stamp={stamp} type={type} />
      <div className="min-w-0 flex-1 max-md:basis-[calc(100%-5rem)]">
        <h3 className="font-semibold [overflow-wrap:anywhere]">
          {to ? (
            <Link
              to={to}
              data-row-link
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid"
            >
              {title}
            </Link>
          ) : title}
        </h3>
        {meta && <div className="mt-0.5 text-sm text-text-2 tabular-nums [overflow-wrap:anywhere]">{meta}</div>}
      </div>
      {children && <div className="relative flex shrink-0 items-center gap-2 text-sm max-md:w-full max-md:flex-wrap max-md:pl-19">{children}</div>}
    </li>
  )
}

export function TextLink({ to, children }: { to: string; children: ReactNode }): React.JSX.Element {
  return (
    <Link to={to} className="font-semibold text-foreground underline decoration-1 underline-offset-4 hover:decoration-2">
      {children}
    </Link>
  )
}

/** Two to four views of one page. The pressed one is solid. */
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
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-full bg-secondary p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={o.key === value}
          onClick={() => onChange(o.key)}
          className={cn(
            'h-8 rounded-full px-4 text-sm font-semibold hover:bg-background focus-visible:outline-offset-4',
            o.key === value && 'bg-primary text-primary-foreground hover:bg-primary'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------- Flyers ----------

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
      <span className="type-figure" style={{ fontSize: size }} aria-hidden>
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

/** A shift's date as a rounded tile in its colour: what every row about a shift starts with. The words beside it name the shift. */
export function DayTile({ stamp, type, size = 'md' }: { stamp: string; type: ActivityType; size?: 'sm' | 'md' }): React.JSX.Element {
  if (size === 'sm')
    return (
      <span data-activity={type} className="grid size-8 shrink-0 place-items-center rounded-[0.6rem] bg-[var(--p)] text-base leading-none font-extrabold tracking-tight text-[var(--i)] tabular-nums">
        {dayOf(stamp).getDate()}
      </span>
    )
  return (
    <span data-activity={type} className="grid size-15 shrink-0 place-content-center justify-items-center gap-0.5 rounded-2xl bg-[var(--p)] text-[var(--i)]">
      <span className="sr-only">{longDay(stamp)}, {type}</span>
      <span className="text-2xl leading-none font-extrabold tracking-tight" aria-hidden>{dayOf(stamp).getDate()}</span>
      <span className="text-2xs leading-none font-semibold" aria-hidden>{month(stamp)}</span>
    </span>
  )
}

/**
 * The signature: a shift's spots as tear-off tabs. A hanging tab is a free spot, a torn stub is a taken one, a dark
 * tab is yours. With `pull`, one free tab is wide, and pulling it off signs you up. Always beside words that say the same (spotsText), so it's hidden from screen readers.
 */
export function TearTabs({
  confirmed,
  capacity,
  mine = false,
  height = 28,
  pull
}: {
  confirmed: number
  capacity: number
  mine?: boolean
  height?: number
  pull?: Pull
}): React.JSX.Element {
  // The wide place at the right is the volunteer's own, one of the spots: the tab to pull, then their "You".
  const own = pull !== undefined && (mine || confirmed < capacity) && !closedLabel(pull.a)
  const was = useRef(mine)
  useLayoutEffect(() => {
    was.current = mine
  }, [mine])
  if (own) {
    capacity -= 1
    if (mine) confirmed -= 1
  }
  // shortcut: at most 20 tabs (12 beside the wide one), scaled past that; the words beside it carry the exact count.
  const n = Math.max(own ? 0 : 1, Math.min(capacity, own ? 12 : 20))
  const torn =
    confirmed >= capacity ? n : confirmed <= 0 ? 0 : Math.min(n - 1, Math.max(1, Math.floor((confirmed / capacity) * n)))
  return (
    <div className="-mt-px flex gap-[2px]" style={{ height }} aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const isMine = mine && !own && i === n - 1 // at the right, where the pulled one hangs
        return (
          <span key={i} className="tear-tab">
            <span className="tear-stub" />
            <span
              className="tear-strip grid place-items-center text-xs font-semibold"
              data-torn={(i < torn - (mine && !own ? 1 : 0) && !isMine) || undefined}
              data-mine={isMine || undefined}
              data-next={(!own && !mine && i === torn) || undefined}
            >
              {isMine && height >= 28 && n <= 12 && 'You'}
            </span>
          </span>
        )
      })}
      {n === 0 && <span className="flex-1" />}
      {own &&
        (mine ? (
          <span className="pull-tab">
            <span className="tear-strip grid place-items-center text-xs font-semibold" data-mine>You</span>
          </span>
        ) : pull.a.mySignup === 'cancelled' ? (
          // Yours until a moment ago: free, but not to pull while the cancel can still be undone.
          <span className="pull-tab"><span className="tear-strip" /></span>
        ) : (
          <PullTab pull={pull} height={height} emerges={was} />
        ))}
    </div>
  )
}

/** The serif name on a person's page. A long name steps down, so it isn't split over many lines. */
export const nameSize = (name: string): string =>
  cn('type-display min-w-0 [overflow-wrap:anywhere]', (name.length > 24 || name.split(' ').some((w) => w.length > 13)) && 'text-2xl!')

/** The big hours figure beside a tally; past five characters ("1,284.25") it steps down so it stays in its panel. */
export const hoursFigure = (hours: number): string =>
  cn('type-figure tabular-nums', fmtHours(hours).length > 5 ? 'text-[2.75rem]' : 'text-[5.5rem] max-lg:text-[4.5rem]')

export type FlyerShift = Pick<Activity, 'id' | 'title' | 'type' | 'startAt' | 'confirmed' | 'capacity'> &
  Partial<Pick<Activity, 'endAt' | 'location' | 'waitlisted' | 'mySignup' | 'myWaitlistPosition'>>

/** The same cropped print grows with the flyer. Green and orange need lighter ink under text. */
export function FlyerPrint({ type }: { type: ActivityType }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[type]
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 right-0 -z-10 aspect-square w-[54%] overflow-clip rounded-tr-[inherit] [view-transition-class:shared] [view-transition-name:var(--print-name,none)]"
    >
      <Icon
        strokeWidth={1.6}
        className={cn(
          'size-full translate-x-[18%] -translate-y-[19%]',
          type === 'Environmental' ? 'opacity-[0.08]' : type === 'Food Bank' ? 'opacity-10' : 'opacity-[0.13]'
        )}
      />
    </div>
  )
}

/** Where a volunteer stands on a shift, in words; undefined when they haven't signed up. */
export function standing(a: FlyerShift): string | undefined {
  if (a.mySignup === 'confirmed') return 'You’re in'
  if (a.mySignup === 'waitlisted') return `#${a.myWaitlistPosition ?? '?'} on the waitlist`
  if (a.mySignup === 'cancelled') return 'You cancelled' // still waiting for Undo
  return undefined
}

/** "4 of 6 spots left". For someone who's in, a full shift is just "Full": the waitlist isn't their concern. */
export const spotsText = (a: FlyerShift): string =>
  a.mySignup === 'confirmed' && a.confirmed >= a.capacity ? `${a.confirmed} of ${a.capacity} filled` : spotsLabel({ waitlisted: 0, ...a })

/** The flyer on a shift's own page: where a flyer opened from a list lands. The `shared` class times it (260ms). */
export const landing = { viewTransitionName: 'flyer', viewTransitionClass: 'shared', '--print-name': 'flyer-print' } as React.CSSProperties

/** Names a flyer for one trip. The print stays square even when the paper grows wider than it grows tall. */
function nameFlyer(el: HTMLElement | null | undefined, on: boolean): void {
  for (const [k, v] of [['view-transition-name', 'flyer'], ['view-transition-class', 'shared'], ['--print-name', 'flyer-print']] as const)
    if (on) el?.style.setProperty(k, v)
    else el?.style.removeProperty(k)
}

/**
 * Opens a shift's page with its flyer travelling there. The page draws at once from this copy of the shift
 * (`state.preview`), so nothing flashes. A keyboard press, a new-tab click and reduced motion just open the page.
 */
export function useFlight(): (e: MouseEvent<HTMLElement>, to: string, a: Activity) => void {
  const navigate = useNavigate()
  return (e, to, a) => {
    if (e.defaultPrevented || e.detail === 0 || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    // Only this flyer is named, and only for the trip: with a name on each, its neighbours hung in the air over the new page.
    const from = e.currentTarget.closest<HTMLElement>('.flyer')
    nameFlyer(from, true)
    withViewTransition(async () => {
      await navigate(to, { state: { preview: a }, flushSync: true })
      nameFlyer(from, false)
    })
  }
}

/**
 * One step back, for a Back button, Alt+Left and the mouse's back button. A flyer that landed on this page
 * (`landing`) flies back to its place in the list if that is on screen. `swap`: just go, for the keyboard.
 * Says false when there is nothing to go back to.
 */
export function useBack(): (swap: boolean) => boolean {
  const navigate = useNavigate()
  return (swap) => {
    if (!((window.history.state as { idx?: number } | null)?.idx)) return false
    const main = document.getElementById('main')
    const id = /\/activities\/(\d+)$/.exec(window.location.hash)?.[1]
    // An unsaved form asks first, so the page may not change at all.
    if (swap || !main || !id || unsaved.ask || !main.querySelector('[style*="view-transition-name: flyer"]')) {
      void navigate(-1)
      return true
    }
    const old = main.firstElementChild
    const t = withViewTransition(async () => {
      // The list has to be loaded, and the shell has to have scrolled it back, before its picture is taken.
      await new Promise<void>((done) => {
        const o = new MutationObserver(() => {
          if (main.firstElementChild !== old && !main.querySelector('[aria-label="Loading"]')) end()
        })
        const end = (): void => {
          o.disconnect()
          done()
        }
        o.observe(main, { childList: true, subtree: true })
        setTimeout(end, motionMs('view-transition-cap'))
        void navigate(-1)
      })
      const flyer = [...main.querySelectorAll(`a[href$="/activities/${id}"]`)]
        .map((link) => link.closest<HTMLElement>('.flyer'))
        .find((el) => {
          const r = el?.getBoundingClientRect()
          return r && r.bottom > 0 && r.top < window.innerHeight
        })
      if (!flyer) return t?.skipTransition()
      main.firstElementChild?.classList.remove('animate-page') // the flight is the motion
      nameFlyer(flyer, true)
      void t?.finished.finally(() => nameFlyer(flyer, false))
    })
    return true
  }
}

/**
 * One shift as a flyer. The paper opens `to`; `action` sits above that link at the bottom right. Give it `onJoin` (and a
 * whole Activity) where a volunteer can sign up: it gets the button and the tab to pull.
 */
export function Flyer({
  a,
  to,
  preview,
  children,
  action,
  onJoin,
  level: H = 'h3',
  className
}: {
  a: FlyerShift
  /** Leave out on a screen where flyers aren't links (sign-in). */
  to?: string
  /** The whole activity, when `to` is its page: the flyer then flies there. */
  preview?: Activity
  /** Extra lines under the place: one reason, missing skills. */
  children?: ReactNode
  action?: ReactNode
  /** Reloads the list after signing up or cancelling. */
  onJoin?: () => Promise<unknown>
  level?: 'h2' | 'h3'
  className?: string
}): React.JSX.Element {
  const mine = standing(a)
  const fly = useFlight()
  const pull = usePull(a as Activity, onJoin ?? (async () => undefined))
  const does = onJoin ? <SignupButton activity={a as Activity} onChange={onJoin} pull={pull} size="sm" /> : action
  return (
    <article
      data-activity={a.type}
      className={cn(
        'flyer @container relative flex min-w-0 flex-col',
        to && 'transition-transform duration-feedback ease-snappy motion-safe:has-[[data-flyer-link]:active:not(:focus-visible)]:scale-[0.985]',
        className
      )}
    >
      <div className="paper flex flex-1 flex-col p-5">
        <FlyerPrint type={a.type} />
        <DateMark stamp={a.startAt} size="clamp(3.5rem, 28cqw, 5rem)" className="pt-1" />
        <span className="sr-only">{a.type}</span>
        <H className="type-name mt-5 [overflow-wrap:anywhere] max-lg:mt-4">
          {to ? (
            <Link
              to={to}
              data-flyer-link
              state={preview && { preview }}
              onClick={preview && ((e) => fly(e, to, preview))}
              className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring focus-visible:after:outline-solid"
            >
              {a.title}
            </Link>
          ) : (
            a.title
          )}
        </H>
        <p className="mt-2 text-sm tabular-nums">{a.endAt ? fmtRange(a.startAt, a.endAt) : fmtTime(a.startAt)}</p>
        {a.location && <p title={a.location} className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{a.location}</p>}
        {children && <div className="mt-3 min-w-0 text-sm">{children}</div>}
        {/* Never wraps: a longer button would move from under the pointer, and a second click would open the shift. */}
        <div className="mt-auto flex items-center justify-between gap-x-3 pt-6 max-lg:pt-4">
          {/* Two lines tall from the start, so "You’re in" doesn't push the next row down. */}
          <p className="grid min-h-[2.65rem] min-w-0 content-center text-sm font-semibold tabular-nums">
            {mine && <span className="block">{mine}</span>}
            {spotsText(a)}
          </p>
          {does && <div className="relative z-[1] shrink-0">{does}</div>}
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} pull={onJoin && pull} height={onJoin ? 32 : 28} />
    </article>
  )
}

/** Flyers side by side, always the same size: three across, two in a small window, one when that window is also zoomed in. */
export function Flyers({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 max-md:grid-cols-1 lg:grid-cols-[repeat(3,minmax(0,1fr))]', className)}>{children}</div>
}

/** The one reason a shift is suggested, then anything to check before saying yes. `lead` says it's a suggestion. */
export function Reasons({ r, lead = false }: { r: Recommendation; lead?: boolean }): React.JSX.Element {
  const late = timeWarning(r)
  return (
    <>
      <p>{lead && <b className="font-semibold">Suggested. </b>}{topReason(r)}</p>
      {late && <p className="mt-1">Check the time: {late.charAt(0).toLowerCase() + late.slice(1)}</p>}
    </>
  )
}

/** A shift in a calendar cell. `look`: solid (yours, or any for a coordinator), outline (suggested), past (faded). */
export function MiniFlyer({
  a,
  look = 'solid',
  note,
  to,
  preview,
  onOpen
}: {
  a: FlyerShift
  look?: 'solid' | 'outline' | 'past'
  /** The last line; the spots by default. */
  note?: string
  to: string
  /** The whole activity: the flyer then flies to its page. */
  preview?: Activity
  /** Opens the shift in place (FlyerSheet) instead of going to its page. */
  onOpen?: (opener: HTMLElement) => void
}): React.JSX.Element {
  const fly = useFlight()
  const inside = (
    <>
      <span
        className={cn(
          'block px-2 pt-1.5 pb-2 text-left max-lg:px-1.5',
          look === 'solid' && 'paper',
          look === 'outline' && 'border-2 border-[var(--p)] bg-background text-foreground',
          look === 'past' && 'bg-muted'
        )}
      >
        <span className="flex items-center gap-1.5 text-2xs tabular-nums">
          {look === 'past' && <span className="size-2.5 rounded-full bg-[var(--p)]" />}
          {fmtTime(a.startAt)}
        </span>
        <span className="line-clamp-5 text-sm leading-tight font-semibold [overflow-wrap:anywhere] group-hover:underline max-lg:text-xs">
          {a.title}
        </span>
        <span className="mt-1 block text-2xs">{note ?? spotsText(a)}</span>
      </span>
      {look === 'solid' && (
        <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={9} />
      )}
    </>
  )
  const shared = {
    'data-activity': a.type,
    'data-mini': true,
    title: a.title,
    className: 'group flyer block w-full rounded-[0.625rem] transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]'
  }
  return onOpen ? (
    <button type="button" {...shared} onClick={(e) => onOpen(e.currentTarget)}>{inside}</button>
  ) : (
    <Link to={to} state={preview && { preview }} onClick={preview && ((e) => fly(e, to, preview))} {...shared}>{inside}</Link>
  )
}

/**
 * One Tab stop for a row of buttons: the arrow keys, Home and End move inside it. Spread `bar` on the row and give each
 * button `tabIndex={stop(key)}` and `data-key`. Tab comes back to the button last used, else to `first`.
 */
function useArrows(keys: readonly string[], first?: string | null): {
  bar: { role: 'toolbar'; onFocus: (e: FocusEvent) => void; onKeyDown: (e: KeyboardEvent<HTMLElement>) => void }
  stop: (key: string) => 0 | -1
} {
  const [last, setLast] = useState('')
  const here = [last, first ?? ''].find((k) => keys.includes(k)) ?? keys[0]
  return {
    bar: {
      role: 'toolbar',
      onFocus: (e) => setLast((e.target as HTMLElement).dataset.key ?? ''),
      onKeyDown: (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        const all = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')]
        const at = all.indexOf(document.activeElement as HTMLElement)
        const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: all.length - 1 }[e.key]
        if (at < 0 || to === undefined) return
        e.preventDefault()
        all[Math.max(0, Math.min(to, all.length - 1))]!.focus()
      }
    },
    stop: (key) => (key === here ? 0 : -1)
  }
}

// ---------- Time ----------

/** The calendar: seven columns (four and three when zoomed in), a hairline above each week, a large number for each day. Starts on any day. */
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
        <ol key={w} className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-x-1 border-t max-md:grid-cols-4 lg:gap-x-2">
          {Array.from({ length: 7 }, (_, i) => {
            const k = addDays(start, w * 7 + i)
            const first = dayOf(k).getDate() === 1 || (w === 0 && i === 0)
            return (
              <li key={k} className="min-h-20 min-w-0 pt-3 pb-3">
                <p className={cn('mb-2 flex items-baseline gap-1.5', k < now && 'text-muted-foreground')}>
                  <span className="sr-only">{longDay(k)}</span>
                  <span
                    className={cn('text-xl leading-none font-bold tabular-nums', k === now && 'rounded-full bg-primary px-2 py-1 text-primary-foreground')}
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

/** Four weeks as one line (three in a small window): a narrow column per day, a colour block per shift. Press a day to see only that day. */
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
  const shown = Array.from({ length: days }, (_, i) => addDays(now, i))
  const { bar, stop } = useArrows(shown.filter((k) => on.has(k) || k === picked), picked)
  return (
    <div
      {...bar}
      aria-label="Pick a day"
      className="grid grid-cols-[repeat(var(--days),minmax(0,1fr))] max-md:grid-cols-[repeat(var(--fold),minmax(0,1fr))]"
      style={{ '--days': days, '--fold': Math.min(days, 14) } as React.CSSProperties}
    >
      {shown.map((k, i) => {
        const d = dayOf(k)
        const has = on.get(k) ?? []
        const sel = picked === k
        return (
          <button
            key={k}
            type="button"
            data-key={k}
            tabIndex={stop(k)}
            disabled={has.length === 0 && !sel}
            aria-pressed={sel}
            onClick={() => onPick(sel ? null : k)}
            className={cn(
              'flex min-h-[4.75rem] min-w-0 max-lg:min-h-[4.5rem] flex-col items-center rounded-xl pb-1.5 text-muted-foreground',
              has.length > 0 && 'text-foreground hover:bg-accent',
              sel && 'bg-primary text-primary-foreground hover:bg-primary'
            )}
          >
            <span className="sr-only">{`${longDay(k)}, ${has.length} ${has.length === 1 ? 'shift' : 'shifts'}`}</span>
            <span aria-hidden className="h-5 pt-1 text-2xs leading-4 font-semibold whitespace-nowrap">
              {i === 0 || d.getDate() === 1 ? month(k) : ''}
            </span>
            <span aria-hidden className="text-2xs">{weekday(k).slice(0, 2)}</span>
            <span aria-hidden className={cn('text-base tabular-nums max-lg:text-sm', has.length > 0 && 'font-bold')}>{d.getDate()}</span>
            <span className="mt-1 flex w-full max-w-12 flex-1 flex-col items-center gap-[3px]">
              {has.slice(0, 3).map((s, j) => (
                <span key={j} data-activity={s.type} className="block h-2 w-4/5 rounded-full bg-[var(--p)]" />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** The colour key: what each colour means, and a press to see only that kind. */
export function TypeKey({
  on,
  onChange
}: {
  on: ReadonlySet<ActivityType>
  onChange: (next: Set<ActivityType>) => void
}): React.JSX.Element {
  const { bar, stop } = useArrows(ACTIVITY_TYPES)
  return (
    <div {...bar} aria-label="Type" className="flex justify-between gap-1 max-lg:grid max-lg:grid-cols-4 max-lg:gap-1.5 max-md:grid-cols-2">
      {ACTIVITY_TYPES.map((t) => {
        const { Icon } = TYPE_STYLE[t]
        const sel = on.has(t)
        return (
          <button
            key={t}
            type="button"
            data-activity={t}
            data-key={t}
            tabIndex={stop(t)}
            aria-pressed={sel}
            onClick={() => {
              const next = new Set(on)
              if (!next.delete(t)) next.add(t)
              onChange(next)
            }}
            className={cn(
              'flex min-h-9 min-w-0 items-center gap-1.5 rounded-full py-1 pr-3 max-lg:min-h-8 max-lg:py-0.5 pl-1.5 text-left text-xs font-semibold whitespace-nowrap transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]',
              sel ? 'paper' : 'bg-card text-foreground hover:bg-accent'
            )}
          >
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', !sel && 'bg-[var(--p)] text-[var(--i)]')}>
              {sel ? <Check className="size-4" aria-hidden /> : <Icon className="size-3.5" aria-hidden />}
            </span>
            {t}
          </button>
        )
      })}
    </div>
  )
}
