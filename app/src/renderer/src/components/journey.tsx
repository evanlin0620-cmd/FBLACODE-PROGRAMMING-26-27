/**
 * The volunteer home's journey (direction "The journey", chosen 2026-11-28 from prototypes/journey.html):
 * a status line, the journey rail (Signed up → Shift done → Hours logged → Approved), the shift deck you can flick,
 * the shift sheet you can drag away, and hours drawn as tally marks with the season's weeks beneath.
 * Gestures use the spring in lib/spring.ts, so anything moving can be grabbed and reversed mid-flight.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CalendarButton, TypeMark } from '@/components/activity'
import { Slots, SpotsRow } from '@/components/slots'
import { CountUp } from '@/components/count-up'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtDay, fmtHours, fmtRange, spotsLabel } from '@/lib/format'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import { cn } from '@/lib/utils'
import { hoursBetween } from '@shared/time'
import type { Activity, ActivityType, HourLog, LoggableShift } from '@shared/types'

// ---------- Countdown ----------

/** "1 d 14:39:57" until a stamp, ticking once a second. */
function useCountdown(stamp: string): string {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor((new Date(stamp).getTime() - now) / 1000))
  const d = Math.floor(s / 86400)
  const hms = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return d ? `${d} d ${hms}` : hms
}

function Countdown({ stamp }: { stamp: string }): React.JSX.Element {
  // Ticking text is hidden from screen readers; the date beside it says the same thing once.
  return (
    <span className="font-mono text-foreground tabular-nums" aria-hidden>
      {useCountdown(stamp)}
    </span>
  )
}

