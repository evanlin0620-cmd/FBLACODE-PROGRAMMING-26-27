/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant E, "Settled": every shared piece. LANGUAGE.md says when to use which. */
import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtRange, fmtTime, today } from '@/lib/format'
import { spotsLabel } from '../spots'
import { usePageTitle } from '@/lib/hooks'
import { cn, withViewTransition } from '@/lib/utils'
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
        <h1 tabIndex={-1} className="c-h1 max-w-[24ch] [overflow-wrap:anywhere] outline-none">
          {children ?? title}
        </h1>
        {sub && <p className="mt-2.5 max-w-[60ch] text-base text-text-2">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 pb-0.5">{actions}</div>}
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
        <h2 className="c-h2">{title}</h2>
        {aside && <div className="text-sm text-text-2">{aside}</div>}
      </div>
      {children}
    </section>
  )
}

/** A panel: forms, lists, tables, anything that isn't a shift. A pale tint on the white page, never inside another. */
export function Sheet({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('c-sheet bg-card text-card-foreground', className)}>{children}</div>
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
  return <Sheet className={className}><ul className="divide-y">{children}</ul></Sheet>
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
      className={cn('relative flex items-center gap-4 px-5 py-4 max-lg:px-4', to && 'has-[[data-row-link]:hover]:bg-accent', fresh && 'flash-wash', className)}
      style={name ? { viewTransitionName: name } : undefined}
    >
      <DayTile stamp={stamp} type={type} />
      <div className="min-w-0 flex-1">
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
      {children && <div className="relative flex shrink-0 items-center gap-2 text-sm">{children}</div>}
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

/** A shift's date as a rounded tile in its colour: what every row about a shift starts with. The words beside it name the shift. */
export function DayTile({ stamp, type, size = 'md' }: { stamp: string; type: ActivityType; size?: 'sm' | 'md' }): React.JSX.Element {
  if (size === 'sm')
    return (
      <span data-poster={type} className="grid size-8 shrink-0 place-items-center rounded-[0.6rem] bg-[var(--p)] text-base leading-none font-extrabold tracking-tight text-[var(--i)] tabular-nums">
        {dayOf(stamp).getDate()}
      </span>
    )
  return (
    <span data-poster={type} className="grid size-15 shrink-0 place-content-center justify-items-center gap-0.5 rounded-2xl bg-[var(--p)] text-[var(--i)]">
      <span className="sr-only">{longDay(stamp)}, {type}</span>
      <span className="text-2xl leading-none font-extrabold tracking-tight" aria-hidden>{dayOf(stamp).getDate()}</span>
      <span className="text-2xs leading-none font-semibold" aria-hidden>{month(stamp)}</span>
    </span>
  )
}

/**
 * The signature: a shift's spots as tear-off tabs. A hanging tab is a free spot, a torn stub is a taken one, a dark
 * tab is yours. Always beside words that say the same (spotsText), so it's hidden from screen readers.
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
              className="c-strip grid place-items-center text-xs font-semibold"
              data-torn={(i < torn && !isMine) || undefined}
              data-mine={isMine || undefined}
              data-next={i === torn || undefined}
            >
              {isMine && height >= 28 && n <= 12 && 'You'}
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

/** Names a flyer for the flight between a list and its page. The `shared` class times it (260ms). */
export const flight = (id: number): React.CSSProperties =>
  ({ viewTransitionName: `flyer-${id}`, viewTransitionClass: 'shared' }) as React.CSSProperties

/**
 * Opens a shift's page with its flyer travelling there. The page draws at once from this copy of the shift
 * (`state.preview`), so nothing flashes. A keyboard press, a new-tab click and reduced motion just open the page.
 */
export function useFlight(): (e: MouseEvent, to: string, a: Activity) => void {
  const navigate = useNavigate()
  return (e, to, a) => {
    if (e.defaultPrevented || e.detail === 0 || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    withViewTransition(async () => {
      await navigate(to, { state: { preview: a }, flushSync: true })
    })
  }
}

/** One shift as a flyer. The whole flyer opens `to`; `action` sits above that link at the bottom right. */
export function Poster({
  a,
  to,
  preview,
  children,
  action,
  level: H = 'h3',
  className
}: {
  a: PosterShift
  /** Leave out on a screen where flyers aren't links (sign-in). */
  to?: string
  /** The whole activity, when `to` is its page: the flyer then flies there. One flyer per activity on a page. */
  preview?: Activity
  /** Extra lines under the place: one reason, missing skills. */
  children?: ReactNode
  action?: ReactNode
  level?: 'h2' | 'h3'
  className?: string
}): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const mine = standing(a)
  const fly = useFlight()
  return (
    <article
      data-poster={a.type}
      className={cn(
        'c-poster @container relative flex min-w-0 flex-col',
        to && 'transition-transform duration-feedback ease-snappy motion-safe:has-[[data-flyer-link]:active:not(:focus-visible)]:scale-[0.985]',
        className
      )}
      style={preview && flight(preview.id)}
    >
      <div className="c-paper flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <DateMark stamp={a.startAt} size="clamp(3.5rem, 28cqw, 5rem)" className="pt-1" />
          <span className="sr-only">{a.type}</span>
          <Icon className="size-12 shrink-0 @max-[14rem]:size-9 @max-[11.5rem]:hidden" strokeWidth={1.4} aria-hidden />
        </div>
        <H className="c-title mt-6 [overflow-wrap:anywhere]">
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
        <div className="mt-auto flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-6">
          <p className="text-sm font-semibold tabular-nums">
            {mine && <span className="block">{mine}</span>}
            {spotsText(a)}
          </p>
          {action && <div className="relative z-[1]">{action}</div>}
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} />
    </article>
  )
}

