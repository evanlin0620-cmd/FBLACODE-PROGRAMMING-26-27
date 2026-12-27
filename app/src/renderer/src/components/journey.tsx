/**
 * Volunteer home pieces: the "in 6 days" countdown, the shift sheet you can drag away, and hours drawn as
 * tally marks (TallyMarks, in the Agenda home's hours line). The sheet's drag uses the spring in lib/spring.ts,
 * so it can be grabbed and reversed mid-flight.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { ArrowUpRight, User, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CalendarButton, TypeMark } from '@/components/activity'
import { Slots } from '@/components/slots'
import { closedLabel, fmtDay, fmtHours, fmtRange, spotsLabel, tallyUnit } from '@/lib/format'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import { cn } from '@/lib/utils'
import type { Activity } from '@shared/types'
import { step } from '@/lib/motion'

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
    <span className="text-foreground tabular-nums" aria-hidden>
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

// ---------- Shift sheet ----------

/** While the sheet is a modal the app behind is inert and the scrim takes clicks; leaving, both pass through at once. */
function setModal(scrim: HTMLElement | null, on: boolean): void {
  const root = document.getElementById('root')
  if (root) root.inert = on
  scrim?.classList.toggle('pointer-events-none', !on)
}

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
  const closeButton = useRef<HTMLButtonElement>(null)
  const spring = useRef<Spring | null>(null)
  // `pointer` is the one pointer that owns the drag; a second finger or pen is ignored until it lets go.
  const drag = useRef({ pointer: -1, startY: 0, startPos: 0, vel: velocityTracker() })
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
    // The page answers clicks the moment the sheet starts leaving, and the parent puts focus back on the opener now.
    setModal(scrim.current, false)
    onCloseRef.current()
    // Exits are quicker than entrances and never overshoot.
    spring.current.to(height() + 24, {
      velocity,
      damping: 1,
      response: 0.22,
      onRest: () => {
        closing.current = false
        setShown(null)
      }
    })
  }, [])

  useLayoutEffect(() => {
    if (!shown || !panel.current) return
    closing.current = false
    const h = height() // read once: a read after each transform write would force layout every frame
    const apply = (y: number): void => {
      if (!panel.current || !scrim.current) return
      panel.current.style.transform = `translateY(${y}px)`
      scrim.current.style.opacity = String(Math.max(0, 1 - y / h) * 0.55)
    }
    spring.current = new Spring(height() + 24, apply, 0.8, 0.3) // Apple's sheet: damping 0.8, response 0.3
    spring.current.to(0, { damping: 1 })
    closeButton.current?.focus()
    // Modal: the app behind can't be reached by keyboard or screen reader while the sheet is up.
    setModal(scrim.current, true)
    const onKey = (e: KeyboardEvent): void => {
      if (closing.current || !panel.current) return
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      // Tab cycles inside the sheet; with the app behind inert, focus would otherwise fall out to the page body.
      const items = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')]
      const first = items[0]
      const last = items[items.length - 1]
      const at = document.activeElement
      if (!first || !last) return
      if (e.shiftKey ? at === first || !panel.current.contains(at) : at === last || !panel.current.contains(at)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    window.addEventListener('keydown', onKey)
    const s = scrim.current
    return () => {
      window.removeEventListener('keydown', onKey)
      spring.current?.stop()
      setModal(s, false)
    }
  }, [shown, close])

  if (!shown) return null

  const onPointerDown = (e: React.PointerEvent): void => {
    const d = drag.current
    if (d.pointer !== -1 || e.button !== 0 || (e.target as HTMLElement).closest('a, button')) return
    d.pointer = e.pointerId
    d.startY = e.clientY
    d.startPos = spring.current!.x
    spring.current!.stop()
    if (closing.current) {
      // Caught on its way out: it's a modal again.
      closing.current = false
      setModal(scrim.current, true)
    }
    d.vel.reset()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent): void => {
    const d = drag.current
    if (e.pointerId !== d.pointer) return
    let y = d.startPos + e.clientY - d.startY
    if (y < 0) y = -rubberband(-y, height()) // pulling up past the top resists
    spring.current!.set(y)
    d.vel.add(y)
  }
  const onPointerUp = (e: React.PointerEvent): void => {
    const d = drag.current
    if (e.pointerId !== d.pointer) return
    d.pointer = -1
    const v = d.vel.get()
    // Decide from where the flick is going, not where the pointer let go.
    if (spring.current!.x + project(v, 0.99) > height() / 2) close(v)
    // A flick back up overshoots a little; a slow let-go settles without one.
    else spring.current!.to(0, { velocity: v, damping: Math.abs(v) > 300 ? 0.8 : 1, response: 0.3 })
  }
  const onPointerCancel = (e: React.PointerEvent): void => {
    // The system took the pointer (a native scroll, a lost window): not a decision, so the sheet returns open.
    if (e.pointerId !== drag.current.pointer) return
    drag.current.pointer = -1
    spring.current!.to(0, { damping: 1 })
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
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[90vh] w-full max-w-[560px] flex touch-pan-y flex-col rounded-t-3xl border border-b-0 bg-card text-foreground shadow-[0_-12px_40px_rgb(40_25_10/0.35)] outline-none"
        style={{ transform: 'translateY(100%)' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <div className="flex cursor-grab touch-none justify-center pt-2.5 pb-1 active:cursor-grabbing" aria-hidden>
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
            ref={closeButton}
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label="Close"
            onClick={() => close()}
          >
            <X />
          </Button>
        </div>
        {/* Only the middle scrolls: the title and close stay above it, the actions below, so they never scroll away. */}
        <div className="min-h-0 overflow-y-auto overscroll-contain pb-5">
          <dl className="mx-6 mt-5 divide-y rounded-xl border text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">When</dt>
              <dd className="text-right tabular-nums">
                {fmtDay(shown.startAt)} · {fmtRange(shown.startAt, shown.endAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-muted-foreground">Where</dt>
              <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{shown.location}</dd>
            </div>
            {shown.myPlan && (
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 text-muted-foreground">Your plan</dt>
                <dd className="min-w-0 text-right first-letter:uppercase">{shown.myPlan}</dd>
              </div>
            )}
          </dl>
          <div className="mx-6 mt-5">
            <WhoIsGoing a={shown} settle />
            <p
              className={cn(
                'mt-2 text-xs',
                shown.mySignup === 'confirmed' ? 'text-success-fg' : 'text-warning'
              )}
            >
              {shown.mySignup === 'confirmed'
                ? 'Your spot is confirmed.'
                : `You’re #${shown.myWaitlistPosition ?? '?'} on the waitlist. You’ll get the first spot that opens.`}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 border-t px-6 pt-4 pb-6">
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

/** The "Who's going" tiles settle in on the first sheet of the session only; after that the sheet is a tool. */
let tilesPlayed = false

/**
 * The shift's sign-up sheet at full size: a tile per spot, "You" on yours, taken spots filled, "Open" on the rest.
 * Volunteers only ever see their own records, so other people's spots carry no names.
 */
export function WhoIsGoing({
  a,
  settle = false
}: {
  a: Activity
  /** The shift sheet's once-a-session entrance; the activity page draws them at rest. */
  settle?: boolean
}): React.JSX.Element {
  const [play] = useState(() => settle && !tilesPlayed)
  useEffect(() => {
    if (settle) tilesPlayed = true
  }, [settle])
  const open = Math.max(0, a.capacity - a.confirmed)
  const closed = closedLabel(a) !== null
  const mine = a.mySignup === 'confirmed'
  const tiles: ('you' | 'taken' | 'open')[] = [
    ...(mine ? ['you' as const] : []),
    ...Array.from({ length: a.confirmed - (mine ? 1 : 0) }, () => 'taken' as const),
    ...Array.from({ length: open }, () => 'open' as const)
  ]
  return (
    <section aria-labelledby="going-title">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 id="going-title" className="text-sm font-medium">
          Who&rsquo;s going
        </h3>
        <p className={cn('text-xs tabular-nums', open || closed ? 'text-text-2' : 'text-warning')}>
          {spotsLabel(a, closed)}
        </p>
      </div>
      {a.capacity > 40 ? (
        <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a, closed)} />
      ) : (
        <ul
          // Ten across in the 560px sheet; fewer or more as the activity page's panel allows.
          className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5"
          aria-label={`${a.confirmed} of ${a.capacity} spots taken${mine ? ', one of them yours' : ''}`}
        >
          {tiles.map((t, i) => (
            <li
              key={i}
              aria-hidden
              className={cn(
                'grid aspect-square place-items-center rounded-md text-xs',
                play && 'animate-tile',
                t === 'you' && 'bg-primary font-medium text-primary-foreground',
                // A light wash of the slot colour: taken spots read as filled without three dark blocks beside "You".
                t === 'taken' && 'bg-[var(--slot-filled)]/12 text-[var(--slot-filled)]',
                t === 'open' && 'border border-dashed border-input text-muted-foreground'
              )}
              // A diagonal wave across the 10-column grid: column plus row, so later rows keep sweeping instead of landing in a lump.
              style={play ? { animationDelay: `${step('tile', Math.min((i % 10) + Math.floor(i / 10), 12))}ms` } : undefined}
            >
              {t === 'you' ? (
                'You'
              ) : t === 'taken' ? (
                <User className="size-[18px]" strokeWidth={1.75} />
              ) : (
                'Open'
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// ---------- 3. Hours tally ----------

type Mark = 'approved' | 'pending' | 'open'

/**
 * Approved hours as tally marks in fives, the gesture the Turnout mark leaves open: four strokes and the fifth across.
 * Big goals scale so the tally never runs past ten groups (each mark is then several hours, and it says so).
 * Drawn small, in the home's hours line; approved marks draw in with the pen once per login (`intro`).
 */
export function TallyMarks({
  approved,
  pending,
  goal,
  intro
}: {
  approved: number
  pending: number
  goal: number
  intro: boolean
}): React.JSX.Element {
  const unit = tallyUnit(goal)
  const total = Math.max(5, Math.ceil(goal / unit / 5) * 5)
  // Whole marks only: 10.5 approved hours draws 10, never 11.
  const a = Math.floor(approved / unit)
  const p = Math.floor((approved + pending) / unit)
  const marks: Mark[] = Array.from({ length: total }, (_, i) =>
    i < a ? 'approved' : i < p ? 'pending' : 'open'
  )
  const groups = Array.from({ length: total / 5 }, (_, g) => marks.slice(g * 5, g * 5 + 5))
  const color = (m: Mark): string =>
    m === 'approved' ? 'var(--primary)' : m === 'pending' ? 'var(--pending-a)' : 'var(--tally-open)'
  // Drawn with the pen: an upright grows down from its top, the fifth stroke across from its start.
  const draw = (i: number, m: Mark, slash: boolean): { className?: string; style?: React.CSSProperties } =>
    intro && m === 'approved'
      ? {
          className: cn(
            'animate-tally [transform-box:fill-box]',
            slash ? 'origin-bottom-left [--tally-from:0]' : 'origin-top'
          ),
          // Capped at the tenth stroke so the pen finishes with the figure's count-up.
          style: { animationDelay: `${step('tally', Math.min(i, 10))}ms` }
        }
      : {}
  const left = Math.max(0, goal - approved)

  return (
    <div
      className="flex flex-wrap gap-x-3 gap-y-2"
      role="img"
      aria-label={`Tally: ${fmtHours(approved)} hours approved, ${fmtHours(pending)} waiting, ${fmtHours(left)} to go${unit > 1 ? `. Each mark is ${unit} hours` : ''}`}
    >
      {groups.map((g, gi) => (
        <svg
          key={gi}
          width="35"
          height="24"
          viewBox="0 0 58 40"
          className="overflow-visible"
          aria-hidden
        >
          {g[4] === 'open' && (
            <line
              x1={2}
              y1={32}
              x2={52}
              y2={8}
              stroke={color('open')}
              strokeWidth={5}
              strokeLinecap="round"
            />
          )}
          {g.slice(0, 4).map((m, i) => (
            <line
              key={i}
              x1={8 + i * 12}
              x2={8 + i * 12}
              y1={4}
              y2={36}
              stroke={color(m)}
              strokeWidth={6}
              strokeLinecap="round"
              {...draw(gi * 5 + i, m, false)}
            />
          ))}
          {g[4] !== 'open' && (
            <line
              x1={2}
              y1={32}
              x2={52}
              y2={8}
              stroke={color(g[4]!)}
              strokeWidth={5}
              strokeLinecap="round"
              {...draw(gi * 5 + 4, g[4]!, true)}
            />
          )}
        </svg>
      ))}
    </div>
  )
}
