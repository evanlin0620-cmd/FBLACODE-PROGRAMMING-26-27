/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant F: Cut-outs. LANGUAGE.md says when to use which. */
import type { ReactNode } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import { Cutout } from './cutouts'
export { Cutout }
import { fmtRange, fmtTime, today } from '@/lib/format'
import { spotsLabel } from '../spots'
import { usePageTitle } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import { toStamp } from '@shared/time'
import { timeWarning, topReason } from '@shared/recommendations'
import type { Activity, ActivityType, Recommendation } from '@shared/types'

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

/** The page heading and its actions share a row when they fit. */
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
    <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4 pt-9 pb-7 [@media(max-height:720px)]:pt-6 [@media(max-height:720px)]:pb-5" data-print-hide>
      <div className="min-w-0 flex-1 basis-64">
        <h1 tabIndex={-1} className="c-h1 [overflow-wrap:anywhere] outline-none">
          {children ?? title}
        </h1>
        {sub && <p className="mt-2 max-w-[62ch] text-sm text-text-2">{sub}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** Page width and the clear space at the bottom. Every page is one of these. */
export function Page({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('mx-auto w-full max-w-[1250px] px-[clamp(22px,3.2vw,48px)] pb-24', className)}>{children}</div>
}

/** A titled part of a page: a heading and an optional quiet link or legend at the right. */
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
    <section className={cn('mt-9', className)}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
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
    <Link to={to} className="font-semibold text-primary underline decoration-1 underline-offset-4 hover:decoration-2">
      {children}
    </Link>
  )
}

/** Two to four views of one page. The pressed one is ink. */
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
            o.key === value && 'bg-foreground text-background hover:bg-foreground'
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
 * The signature: a shift's spots as tear-off tabs. A hanging tab is a free spot, a torn stub is a taken one, an ink
 * tab is yours. Always beside words that say the same (spotsLabel), so it's hidden from screen readers.
 */
export function TearTabs({
  confirmed,
  capacity,
  mine = false,
  height = 28
}: {
  confirmed: number
  capacity: number
  mine?: boolean
  height?: number
}): React.JSX.Element {
  // shortcut: at most 20 tabs, scaled past that; the words beside it carry the exact count.
  const n = Math.max(1, Math.min(capacity, 20))
  const torn =
    confirmed >= capacity ? n : confirmed <= 0 ? 0 : Math.min(n - 1, Math.max(1, Math.floor((confirmed / capacity) * n)))
  return (
    <div className="-mt-px flex gap-[2px]" style={{ height }} aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const isMine = mine && i === torn - 1
        return (
          <span key={i} className="c-tab">
            <span className="c-stub" />
            <span
              className="c-strip grid place-items-center text-2xs font-semibold"
              data-torn={(i < torn && !isMine) || undefined}
              data-mine={isMine || undefined}
              data-next={i === torn || undefined}
            >
              {isMine && height >= 28 && n <= 7 && 'You'}
            </span>
          </span>
        )
      })}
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

