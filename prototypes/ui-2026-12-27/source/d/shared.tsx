// PROTOTYPE variant D: every shared piece. Read LANGUAGE.md before using them.
/* eslint-disable react-refresh/only-export-components */
import { useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Check, ChevronDown } from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { hoursText } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { hoursBetween } from '@shared/time'
import type { Activity, ActivityType, SessionUser } from '@shared/types'

// ---------- Rooms ----------

/** The hue of each activity type's tint in lib/activity-style.ts. */
const HUE: Record<ActivityType, number> = {
  'Food Bank': 42,
  Tutoring: 274,
  Environmental: 154,
  'Animal Care': 76,
  'Senior Care': 320,
  Fundraising: 7,
  'Event Support': 238,
  Health: 207
}

/** For an element with className="d-room": it takes the type's colour, and tokens inside it follow. */
export const room = (type: ActivityType): CSSProperties => ({ '--hue': HUE[type], '--tone': 1 }) as CSSProperties

/** Turns the whole window into the type's room while the screen is up. No type: the plain list page. */
export function useRoom(type?: ActivityType): void {
  useLayoutEffect(() => {
    if (!type) return
    const s = document.documentElement.style
    s.setProperty('--hue', String(HUE[type]))
    s.setProperty('--tone', '1')
    return () => {
      s.removeProperty('--hue')
      s.removeProperty('--tone')
    }
  }, [type])
}

// ---------- Tally: every quantity is strokes ----------

const X = [14, 36, 58, 80]
const TOP = [12, 4, 10, 2]

/**
 * A quantity drawn as the Turnout mark's strokes in fives: thick = filled, thin = still open. Part strokes are part hours.
 * As a <Say art>, it fills its column. In a line of text, pass `small` and a height ("h-7").
 * `mine`: the last filled stroke is the reader's own. `next`: the first open one is offered to them.
 */
