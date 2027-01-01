/** The clipboard by the door: the next shift's sign-up sheet, filling itself in once per launch and tallied into the Turnout mark. */
import { useEffect, useRef, useState } from 'react'
import { BrandMark } from '@/components/brand-mark'
import { DateMark, TearTabs, spotsText } from '@/components/kit'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtRange } from '@/lib/format'
import { motionMs, step } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Activity, ActivityType } from '@shared/types'

/** Who the example signs up for each kind of shift, in order (db/seed.ts matches people to shifts by interest). */
const EXAMPLE_NAMES: Record<ActivityType, string[]> = {
  'Food Bank': ['Maria Lopez', 'Ethan Brooks', 'Noah Rivera'],
  Tutoring: ['Aisha Patel', 'Grace Okafor'],
  Environmental: ['Ethan Brooks', 'Sofia Nguyen'],
  'Animal Care': ['Sofia Nguyen'],
  'Senior Care': ['Maria Lopez', 'Liam Carter'],
  Fundraising: ['Jordan Kim', 'Grace Okafor'],
  'Event Support': ['Jordan Kim', 'Noah Rivera'],
  Health: ['Maria Lopez', 'Liam Carter']
}

/** A signature nobody could read: taken, without saying by whom. */
function Scribble({ i }: { i: number }): React.JSX.Element {
  const d = [
    'M3 17c5-13 9-13 8-3s5 5 8-2 5-3 4 2 6 2 9-3 4 0 4 3 7-1 10-4 4 5 8 2 9-4 14-3',
    'M4 9c8-7 13-3 6 5s4 5 9-2 5 0 5 3 6-1 8-4 4 1 5 4 8-9 11-12-4 13 1 13 10-6 20-5',
    'M3 15C7 2 12 3 10 13s6-1 8-3 4 5 7 3 4-7 7-4 2 6 7 3 5-4 8-2 6 4 16 1'
  ][i % 3]
  return <svg viewBox="0 0 74 22" className="h-7 w-24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
}

let played = false

/**
 * Each taken line writes itself in; as it lands a tab tears off and the count drops, ending on the shift's real count.
 * Only the example's made-up people are named. Anyone else's line is a scribble: nobody has signed in yet.
 */
export function Clipboard({ a, example, lines = 6, className }: { a: Activity; example: boolean; lines?: number; className?: string }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const root = useRef<HTMLDivElement>(null)
  // A long sheet is turned to where the next person signs: two open lines at the bottom while there are any.
  const first = Math.max(0, Math.min(a.confirmed + 2, a.capacity) - lines)
  const [play] = useState(() => !played && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [written, setWritten] = useState(play ? 0 : Infinity)
  const [go, setGo] = useState(!play)
  const taken = Math.min(a.confirmed, first + written)
  // Four bars spread over the signing, however many sign, then the fifth stroke crosses them as the last name lands.
  const signing = Math.min(a.confirmed - first, lines)
  const tally = [0, 1, 2, 3, 4].map((i) => step('sign') + (motionMs('sign-gap') * signing * i) / 4)

  // Held on its first frame until the fonts are in and a frame has painted, so the first raster doesn't eat the entrance.
  useEffect(() => {
    played = true
    let id = 0
    void document.fonts.ready.then(() => (id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setGo(true))))))
    return () => cancelAnimationFrame(id)
  }, [])
  // `finished` also settles when an animation is cancelled (reduced motion switched on part-way), so the count can't stick.
  useEffect(() => {
    if (!play || !go) return
    root.current!.querySelectorAll('.wipe').forEach((pen, i, all) => {
      const land = (): void => setWritten((n) => Math.max(n, i === all.length - 1 ? Infinity : i + 1))
      void Promise.all(pen.getAnimations().map((x) => x.finished)).then(land, land)
    })
  }, [play, go])

  return (
    <div
      ref={root}
      className={cn('clipboard', play && 'animate-settle', !go && '[animation-play-state:paused]! **:[animation-play-state:paused]!', className)}
    >
      <svg className="clipboard-clip" viewBox="0 0 160 58" aria-hidden>
        <path className="clip-back" fillRule="evenodd" d="M52 34V20A18 18 0 0 1 70 2h20a18 18 0 0 1 18 18v14ZM70 11a9 9 0 0 0 0 18h20a9 9 0 0 0 0-18Z" />
        <path className="clip-plate" d="M12 28h136a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8Z" />
        <path className="clip-lip" d="M4 47h152v1a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8Z" />
        <circle className="clip-back" cx="22" cy="38" r="3.5" />
        <circle className="clip-back" cx="138" cy="38" r="3.5" />
      </svg>
      <article data-activity={a.type} className="flyer">
        <div className="paper flex items-end gap-5 px-5 pt-8 pb-4 [@media(max-height:720px)]:pt-7 [@media(max-height:720px)]:pb-3">
          <DateMark stamp={a.startAt} size="4.75rem" className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 title={a.title} className="type-name line-clamp-2 [overflow-wrap:anywhere]">{a.title}</h3>
            <p className="mt-1 text-sm tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
          </div>
          <span className="sr-only">{a.type}</span>
          <Icon className="size-10 shrink-0 self-start" strokeWidth={1.4} aria-hidden />
        </div>
        <ol className="clipboard-sheet relative px-5 pt-1 pb-3" aria-hidden>
          {Array.from({ length: Math.min(lines, a.capacity) }, (_, i) => {
            const n = first + i
            return (
              <li key={n} className="flex h-[var(--line)] items-end gap-3 border-b">
                <span className="w-6 pb-1 text-xs tabular-nums">{n + 1}</span>
                {n < a.confirmed && (
                  // The pen: a window slides open left to right while the name inside stays put.
                  <span className={cn('hand min-w-0 overflow-clip', play && 'wipe animate-write')} style={play ? { animationDelay: `${step('sign', i)}ms` } : undefined}>
                    <span className="ink block truncate px-1">{(example && EXAMPLE_NAMES[a.type][n]) || <Scribble i={n} />}</span>
                  </span>
                )}
              </li>
            )
          })}
          <li className="absolute right-5 bottom-4 bg-inherit pl-2"><BrandMark size={52} stroke="#1d6a42" reversed={false} draw={play ? tally : undefined} /></li>
        </ol>
        <div className="paper px-5 py-2.5 text-sm font-semibold tabular-nums [@media(max-height:720px)]:py-1.5">
          <span className="sr-only">{spotsText(a)}</span>
          <span key={taken} className={cn('block', play && written > 0 && 'animate-tick')} aria-hidden>
            {spotsText({ ...a, confirmed: taken })}
          </span>
        </div>
        <TearTabs confirmed={taken} capacity={a.capacity} />
      </article>
    </div>
  )
}
