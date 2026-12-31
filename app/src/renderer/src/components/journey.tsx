/** How long until a shift ("in 6 days"), and hours drawn as tally marks. */
import { Fragment, useEffect, useState } from 'react'
import { fmtHours, hoursText, tallyUnit } from '@/lib/format'
import { cn } from '@/lib/utils'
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

// ---------- Hours tally ----------

type Mark = 'approved' | 'pending' | 'open'

/**
 * Approved hours as tally marks in fives, the gesture the Turnout mark leaves open: four strokes and the fifth across.
 * Big goals scale so the tally never runs past ten groups (each mark is then several hours, and it says so).
 * Drawn small, in the home's hours line; approved marks draw in with the pen once per login (`intro`).
 * When hours are sent or approved while it's on screen, the marks that changed are drawn over what was there.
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
  const now = marks.join()
  const [seen, setSeen] = useState<{ now: string; marks: Mark[]; was?: Mark[] }>({ now, marks })
  // A new goal redraws the whole tally at once; only the same tally filling up is worth the pen.
  if (now !== seen.now) setSeen({ now, marks, was: seen.marks.length === total ? seen.marks : undefined })
  const was = seen.was
  const changed = (i: number): boolean => was !== undefined && was[i] !== marks[i]
  const first = marks.findIndex((_, i) => changed(i))

  const line = (i: number, m: Mark, delay?: number): React.JSX.Element => {
    const slash = i % 5 === 4
    const x = 8 + (i % 5) * 12
    return (
      <line
        {...(slash ? { x1: 2, y1: 32, x2: 52, y2: 8, strokeWidth: 5 } : { x1: x, y1: 4, x2: x, y2: 36, strokeWidth: 6 })}
        stroke={color(m)}
        strokeLinecap="round"
        // Drawn with the pen: an upright grows down from its top, the fifth stroke across from its start.
        {...(delay !== undefined && {
          className: cn('animate-tally [transform-box:fill-box]', slash ? 'origin-bottom-left [--tally-from:0]' : 'origin-top'),
          style: { animationDelay: `${delay}ms` }
        })}
      />
    )
  }
  // The order is capped at the tenth stroke so the pen finishes with the figure's count-up.
  const mark = (i: number): React.JSX.Element => {
    const m = marks[i]!
    const fresh = changed(i) && m !== 'open'
    return (
      <Fragment key={`${i}-${m}`}>
        {fresh && line(i, was![i]!)}
        {line(i, m, fresh ? step('tally', Math.min(i - first, 10)) : intro && m === 'approved' ? step('tally', Math.min(i, 10)) : undefined)}
      </Fragment>
    )
  }
  const left = Math.max(0, goal - approved)

  return (
    <div
      className="flex flex-wrap gap-x-3 gap-y-2"
      role="img"
      aria-label={`Tally: ${hoursText(approved)} approved, ${fmtHours(pending)} waiting, ${fmtHours(left)} to go${unit > 1 ? `. Each mark is ${unit} hours` : ''}`}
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
          {/* A fifth stroke still to go sits behind the uprights; a drawn one crosses them. */}
          {(g[4] === 'open' ? [4, 0, 1, 2, 3] : [0, 1, 2, 3, 4]).map((i) => mark(gi * 5 + i))}
        </svg>
      ))}
    </div>
  )
}