export function Tally({
  filled,
  total,
  label,
  mine = false,
  next = false,
  small = false,
  max = 40,
  className
}: {
  filled: number
  total: number
  /** The same fact in words. '' when the words are already beside it. */
  label: string
  mine?: boolean
  next?: boolean
  small?: boolean
  /** Above this many, each stroke stands for more than one. */
  max?: number
  className?: string
}): React.JSX.Element {
  const unit = total > max ? total / max : 1
  const n = Math.max(1, Math.ceil(total / unit))
  const f = filled / unit
  const last = Math.ceil(f) - 1
  const groups = Math.ceil(n / 5)
  const cols = small ? groups : groups <= 2 ? groups : groups <= 6 ? 2 : 3
  const rows = Math.ceil(groups / cols)
  const width = (k: number): number => (k === 5 ? 94 : 28 + (k - 1) * 22)
  const w = rows > 1 ? cols * 116 - 22 : (groups - 1) * 116 + width(n - (groups - 1) * 5)
  const thin = small ? 6 : 3
  return (
    <svg
      viewBox={`0 0 ${w} ${rows * 124 - 24}`}
      className={cn('block shrink-0 overflow-visible', small ? 'w-auto' : 'h-auto max-h-[44vh] w-full', className)}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {Array.from({ length: groups }, (_, g) => {
        const count = Math.min(5, n - g * 5)
        // The crossing stroke: under the others while it's open, over them in its own channel once it's drawn.
        const order = count === 5 && f <= g * 5 + 4 ? [4, 0, 1, 2, 3] : [0, 1, 2, 3, 4].slice(0, count)
        return (
          <g key={g} transform={`translate(${(g % cols) * 116} ${Math.floor(g / cols) * 124})`} strokeLinecap="round">
            {order.map((i) => {
              const k = g * 5 + i
              const cross = i === 4
              const [x1, y1, x2, y2] = cross ? [2, 72, 92, 28] : [X[i]!, TOP[i]!, X[i]!, 94]
              const part = Math.max(0, Math.min(1, f - k))
              const ex = x1 + (x2 - x1) * part
              const ey = y1 + (y2 - y1) * part
              const own = mine && k === last
              const offer = next && k === Math.floor(f)
              const at = { x1, y1, x2, y2 }
              return (
                <g key={i}>
                  {part < 1 && !offer && <line {...at} stroke="var(--slot-open)" strokeWidth={thin} opacity={cross ? 0.35 : undefined} />}
                  {offer && <line {...at} stroke="var(--primary)" strokeWidth={13} />}
                  {offer && !small && <line {...at} stroke="var(--background)" strokeWidth={8} />}
                  {part > 0 && cross && <line {...at} x2={ex} y2={ey} stroke="var(--background)" strokeWidth={22} />}
                  {part > 0 && (
                    <line
                      key={part}
                      {...at}
                      x2={ex}
                      y2={ey}
                      stroke={own || (cross && !mine && !next) ? 'var(--primary)' : 'currentColor'}
                      strokeWidth={13}
                      className="d-stroke"
                      style={cross ? ({ '--d-from': '0 1' } as CSSProperties) : undefined}
                    />
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

// ---------- Buttons ----------

/** The one large action. One per screen. */
export function Big({ className, ...props }: ComponentProps<typeof Button>): React.JSX.Element {
  return <Button {...props} className={cn('d-big', className)} />
}

/** Everything else someone could do here. */
export function Quiet({ className, ...props }: ComponentProps<typeof Button>): React.JSX.Element {
  return <Button variant="ghost" {...props} className={cn('d-quiet', className)} />
}

// ---------- Stage: a screen that asks for one thing ----------

const PAD = 'px-[clamp(2rem,6.4vw,6rem)] max-lg:px-9'

/** The frame of a task screen: a quiet top line, then a <Say>. */
export function Stage({ top, peek, children }: { top?: ReactNode; peek?: ReactNode; children: ReactNode }): React.JSX.Element {
  return (
    <div className="flex min-h-full">
      <div className={cn('flex min-w-0 flex-1 flex-col pt-7 pb-[4.5rem] [@media(max-height:700px)]:pt-4', PAD)}>
        <div className="flex min-h-11 items-center justify-between gap-6">{top}</div>
        {children}
      </div>
      {peek}
    </div>
  )
}

/** One sentence, what it's about, and a row of actions that stays in the same place on every stage. */
export function Say({
  title,
  lead,
  art,
  children,
  actions
}: {
  title: ReactNode
  lead?: ReactNode
  /** The picture on the right: a <Tally> of the quantity this screen is about. */
  art?: ReactNode
  /** The answer: a figure, choices, a short list, a line or two of text. */
  children?: ReactNode
  /** <Big> first, then <Quiet>s. */
  actions: ReactNode
}): React.JSX.Element {
  const h1 = useRef<HTMLHeadingElement>(null)
  // A new thing on the stage is announced by its heading.
  useLayoutEffect(() => {
    const heading = h1.current
    if (!heading) return
    const main = heading.closest('main')
    if (main) main.scrollTop = 0
    heading.focus({ preventScroll: true })
  }, [])
  useLayoutEffect(() => {
    const heading = h1.current
    if (heading) heading.classList.toggle('d-long', (heading.textContent?.length ?? 0) > 65)
  }, [title])
  return (
    <>
      <div className={cn('d-in grid flex-1 grid-cols-1 items-center gap-x-[5vw] py-6 max-lg:gap-x-7 [@media(max-height:700px)]:py-3', art && 'grid-cols-[minmax(0,1fr)_clamp(11rem,25vw,22rem)] max-lg:has-[>svg]:grid-cols-[minmax(0,1fr)_20vw]')}>
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h1 ref={h1} tabIndex={-1} className="d-say outline-none">
            {title}
          </h1>
          {lead && <div className="d-lead mt-5 [@media(max-height:700px)]:mt-3">{lead}</div>}
          {children && <div className="mt-9 [@media(max-height:700px)]:mt-5">{children}</div>}
        </div>
        {art}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">{actions}</div>
    </>
  )
}

// ---------- Queue: several things, one at a time ----------

export interface Step {
  key: string
  /** Colours the room. */
  type?: ActivityType
  /** How the list of everything names it: "Log hours for Food Pantry Sort". */
  name: string
  /** Renders a <Say>. Call next('Sent 3 hours') when it's done, or next() to move on. */
  body: (next: (said?: string) => void) => ReactNode
}

/** A step deeper than the room in front, so its edge shows even when both are the same colour. */
const peekRoom = (s: Step): CSSProperties => ({ ...(s.type && room(s.type)), '--tone': 1.5 }) as CSSProperties

// shortcut: remembers one place for the whole session, so Back from a shift returns to the same step.
let place = ''
const remember = (key: string): void => {
  place = key
}

export function Queue({ steps, end, extra }: { steps: Step[]; end: ReactNode; extra?: ReactNode }): React.JSX.Element {
  const [list] = useState(steps) // frozen, so the count never jumps while someone works through it
  const [at, setAt] = useState(() => Math.max(0, list.findIndex((s) => s.key === place)))
  const [said, setSaid] = useState('')
  const [done, setDone] = useState<Set<string>>(() => new Set())
  const go = (i: number, words = ''): void => {
    remember(list[i]?.key ?? '')
    setAt(i)
    setSaid(words)
  }
  const step = list[at]
  const after = list.slice(at + 1).filter((s) => !done.has(s.key))
  const advance = (words = ''): void => {
    // A successful mutation supplies a receipt. Skipped items stay available in the menu.
    if (words && step) setDone((prev) => new Set(prev).add(step.key))
    go(after.length ? list.indexOf(after[0]!) : list.length, words)
  }
  useRoom(step?.type)
  return (
    <Stage
      top={
        <>
          <div className="flex min-w-0 items-center gap-4">
            {list.length > 0 && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger className="-ml-3 flex h-11 shrink-0 items-center gap-3 rounded-full px-3 text-base hover:bg-secondary">
                  <Tally filled={at} total={list.length} next={!!step} label="" small className="h-6" max={10} />
                  {step ? `${at + 1} of ${list.length}` : 'Your list'}
                  <span className="sr-only">, see everything in this list</span>
                  <ChevronDown className="size-4" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-96 max-w-lg min-w-80 [overflow-wrap:anywhere]">
                  {list.map((s, i) => (
                    <DropdownMenuItem key={s.key} disabled={done.has(s.key)} onSelect={() => go(i)} aria-current={i === at ? 'step' : undefined} className="py-2.5 text-base aria-[current=step]:font-medium">
                      {done.has(s.key) && <><Check aria-hidden /><span className="sr-only">Done</span></>}
                      {s.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <p role="status" className="min-w-0 text-sm text-text-2 [overflow-wrap:anywhere]">
              {said}
            </p>
          </div>
          {extra}
        </>
      }
      peek={
        after.length > 0 && (
          <div className="sticky top-0 flex h-svh shrink-0" data-print-hide>
            {/* The next room, already in sight. */}
            <button
              type="button"
              onClick={() => advance()}
              style={peekRoom(after[0]!)}
              className="d-room flex w-13 items-center justify-start rounded-l-3xl shadow-[-1px_0_0_var(--border)] pt-8 pr-5 pb-24 text-sm [text-orientation:sideways] [writing-mode:vertical-rl] hover:underline focus-visible:-outline-offset-4"
            >
              <span className="max-h-full truncate">
                Next: {after[0]!.name}
              </span>
            </button>
            {after.slice(1, 3).map((s) => (
              <span key={s.key} style={peekRoom(s)} className="d-room -ml-5 w-9 rounded-l-3xl shadow-[-1px_0_0_var(--border)]" aria-hidden />
            ))}
          </div>
        )
      }
    >
      <div key={step?.key ?? 'end'} className="flex flex-1 flex-col">
        {step ? step.body(advance) : end}
      </div>
    </Stage>
  )
}

// ---------- Page: a plain screen for looking things up ----------

export function Page({
  title,
  lead,
  action,
  children
}: {
  title: string
  lead?: ReactNode
  /** One <Button size="lg">, if the page has something to start. */
  action?: ReactNode
  children: ReactNode
}): React.JSX.Element {
  usePageTitle(title)
  return (
    <div className={cn('max-w-[78rem] pt-10 pb-24 [overflow-wrap:anywhere] [@media(max-height:700px)]:pt-7', PAD)}>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 tabIndex={-1} className="d-title outline-none">
            {title}
          </h1>
          {lead && <p className="d-lead mt-2">{lead}</p>}
        </div>
        {action && <div className="shrink-0 pt-1">{action}</div>}
      </div>
      <div className="mt-9">{children}</div>
    </div>
  )
}

/** A band: one shift in a list, already in the colour of the room it opens. The whole band is the link. */
export function Band({
  type,
  to,
  state,
  side,
  title,
  detail,
  end
}: {
  type: ActivityType
  to: string
  state?: unknown
  /** The large part at the left, usually <DayBlock>. */
  side: ReactNode
  title: string
  detail: ReactNode
  /** A Tally or a status in words, at the right. */
  end?: ReactNode
}): React.JSX.Element {
  return (
    <div
      style={room(type)}
      className="d-room group relative flex items-center gap-6 rounded-3xl py-4 pr-6 pl-7 max-lg:gap-4 max-lg:px-5 max-lg:py-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring"
    >
      {side}
      <div className="min-w-0 flex-1">
        <Link to={to} state={state} className="text-xl font-medium outline-none group-hover:underline after:absolute after:inset-0 after:rounded-3xl">
          {title}
        </Link>
        <div className="mt-0.5 text-base text-text-2">{detail}</div>
      </div>
      {end && <div className="flex shrink-0 flex-col items-end gap-1.5 text-sm text-text-2">{end}</div>}
    </div>
  )
}

/** Weekday, day and month, for a Band. */
export function DayBlock({ stamp }: { stamp: string }): React.JSX.Element {
  const d = new Date(stamp.length === 10 ? `${stamp}T00:00` : stamp)
  const part = (o: Intl.DateTimeFormatOptions): string => d.toLocaleDateString('en-US', o)
  return (
    <div className="w-16 shrink-0 leading-tight">
      <span className="block text-sm text-text-2">{part({ weekday: 'short' })}</span>
      <span className="block text-3xl font-medium tabular-nums">{d.getDate()}</span>
      <span className="block text-sm text-text-2">{part({ month: 'short' })}</span>
    </div>
  )
}

const LONG = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
/** "Saturday, January 2" */
export const longDay = (stamp: string): string => LONG.format(new Date(stamp.length === 10 ? `${stamp}T00:00` : stamp))
/** "30 minutes", "1.5 hours" */
export const span = (h: number): string => (h < 1 ? `${Math.round(h * 60)} minutes` : hoursText(h))
export const firstName = (name: string): string => name.split(/\s+/)[0]!
/** Length of a shift in hours. */
export const lengthOf = (a: Pick<Activity, 'startAt' | 'endAt'>): number => hoursBetween(a.startAt, a.endAt)

// ---------- Choosing ----------

/** A select that reads as a word in a sentence. */
export function Blank({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }): React.JSX.Element {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="d-blank">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map(([v, text]) => (
          <SelectItem key={v} value={v} className="py-2 text-base">
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** A choice as a large pill. `radio`: only one can be on. */
export function Choice({ on, onPick, radio, style, className, children }: { on: boolean; onPick: () => void; radio?: string; style?: CSSProperties; className?: string; children: ReactNode }): React.JSX.Element {
  return (
    <label
      style={style}
      className={cn(
        'flex h-14 cursor-pointer items-center rounded-full px-6 text-lg font-medium ring-foreground transition-transform duration-feedback ease-snappy ring-inset hover:ring-2 has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring motion-safe:active:scale-[0.97]',
        !style && 'bg-secondary',
        className
      )}
    >
      <input type={radio ? 'radio' : 'checkbox'} name={radio} checked={on} onChange={onPick} className="sr-only" />
      {children}
    </label>
  )
}

// ---------- Screens without the rail ----------

/** Screens without the rail: sign-up, sign-in, first-run setup. */
export function Doorway({ step, of, right, children }: { step?: number; of?: number; right?: ReactNode; children: ReactNode }): React.JSX.Element {
  const { org, example } = useSession()
  return (
    <main className="h-svh overflow-y-auto">
      <Stage
        top={
          <>
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark size={34} />
              <p className="min-w-0 leading-tight">
                <span className="block text-base font-medium">Turnout</span>
                <span className="block truncate text-sm text-text-2">
                  {org}
                  {example && ', example data'}
                </span>
              </p>
              {of !== undefined && step !== undefined && (
                <span className="ml-6 flex items-center gap-3 text-base">
                  <Tally filled={step} total={of} next small label="" className="h-6" /> {step + 1} of {of}
                </span>
              )}
            </div>
            {right}
          </>
        }
      >
        {children}
      </Stage>
    </main>
  )
}

/** Signs someone in and opens their home. */
export function useLanding(): (u: SessionUser) => void {
  const { setUser } = useSession()
  const navigate = useNavigate()
  return (u) => {
    setUser(u)
    navigate(u.role === 'admin' ? '/admin' : '/dashboard', { replace: true, state: { welcome: true } })
  }
}