/** "in 6 days" or "tomorrow" by calendar day; under a day away it becomes the ticking countdown. */
export function When({ stamp }: { stamp: string }): React.JSX.Element {
  const start = new Date(stamp)
  const now = new Date()
  if (start.getTime() - now.getTime() < 86_400_000)
    return (
      <>
        in <Countdown stamp={stamp} />
      </>
    )
  const days = Math.round(
    (new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime() -
      new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
      86_400_000
  )
  return <>{days === 1 ? 'tomorrow' : `in ${days} days`}</>
}

// ---------- Status line ----------

/** Where things stand in one plain line, read before anything else: what's next, how far along, what needs doing. */
export function StateLine({
  next,
  approved,
  goal,
  toLog
}: {
  next?: Activity
  approved: number
  goal: number
  toLog: number
}): React.JSX.Element {
  return (
    <p className="text-[15px] text-text-2 tabular-nums">
      {next ? (
        <>
          Next: <span className="text-foreground">{next.title}</span> <When stamp={next.startAt} />
          <span className="sr-only"> on {fmtDay(next.startAt)}</span>
        </>
      ) : (
        'No shifts coming up'
      )}
      <span aria-hidden> · </span>
      <span className="text-foreground">{fmtHours(approved)}</span> of {fmtHours(goal)} hours
      approved
      {toLog > 0 && (
        <>
          <span aria-hidden> · </span>
          <span className="text-foreground">{toLog}</span> {toLog === 1 ? 'shift' : 'shifts'} to log
        </>
      )}
    </p>
  )
}

// ---------- 1. Journey rail ----------

interface Chip {
  key: string
  title: string
  type: ActivityType
  when: string
  hours: number
  action?: React.ReactNode
  /** A small mark that always fits beside the title (the approved check); badges and buttons wrap below it when narrow. */
  inline?: boolean
}

// Where each chip last sat, in page coordinates, so a chip that changes stage springs from its old spot.
const lastRects = new Map<string, DOMRect>()
if (typeof window !== 'undefined') window.addEventListener('resize', () => lastRects.clear()) // columns move; don't fly from stale spots

function RailChip({ chip }: { chip: Chip }): React.JSX.Element {
  const ref = useRef<HTMLLIElement>(null)
  const springs = useRef<{ x: Spring; y: Spring } | null>(null)

  useLayoutEffect(() => {
    const el = ref.current!
    if (!springs.current) {
      const apply = (): void => {
        el.style.transform = `translate(${springs.current!.x.x}px, ${springs.current!.y.x}px)`
      }
      // Separate X and Y springs, so a diagonal move never desyncs.
      springs.current = { x: new Spring(0, apply, 0.86, 0.5), y: new Spring(0, apply, 0.86, 0.5) }
    }
    const { x, y } = springs.current
    const live = el.getBoundingClientRect()
    const rest = new DOMRect(
      live.x + window.scrollX - x.x,
      live.y + window.scrollY - y.x,
      live.width,
      live.height
    )
    const prev = lastRects.get(chip.key)
    if (prev && (Math.abs(prev.x - rest.x) > 1 || Math.abs(prev.y - rest.y) > 1)) {
      x.set(prev.x - rest.x)
      y.set(prev.y - rest.y)
      x.to(0)
      y.to(0)
    }
    lastRects.set(chip.key, rest)
  })

  return (
    <li
      ref={ref}
      className="relative z-10 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl border bg-card px-3 py-2"
    >
      {/* The type's colour as a dot, like the sidebar's Coming up: the deck below carries the full colour. */}
      <span
        className="size-2 shrink-0 self-start rounded-full mt-1.5"
        style={{ background: TYPE_STYLE[chip.type].tint }}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        {/* Two lines in narrow columns, so the shift's name survives at 960px; one line once there's room. */}
        <span className="line-clamp-2 text-sm break-words xl:block xl:truncate" title={chip.title}>
          {chip.title}
        </span>
        <span className="block truncate font-mono text-xs text-muted-foreground tabular-nums">
          {chip.when} · {fmtHours(chip.hours)} h
        </span>
      </span>
      {chip.action &&
        (chip.inline ? (
          chip.action
        ) : (
          // Under the title below 1280px, so a narrow column never hides the shift's name behind its button.
          <span className="basis-full pl-4 xl:basis-auto xl:pl-0">{chip.action}</span>
        ))}
    </li>
  )
}

const Badge = ({
  tone,
  children
}: {
  tone: 'wait' | 'ok'
  children: React.ReactNode
}): React.JSX.Element => (
  <span
    className={cn(
      'shrink-0 whitespace-nowrap text-xs',
      tone === 'wait'
        ? 'rounded-full bg-warning-bg px-2 py-0.5 text-warning'
        : 'text-muted-foreground'
    )}
  >
    {children}
  </span>
)

export function JourneyRail({
  upcoming,
  toLog,
  logs
}: {
  upcoming: Activity[]
  toLog: LoggableShift[]
  logs: HourLog[]
}): React.JSX.Element {
  const columns: { label: string; hint: string; chips: Chip[]; more: string; empty: string }[] = [
    {
      label: 'Signed up',
      hint: 'Spots held for you',
      more: '/shifts',
      empty: 'No spots held',
      chips: upcoming.map((a) => ({
        key: `a${a.id}`,
        title: a.title,
        type: a.type,
        when: fmtDay(a.startAt),
        hours: hoursBetween(a.startAt, a.endAt),
        action:
          a.mySignup === 'waitlisted' ? (
            <Badge tone="wait">Waitlist #{a.myWaitlistPosition ?? '?'}</Badge>
          ) : undefined
      }))
    },
    {
      label: 'Shift done',
      hint: 'Log the hours you served',
      more: '/hours',
      empty: 'None to log',
      chips: toLog.map((s) => ({
        key: `a${s.activityId}`,
        title: s.title,
        type: s.type,
        when: fmtDay(s.startAt),
        hours: s.maxHours,
        action: (
          <Button size="xs" variant="outline" asChild>
            <Link to={`/hours?shift=${s.activityId}`} aria-label={`Log hours for ${s.title}`}>
              Log {fmtHours(s.maxHours)} h
            </Link>
          </Button>
        )
      }))
    },
    {
      label: 'Hours logged',
      hint: 'Waiting for a coordinator',
      more: '/hours',
      empty: 'None waiting',
      chips: logs
        .filter((l) => l.status === 'pending')
        .map((l) => ({
          key: `a${l.activityId}`,
          title: l.activityTitle,
          type: l.activityType,
          when: fmtDay(l.date),
          hours: l.hours,
          action: <Badge tone="wait">Pending</Badge>
        }))
    },
    {
      label: 'Approved',
      hint: 'Counted on your certificate',
      more: '/hours',
      empty: 'None approved yet',
      chips: logs
        .filter((l) => l.status === 'approved')
        .map((l) => ({
          key: `a${l.activityId}`,
          title: l.activityTitle,
          type: l.activityType,
          when: fmtDay(l.date),
          hours: l.hours,
          inline: true,
          action: (
            <span className="shrink-0 text-success-fg">
              <Check className="size-4" aria-hidden />
              <span className="sr-only">Approved</span>
            </span>
          )
        }))
    }
  ]

  return (
    <section aria-labelledby="journey-title" className="rounded-2xl border bg-card/60 p-4">
      <h2 id="journey-title" className="sr-only">
        Your volunteer journey
      </h2>
      <ol className="grid grid-cols-4 gap-3">
        {columns.map((col) => (
          <li key={col.label} className="flex min-w-0 flex-col">
            <div className="mb-1 flex items-baseline gap-2 px-1">
              <h3 className="truncate text-[15px] font-medium">{col.label}</h3>
              <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                {col.chips.length}
                <span className="sr-only"> {col.chips.length === 1 ? 'shift' : 'shifts'}</span>
              </span>
            </div>
            <p className="mb-2 truncate px-1 text-xs text-muted-foreground">{col.hint}</p>
            <ul className="flex min-h-32 flex-1 flex-col gap-2 rounded-xl bg-muted/60 p-2">
              {col.chips.slice(0, 3).map((c) => (
                <RailChip key={c.key} chip={c} />
              ))}
              {col.chips.length > 3 && (
                <li className="px-1">
                  <Link to={col.more} className="text-xs text-text-2 hover:text-foreground">
                    +{col.chips.length - 3} more
                  </Link>
                </li>
              )}
              {col.chips.length === 0 && (
                <li className="grid flex-1 place-items-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  {col.empty}
                </li>
              )}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}

// ---------- 2. Shift deck ----------

const CARD = 280
const GAP = 16
const STEP = CARD + GAP

export function ShiftDeck({
  shifts,
  onOpen
}: {
  shifts: Activity[]
  onOpen: (a: Activity, from: HTMLElement) => void
}): React.JSX.Element {
  const track = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [inner, setInner] = useState(CARD)
  const spring = useRef<Spring | null>(null)
  const drag = useRef({
    active: false,
    startX: 0,
    startPos: 0,
    moved: false,
    vel: velocityTracker()
  })
  // The last card lines up with the right edge, so the deck never ends on empty space.
  const maxScroll = Math.max(0, shifts.length * STEP - GAP - inner)
  const maxIndex = Math.ceil(maxScroll / STEP)
  const at = Math.min(index * STEP, maxScroll)

  useEffect(() => {
    spring.current = new Spring(0, (x) => {
      if (track.current) track.current.style.transform = `translateX(${x}px)`
    })
    const ro = new ResizeObserver(
      () => viewport.current && setInner(viewport.current.clientWidth - 40)
    )
    ro.observe(viewport.current!)
    return () => {
      spring.current?.stop()
      ro.disconnect()
    }
  }, [])

  const goTo = useCallback(
    (i: number, velocity?: number) => {
      const clamped = Math.max(0, Math.min(maxIndex, i))
      setIndex(clamped)
      // A flick carries momentum, so it may overshoot a little; a key press settles without bounce.
      spring.current!.to(-Math.min(clamped * STEP, maxScroll), {
        velocity,
        damping: velocity ? 0.8 : 1,
        response: 0.4
      })
    },
    [maxIndex, maxScroll]
  )

  const onPointerDown = (e: React.PointerEvent): void => {
    if (e.button !== 0) return
    const d = drag.current
    d.active = true
    d.moved = false
    d.startX = e.clientX
    d.startPos = spring.current!.x // grab it where it is on screen, even mid-flight
    spring.current!.stop()
    d.vel.reset()
    d.vel.add(spring.current!.x)
  }
  const onPointerMove = (e: React.PointerEvent): void => {
    const d = drag.current
    if (!d.active) return
    const dx = e.clientX - d.startX
    if (!d.moved && Math.abs(dx) > 8) {
      d.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
      viewport.current!.dataset.dragging = '' // the cards lift while held
    }
    if (!d.moved) return
    let x = d.startPos + dx
    if (x > 0) x = rubberband(x, CARD)
    if (x < -maxScroll) x = -maxScroll - rubberband(-maxScroll - x, CARD)
    spring.current!.set(x)
    d.vel.add(x)
  }
  const onPointerUp = (): void => {
    const d = drag.current
    if (!d.active) return
    d.active = false
    if (!d.moved) return
    delete viewport.current!.dataset.dragging
    const v = d.vel.get()
    goTo(Math.round(-(spring.current!.x + project(v)) / STEP), v)
    setTimeout(() => (d.moved = false), 0) // swallow only the click that ends the drag
  }

  return (
    <section
      aria-labelledby="deck-title"
      className="flex min-w-0 flex-col rounded-2xl border bg-card p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <h2 id="deck-title" className="text-[15px] font-medium">
          Coming up
        </h2>
        <div className="ml-auto flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous shift"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next shift"
            disabled={index >= maxIndex}
            onClick={() => goTo(index + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div
        ref={viewport}
        role="group"
        aria-roledescription="carousel"
        aria-label={`Your upcoming shifts, ${shifts.length} in all. Drag or use the arrow keys`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') goTo(index + 1)
          if (e.key === 'ArrowLeft') goTo(index - 1)
        }}
        className="group/deck -mx-5 -my-2 cursor-grab touch-pan-y overflow-hidden px-5 py-3 select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div ref={track} className="flex items-start" style={{ gap: GAP }}>
          {shifts.map((a, i) => (
            <DeckCard
              key={a.id}
              a={a}
              next={i === 0}
              onOpen={(el) => !drag.current.moved && onOpen(a, el)}
              onFocus={() => {
                // Tabbing to a hidden card: undo the browser's own scroll and bring the card in with the spring.
                viewport.current!.scrollLeft = 0
                if (i * STEP < at || i * STEP + CARD > at + inner) goTo(i)
              }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function DeckCard({
  a,
  next,
  onOpen,
  onFocus
}: {
  a: Activity
  next: boolean
  onOpen: (el: HTMLElement) => void
  onFocus: () => void
}): React.JSX.Element {
  const { tint } = TYPE_STYLE[a.type]
  const d = new Date(a.startAt)
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      onFocus={onFocus}
      aria-label={`${a.title}, ${fmtDay(a.startAt)}, ${fmtRange(a.startAt, a.endAt)}. ${a.mySignup === 'waitlisted' ? `Waitlist number ${a.myWaitlistPosition ?? ''}` : 'Spot confirmed'}. Show details`}
      // No dimming for cards out of view: their text must stay readable, and the edge cut already says there's more.
      className={cn(
        'flex shrink-0 flex-col overflow-hidden rounded-2xl border bg-background text-left transition-[border-color,scale,translate,box-shadow] duration-300 ease-snappy outline-none group-data-[dragging]/deck:-translate-y-1 group-data-[dragging]/deck:shadow-[0_14px_28px_-14px_rgb(0_0_0/0.55)] hover:border-foreground/15 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]'
      )}
      style={{ width: CARD }}
    >
      <div
        className="flex h-20 w-full items-end justify-between p-3 text-white"
        style={{ background: tint }}
      >
        <span className="text-xs font-medium">{a.type}</span>
        <span className="text-right leading-none">
          <span className="block text-3xl font-medium tabular-nums">{d.getDate()}</span>
          <span className="mt-1 block text-xs">
            {d.toLocaleDateString('en-US', { weekday: 'short' })}
          </span>
        </span>
      </div>
      <div className="w-full space-y-2 p-4">
        <p className="text-base leading-tight font-medium">{a.title}</p>
        <p className="flex items-center gap-1.5 text-xs text-text-2 tabular-nums">
          <Clock className="size-3.5 shrink-0" aria-hidden /> {fmtDay(a.startAt)} ·{' '}
          {fmtRange(a.startAt, a.endAt)}
        </p>
        <p className="flex items-center gap-1.5 truncate text-xs text-text-2">
          <MapPin className="size-3.5 shrink-0" aria-hidden />{' '}
          <span className="truncate">{a.location}</span>
        </p>
        {next && (
          <p className="flex items-baseline justify-between rounded-lg bg-muted px-3 py-1.5 text-xs text-text-2">
            Starts
            {/* Days away reads as "in 6 days"; only the last 24 hours tick, so a shift next week doesn't feel urgent. */}
            <span className="text-sm text-foreground">
              <When stamp={a.startAt} />
            </span>
          </p>
        )}
        <div className="flex items-center justify-between gap-2 pt-1">
          <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)} />
          {a.mySignup === 'waitlisted' ? (
            <Badge tone="wait">Waitlist #{a.myWaitlistPosition ?? '?'}</Badge>
          ) : (
            <Badge tone="ok">Confirmed</Badge>
          )}
        </div>
      </div>
    </button>
  )
}

// ---------- Shift sheet ----------

/** Rises from the bottom; drag it down, press Escape or click outside to put it away. */
export function ShiftSheet({
  activity,
  onClose
}: {
  activity: Activity | null
  onClose: () => void
}): React.JSX.Element | null {
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const spring = useRef<Spring | null>(null)
  const drag = useRef({ active: false, startY: 0, startPos: 0, vel: velocityTracker() })
  const closing = useRef(false)
  // The sheet stays up while it animates away after the parent clears `activity`, so it keeps its own copy.
  const [shown, setShown] = useState<Activity | null>(null)
  if (activity && activity !== shown) setShown(activity)
  // The parent passes a new onClose each render; keep close() stable so a re-render never restarts the open animation.
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  const height = (): number => panel.current?.offsetHeight ?? 480

  const close = useCallback((velocity?: number) => {
    if (!spring.current || closing.current) return
    closing.current = true
    spring.current.to(height() + 24, {
      velocity,
      onRest: () => {
        closing.current = false
        setShown(null)
        onCloseRef.current()
      }
    })
  }, [])

  useLayoutEffect(() => {
    if (!shown || !panel.current) return
    const apply = (y: number): void => {
      if (!panel.current || !scrim.current) return
      panel.current.style.transform = `translateY(${y}px)`
      scrim.current.style.opacity = String(Math.max(0, 1 - y / height()) * 0.55)
    }
    spring.current = new Spring(height() + 24, apply, 0.8, 0.3) // Apple's sheet: damping 0.8, response 0.3
    spring.current.to(0, { damping: 1 })
    panel.current.focus()
    // Modal: the app behind can't be reached by keyboard or screen reader while the sheet is up.
    const root = document.getElementById('root')
    if (root) root.inert = true
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      spring.current?.stop()
      if (root) root.inert = false
    }
  }, [shown, close])

  if (!shown) return null

  const onPointerDown = (e: React.PointerEvent): void => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('a, button')) return
    const d = drag.current
    d.active = true
    d.startY = e.clientY
    d.startPos = spring.current!.x
    spring.current!.stop()
    closing.current = false
    d.vel.reset()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent): void => {
    const d = drag.current
    if (!d.active) return
    let y = d.startPos + e.clientY - d.startY
    if (y < 0) y = -rubberband(-y, height()) // pulling up past the top resists
    spring.current!.set(y)
    d.vel.add(y)
  }
  const onPointerUp = (): void => {
    const d = drag.current
    if (!d.active) return
    d.active = false
    const v = d.vel.get()
    // Decide from where the flick is going, not where the pointer let go.
    if (spring.current!.x + project(v, 0.99) > height() / 2) close(v)
    else spring.current!.to(0, { velocity: v, damping: 0.8, response: 0.3 })
  }

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        ref={scrim}
        className="absolute inset-0 bg-black opacity-0"
        onClick={() => close()}
        aria-hidden
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[90vh] w-full max-w-[560px] touch-none overflow-y-auto rounded-t-3xl border border-b-0 bg-card text-foreground shadow-[0_-12px_40px_rgb(0_0_0/0.35)] outline-none"
        style={{ transform: 'translateY(100%)' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="flex justify-center pt-2.5 pb-1" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-track" />
        </div>
        <div className="flex items-start gap-3 px-6 pt-3">
          <TypeMark type={shown.type} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-text-2">{shown.type}</p>
            <h2 id="sheet-title" className="text-xl leading-tight font-medium">
              {shown.title}
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label="Close"
            onClick={() => close()}
          >
            <X />
          </Button>
        </div>
        <dl className="mx-6 mt-5 divide-y rounded-xl border text-sm">
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-muted-foreground">When</dt>
            <dd className="text-right tabular-nums">
              {fmtDay(shown.startAt)} · {fmtRange(shown.startAt, shown.endAt)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-muted-foreground">Where</dt>
            <dd className="truncate text-right">{shown.location}</dd>
          </div>
        </dl>
        <WhoIsGoing a={shown} />
        <div className="flex flex-wrap gap-2 px-6 pt-5 pb-7">
          <CalendarButton activityId={shown.id} size="default" className="flex-1" />
          <Button variant="ghost" asChild>
            <Link to={`/activities/${shown.id}`} onClick={() => close()}>
              Full details <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

/**
 * The shift's sign-up sheet at full size: a tile per spot, "You" on yours, taken spots filled, "Open" on the rest.
 * Volunteers only ever see their own records, so other people's spots carry no names.
 */
function WhoIsGoing({ a }: { a: Activity }): React.JSX.Element {
  const open = Math.max(0, a.capacity - a.confirmed)
  const mine = a.mySignup === 'confirmed'
  const status = mine
    ? 'Your spot is confirmed.'
    : `You’re #${a.myWaitlistPosition ?? '?'} on the waitlist. You’ll get the first spot that opens.`
  if (a.capacity > 40) {
    return (
      <section aria-label="Who's going" className="mx-6 mt-5 space-y-2">
        <SpotsRow confirmed={a.confirmed} capacity={a.capacity} waitlisted={a.waitlisted} />
        <p className={cn('text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
      </section>
    )
  }
  const tiles: ('you' | 'taken' | 'open')[] = [
    ...(mine ? ['you' as const] : []),
    ...Array.from({ length: a.confirmed - (mine ? 1 : 0) }, () => 'taken' as const),
    ...Array.from({ length: open }, () => 'open' as const)
  ]
  return (
    <section aria-labelledby="going-title" className="mx-6 mt-5">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 id="going-title" className="text-sm font-medium">
          Who&rsquo;s going
        </h3>
        <p className="font-mono text-xs text-text-2 tabular-nums">
          {open ? `${open} of ${a.capacity} spots open` : `Full · ${a.capacity} of ${a.capacity}`}
        </p>
      </div>
      <ul
        className="grid grid-cols-[repeat(10,2.75rem)] gap-1.5"
        aria-label={`${a.confirmed} of ${a.capacity} spots taken${mine ? ', one of them yours' : ''}`}
      >
        {tiles.map((t, i) => (
          <li
            key={i}
            aria-hidden
            className={cn(
              'grid size-11 animate-tile place-items-center rounded-md text-xs',
              t === 'you' && 'bg-primary font-medium text-primary-foreground',
              t === 'taken' && 'bg-[var(--slot-filled)] text-background',
              t === 'open' && 'border border-dashed border-input text-muted-foreground'
            )}
            style={{ animationDelay: `${120 + i * 14}ms` }}
          >
            {t === 'you' ? (
              'You'
            ) : t === 'taken' ? (
              <User className="size-3.5 opacity-70" />
            ) : (
              'Open'
            )}
          </li>
        ))}
      </ul>
      <p className={cn('mt-2 text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
    </section>
  )
}

// ---------- 3. Hours tally and the season ----------

type Mark = 'approved' | 'pending' | 'open'

/**
 * Approved hours as tally marks in fives, the gesture the Turnout mark leaves open: four strokes and the fifth across.
 * Big goals scale so the tally never runs past ten groups (each mark is then several hours, and it says so).
 */
export function HoursTally({
  approved,
  pending,
  goal,
  intro,
  season
}: {
  approved: number
  pending: number
  goal: number
  intro: boolean
  season: React.ReactNode
}): React.JSX.Element {
  const unit = goal <= 50 ? 1 : Math.ceil(goal / 50)
  const total = Math.ceil(goal / unit / 5) * 5
  // Whole marks only: 10.5 approved hours draws 10, never 11.
  const a = Math.floor(approved / unit)
  const p = Math.floor((approved + pending) / unit)
  const marks: Mark[] = Array.from({ length: total }, (_, i) =>
    i < a ? 'approved' : i < p ? 'pending' : 'open'
  )
  const groups = Array.from({ length: total / 5 }, (_, g) => marks.slice(g * 5, g * 5 + 5))
  const color = (m: Mark): string =>
    m === 'approved' ? 'var(--primary)' : m === 'pending' ? 'var(--pending-a)' : 'var(--track)'
  // Once per login the approved marks draw in with the pen, in step with the count.
  const draw = (i: number, m: Mark): { className?: string; style?: React.CSSProperties } =>
    intro && m === 'approved'
      ? {
          className: 'animate-tally [stroke-dasharray:1]',
          style: { animationDelay: `${200 + Math.min(i, 24) * 32}ms` }
        }
      : {}
  const left = Math.max(0, goal - approved)

  return (
    <section aria-labelledby="hours-title" className="flex flex-col rounded-2xl border bg-card p-5">
      <h2 id="hours-title" className="text-[15px] font-medium">
        Service hours
      </h2>
      <p className="mt-4 flex items-baseline gap-2">
        <span className="text-[44px] leading-none font-medium tracking-[-0.02em] tabular-nums">
          <CountUp value={approved} format={fmtHours} intro={intro} delay={200} />
        </span>
        <span className="text-sm text-text-2">of {fmtHours(goal)} approved</span>
      </p>
      <div
        className="mt-5 flex flex-wrap gap-x-5 gap-y-3"
        role="img"
        aria-label={`Tally: ${fmtHours(approved)} hours approved, ${fmtHours(pending)} waiting, ${fmtHours(left)} to go${unit > 1 ? `. Each mark is ${unit} hours` : ''}`}
      >
        {groups.map((g, gi) => (
          <svg
            key={gi}
            width="58"
            height="40"
            viewBox="0 0 58 40"
            className="overflow-visible"
            aria-hidden
          >
            {g.slice(0, 4).map((m, i) => (
              <line
                key={i}
                x1={8 + i * 12}
                x2={8 + i * 12}
                y1={4}
                y2={36}
                stroke={color(m)}
                strokeWidth={5}
                strokeLinecap="round"
                pathLength={1}
                {...draw(gi * 5 + i, m)}
              />
            ))}
            {g[4] !== 'open' && (
              <line
                x1={2}
                y1={32}
                x2={52}
                y2={8}
                stroke={color(g[4]!)}
                strokeWidth={4}
                strokeLinecap="round"
                pathLength={1}
                {...draw(gi * 5 + 4, g[4]!)}
              />
            )}
          </svg>
        ))}
      </div>
      {/* The headline already says how many are approved, so the legend covers only the rest. */}
      <ul className="mt-5 space-y-1.5 text-sm text-text-2 tabular-nums">
        {pending > 0 && (
          <li className="flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-[var(--pending-a)]" aria-hidden />{' '}
            {fmtHours(pending)} waiting for approval
          </li>
        )}
        <li className="flex items-center gap-2">
          <span className="h-3 w-1 rounded-full bg-track" aria-hidden />{' '}
          {left > 0 ? `${fmtHours(left)} to go` : 'Goal reached'}
          {unit > 1 && <span className="text-muted-foreground"> · each mark is {unit} hours</span>}
        </li>
      </ul>
      {left === 0 && (
        <Button size="sm" className="mt-3 self-start" asChild>
          <Link to="/certificate">Get my certificate</Link>
        </Button>
      )}
      {season}
    </section>
  )
}

/**
 * The last 26 weeks, borrowed from habit trackers: a filled week is a week you served. Approved weeks are green,
 * weeks waiting on hours are pale, weeks you're signed up for are outlined. Only real shift dates.
 */
export function SeasonGrid({
  upcoming,
  toLog,
  logs
}: {
  upcoming: Activity[]
  toLog: LoggableShift[]
  logs: HourLog[]
}): React.JSX.Element {
  const WEEK = 7 * 86_400_000
  const today = new Date()
  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - ((today.getDay() + 6) % 7)
  )
  const first = monday.getTime() - 21 * WEEK // 21 weeks back, this week, and 4 ahead
  const at = (stamp: string): number =>
    Math.floor((new Date(stamp.length === 10 ? `${stamp}T12:00` : stamp).getTime() - first) / WEEK)
  const state = Array.from(
    { length: 26 },
    () => 'none' as 'none' | 'upcoming' | 'waiting' | 'approved'
  )
  const rank = { none: 0, upcoming: 1, waiting: 2, approved: 3 }
  const mark = (w: number, s: keyof typeof rank): void => {
    if (w >= 0 && w < 26 && rank[s] > rank[state[w]!]) state[w] = s
  }
  upcoming.forEach((a) => mark(at(a.startAt), 'upcoming'))
  toLog.forEach((s) => mark(at(s.startAt), 'waiting'))
  logs.forEach((l) =>
    mark(
      at(l.date),
      l.status === 'approved' ? 'approved' : l.status === 'pending' ? 'waiting' : 'none'
    )
  )
  const served = state.filter((s) => s === 'approved' || s === 'waiting').length
  const label = (w: number): string => {
    const d = new Date(first + w * WEEK)
    const prev = new Date(first + (w - 1) * WEEK)
    const nextWeek = new Date(first + (w + 1) * WEEK)
    // The first column is labelled only if its month lasts another week, so two names never collide.
    return w === 0
      ? d.getMonth() === nextWeek.getMonth()
        ? d.toLocaleDateString('en-US', { month: 'short' })
        : ''
      : d.getMonth() !== prev.getMonth()
        ? d.toLocaleDateString('en-US', { month: 'short' })
        : ''
  }

  return (
    <div className="mt-6 border-t pt-4">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium">Your season</h3>
        <span className="text-xs text-text-2 tabular-nums">
          {served} {served === 1 ? 'week' : 'weeks'} served in 6 months
        </span>
      </div>
      {/* role="img" can't sit on a list, so the weeks are plain boxes inside one labelled picture. */}
      <div
        className="flex gap-1"
        role="img"
        aria-label={`${served} weeks served in the last 6 months`}
      >
        {state.map((s, w) => (
          <div key={w} aria-hidden className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span
              className={cn(
                'block aspect-square w-full rounded-xs',
                s === 'approved' && 'bg-primary',
                s === 'waiting' && 'bg-[var(--pending-a)]',
                s === 'upcoming' && 'border border-foreground/40',
                s === 'none' && 'bg-track',
                w === 21 && 'ring-1 ring-foreground ring-offset-1 ring-offset-card'
              )}
            />
            <span className="h-3 text-xs leading-none whitespace-nowrap text-muted-foreground">
              {label(w)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