/** One shift as a flyer. The whole flyer opens `to`; `action` sits above that link at the bottom right. */
export function Poster({
  a,
  to,
  children,
  action,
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
  /** A short label before the extra information. */
  flag?: string
  /** Lays out the date, details and action side by side when space allows. */
  wide?: boolean
  level?: 'h2' | 'h3'
  className?: string
}): React.JSX.Element {
  const opening = useViewTransitionState('/activities/' + a.id)
  const mine = standing(a)
  const preview = to === '/activities/' + a.id && 'description' in a
  return (
    <article data-poster={a.type} className={cn('c-poster @container relative flex min-w-0 flex-col', className)}>
      <div className={cn('c-paper flex flex-1 flex-col p-5 @max-[17rem]:p-4', wide && '@min-[36rem]:grid @min-[36rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] @min-[36rem]:gap-x-7')}>
        <div className={cn('flex items-center justify-between gap-2', wide && '@min-[36rem]:row-span-2')}>
          <div>
            <DateMark stamp={a.startAt} size="clamp(2.5rem, 19cqw, 5rem)" />
            <p className="mt-3 text-xs font-semibold">{a.type}</p>
          </div>
          <Cutout type={a.type} className="w-[46%] max-w-44 @max-[14rem]:w-[40%]" shared={opening && preview ? a.id : undefined} />
        </div>
        <div className={cn('mt-4 min-w-0 flex-1', wide && '@min-[36rem]:mt-0')}>
          <H className="c-title [overflow-wrap:anywhere]">
            {to ? (
              <Link
                to={to}
                viewTransition={preview}
                state={preview ? { preview: a } : undefined}
                className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-4 focus-visible:after:outline-ring focus-visible:after:outline-solid"
              >
                {a.title}
              </Link>
            ) : a.title}
          </H>
          <p className="mt-2 text-sm font-medium tabular-nums">{a.endAt ? fmtRange(a.startAt, a.endAt) : fmtTime(a.startAt)}</p>
          {a.location && <p title={a.location} className="line-clamp-2 text-sm [overflow-wrap:anywhere]">{a.location}</p>}
          {(children || flag) && <div className="mt-3 min-w-0 text-sm [overflow-wrap:anywhere]">
            {flag && <p className="font-semibold">{flag}</p>}
            {children}
          </div>}
        </div>
        <div className="f-poster-actions mt-5 flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-sm font-semibold tabular-nums">
            {mine && <span className="block">{mine}</span>}
            {spotsText(a)}
          </p>
          {action && <div className="relative z-[1]">{action}</div>}
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={22} />
    </article>
  )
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
          'block px-2 pt-1.5 pb-2 text-left max-lg:px-1.5',
          look === 'solid' && 'c-paper',
          look === 'outline' && 'border-2 border-[var(--dye)] bg-card',
          look === 'past' && 'bg-muted'
        )}
      >
        <span className="flex flex-wrap items-center gap-1 text-2xs tabular-nums">
          {look === 'past' && <span className="size-2.5 rounded-full bg-[var(--dye)]" />}
          {fmtTime(a.startAt)}
        </span>
        <span className="line-clamp-3 text-sm leading-tight font-semibold max-lg:text-xs [overflow-wrap:anywhere] group-hover:underline">
          {a.title}
        </span>
        <span className="mt-1 block text-2xs">{note ?? spotsText(a)}</span>
      </span>
      {look === 'solid' && (
        <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={9} />
      )}
    </Link>
  )
}

// ---------- Time ----------

/** The calendar: seven columns, a heavy rule above each week, a large number for each day. Starts on any day. */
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
        <ol key={w} className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-x-1.5 border-t lg:gap-x-3">
          {Array.from({ length: 7 }, (_, i) => {
            const k = addDays(start, w * 7 + i)
            const first = dayOf(k).getDate() === 1 || (w === 0 && i === 0)
            return (
              <li key={k} className="min-w-0 pt-2 pb-2">
                <p className={cn('mb-2 flex items-baseline gap-1.5', k < now && 'text-muted-foreground')}>
                  <span className="sr-only">{longDay(k)}</span>
                  <span
                    className={cn('text-xl leading-none font-bold tabular-nums', k === now && 'c-ink rounded-full px-2 py-1')}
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
      className={cn('f-ruler grid border-t', days > 21 && 'f-days')}
      style={{ '--days': days, '--half': Math.ceil(days / 2) } as React.CSSProperties}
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
            title={longDay(k)}
            onClick={() => onPick(sel ? null : k)}
            className={cn(
              'flex min-h-[4.5rem] min-w-0 flex-col items-center pb-1 text-muted-foreground',
              d.getDay() === 0 && i > 0 ? 'rounded-br-xl border-l border-input' : 'rounded-b-xl',
              has.length > 0 && 'text-foreground hover:bg-accent',
              sel && 'c-ink hover:bg-[var(--c-slab)]'
            )}
          >
            <span className="f-month h-5 pt-1 text-2xs leading-4 font-semibold whitespace-nowrap">
              {i === 0 || d.getDate() === 1 ? month(k) + ' ' : ''}
            </span>
            <span className="text-2xs">{weekday(k).slice(0, 2)}{' '}</span>
            <span className={cn('text-base tabular-nums', has.length > 0 && 'font-bold')}>{d.getDate()}</span>
            <span className="sr-only">, {longDay(k)}, {has.length} {has.length === 1 ? 'shift' : 'shifts'}</span>
            <span className="f-ticks mt-1 flex w-full max-w-12 flex-1 flex-col gap-[2px] px-[3px]">
              {has.slice(0, 3).map((s, j) => (
                <span key={j} data-poster={s.type} className="block h-1.5 rounded-full bg-[var(--dye)]" />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