/** Flyers side by side, always the same size: three across, two in a small window. */
export function Flyers({ children, className }: { children: ReactNode; className?: string }): React.JSX.Element {
  return <div className={cn('grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 lg:grid-cols-[repeat(3,minmax(0,1fr))]', className)}>{children}</div>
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
export function MiniPoster({
  a,
  look = 'solid',
  note,
  to,
  onOpen
}: {
  a: PosterShift
  look?: 'solid' | 'outline' | 'past'
  /** The last line; the spots by default. */
  note?: string
  to: string
  /** Opens the shift in place (FlyerSheet) instead of going to its page. */
  onOpen?: (opener: HTMLElement) => void
}): React.JSX.Element {
  const inside = (
    <>
      <span
        className={cn(
          'block px-2 pt-1.5 pb-2 text-left max-lg:px-1.5',
          look === 'solid' && 'c-paper',
          look === 'outline' && 'border-2 border-[var(--p)] bg-background text-foreground',
          look === 'past' && 'bg-muted'
        )}
      >
        <span className="flex items-center gap-1.5 text-2xs tabular-nums">
          {look === 'past' && <span className="size-2.5 rounded-full bg-[var(--p)]" />}
          {fmtTime(a.startAt)}
        </span>
        <span className="line-clamp-3 text-sm leading-tight font-semibold [overflow-wrap:anywhere] group-hover:underline max-lg:text-xs">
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
    'data-poster': a.type,
    'data-mini': true,
    title: a.title,
    className: 'group c-poster block w-full rounded-[0.625rem] transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]'
  }
  return onOpen ? (
    <button type="button" {...shared} onClick={(e) => onOpen(e.currentTarget)}>{inside}</button>
  ) : (
    <Link to={to} {...shared}>{inside}</Link>
  )
}

// ---------- Time ----------

/** The calendar: seven columns, a hairline above each week, a large number for each day. Starts on any day. */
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
        <ol key={w} className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-x-2 border-t lg:gap-x-3">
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
  return (
    <div
      role="group"
      aria-label="Pick a day"
      className="grid grid-cols-[repeat(var(--days),minmax(0,1fr))] max-lg:grid-cols-[repeat(21,minmax(0,1fr))]"
      style={{ '--days': days } as React.CSSProperties}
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
              'flex min-h-[4.75rem] min-w-0 flex-col items-center rounded-xl pb-1.5 text-muted-foreground max-lg:nth-[n+22]:hidden',
              has.length > 0 && 'text-foreground hover:bg-accent',
              sel && 'bg-primary text-primary-foreground hover:bg-primary'
            )}
          >
            <span className="h-5 pt-1 text-2xs leading-4 font-semibold whitespace-nowrap">
              {i === 0 || d.getDate() === 1 ? month(k) : ''}
            </span>
            <span className="text-2xs">{weekday(k).slice(0, 2)}</span>
            <span className={cn('text-base tabular-nums', has.length > 0 && 'font-bold')}>{d.getDate()}</span>
            <span className="mt-1 flex w-full max-w-12 flex-1 flex-col items-center gap-[3px]">
              {has.slice(0, 3).map((s, j) => (
                <span key={j} data-poster={s.type} className="block h-2 w-4/5 rounded-full bg-[var(--p)]" />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
