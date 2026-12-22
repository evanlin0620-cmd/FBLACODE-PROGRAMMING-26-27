/**
 * PROTOTYPE variant D, "Choreographed" (see prototypes/motion-polish/BRIEF.md). The Agenda home, copied from
 * pages/volunteer/dashboard.tsx, arrives as one directed sequence on login and its shift sheet grows out of the row.
 *
 * Timeline (ms from the page mounting; the whole thing ends inside 1000 and nothing waits on it):
 *   hours card (lead, 12px rise)  0  | figure counts 45..945 | each tally stroke lands as the count passes its hour
 *   needs-your-hours rows (support)  90
 *   day strip: seven cells, each tile-in, gaps shrinking  135..
 *   agenda: a heading and rows from 270, gap 45ms shrinking by a fifth each step, rise 12px shrinking to 4px
 *   footer links, fade only, with the last row
 */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarX, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtTime, spotsLabel } from '@/lib/format'
import { motionMs } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { DTally, TALLY_CSS } from './variant-d-tally'
import { DSheet, SHEET_CSS } from './variant-d-sheet'

export const name = 'Choreographed'

const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

type Row = { a: Activity; rec?: Recommendation }

/** The i-th beat of a cascade: each gap is a fifth shorter than the last, so the wave tightens instead of ticking. */
const beat = (i: number, start: number, gap: number): number => start + (gap * (1 - 0.8 ** i)) / 0.2

export default function VariantD(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const [open, setOpen] = useState<Activity | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const origin = useRef<HTMLElement | null>(null)

  const gap = motionMs('enter-gap')
  /** Props for one beat of the login entrance: the keyframes are main.css's, only the start and the rise vary. */
  const play = (cls: string, at: number, rise = 8): { className?: string; style?: React.CSSProperties } =>
    welcome ? { className: cls, style: { animationDelay: `${at}ms`, '--rise': `${rise}px` } as React.CSSProperties } : {}

  return (
    <>
      <style>{TALLY_CSS + SHEET_CSS}</style>
      <PageHeader
        title="Your week"
        subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        actions={
          <Button variant="outline" asChild>
            <Link to="/activities">Find activities</Link>
          </Button>
        }
      />
      <PageBody className="max-w-[760px]">
        <Loader query={q} skeleton="home">
          {(d) => {
            const mine = new Set(d.upcoming.map((a) => a.id))
            const rows: Row[] = [
              ...d.upcoming.map((a) => ({ a })),
              ...d.recommendations.filter((r) => !mine.has(r.activity.id)).map((r) => ({ a: r.activity, rec: r }))
            ].sort((x, y) => x.a.startAt.localeCompare(y.a.startAt))
            const days = [...new Set(rows.map((r) => r.a.startAt.slice(0, 10)))]
            const todayKey = dayKey(new Date())
            const tomorrowKey = dayKey(new Date(new Date().setDate(new Date().getDate() + 1)))
            const strip = Array.from({ length: 7 }, (_, i) => {
              const dt = new Date()
              dt.setDate(dt.getDate() + i)
              const k = dayKey(dt)
              const on = rows.filter((r) => r.a.startAt.startsWith(k))
              return { dt, k, mine: on.filter((r) => !r.rec).length, sug: on.filter((r) => r.rec).length }
            })
            const left = Math.max(0, d.hourGoal - d.approvedHours)
            const jump = (k: string): void => {
              const day = document.getElementById(`agenda-${k}`)
              day?.scrollIntoView({
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'start'
              })
              day?.querySelector('h2')?.focus({ preventScroll: true })
            }
            // Agenda beats: the heading and each row take the next slot; the rise shrinks down the page.
            let n = 0
            const agenda = (): ReturnType<typeof play> => {
              const i = n++
              return play('animate-enter', beat(i, gap * 6, gap), Math.max(4, 12 - i))
            }
            const figureAt = gap
            return (
              <div className="space-y-6">
                {/* Lead: the hours line. The figure counts while the tally draws, stroke by stroke, in time with it. */}
                <section
                  aria-label="Service hours"
                  {...play('animate-enter', 0, 12)}
                  className={cn(
                    'flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border bg-card px-5 py-4',
                    play('animate-enter', 0).className
                  )}
                >
                  <div className="shrink-0 tabular-nums">
                    <p>
                      <span className="text-3xl font-medium tracking-[-0.02em]">
                        <CountUp value={d.approvedHours} format={fmtHours} intro={welcome} delay={figureAt} />
                      </span>
                      <span className="ml-1.5 text-sm text-text-2">of {fmtHours(d.hourGoal)} h approved</span>
                    </p>
                    <p className="mt-0.5 text-xs text-text-2">
                      {d.pendingHours > 0 && <>{fmtHours(d.pendingHours)} waiting · </>}
                      {left > 0 ? (
                        `${fmtHours(left)} to go`
                      ) : (
                        <Link to="/certificate" className="font-medium text-foreground underline underline-offset-4">
                          Goal reached: get my certificate
                        </Link>
                      )}
                    </p>
                  </div>
                  <DTally
                    approved={d.approvedHours}
                    pending={d.pendingHours}
                    goal={d.hourGoal}
                    intro={welcome}
                    offset={figureAt}
                  />
                </section>

                {/* Support: hours to log, right behind the card. */}
                {d.toLog.length > 0 && (
                  <section
                    aria-label="Needs your hours"
                    {...play('animate-enter', gap * 2, 8)}
                    className={cn('space-y-2', play('animate-enter', 0).className)}
                  >
                    {d.toLog.slice(0, 3).map((s) => (
                      <div
                        key={s.activityId}
                        className="flex items-center justify-between gap-4 rounded-xl border bg-card py-3 pr-3 pl-4"
                      >
                        <p className="min-w-0 text-sm">
                          <span className="font-medium">{s.title}</span>{' '}
                          <span className="text-text-2">finished {fmtDay(s.startAt)}, hours not logged</span>
                        </p>
                        <Button size="sm" asChild>
                          <Link to={`/hours?shift=${s.activityId}`}>Log hours</Link>
                        </Button>
                      </div>
                    ))}
                    {d.toLog.length > 3 && (
                      <Link to="/hours" className="text-sm underline underline-offset-4">
                        and {d.toLog.length - 3} more to log
                      </Link>
                    )}
                  </section>
                )}

                {/* The next seven days: the cells settle one after another, the gaps shrinking toward the agenda. */}
                <nav aria-label="Next seven days" className="grid grid-cols-7 gap-1.5">
                  {strip.map(({ dt, k, mine: m, sug }, i) => {
                    const has = m + sug > 0
                    const today = i === 0
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={!has}
                        onClick={() => jump(days.find((x) => x >= k) ?? k)}
                        {...play('animate-tile', beat(i, gap * 3, gap * 0.6))}
                        className={cn(
                          'flex flex-col items-center gap-0.5 rounded-xl border bg-card py-2 transition-[scale,border-color] duration-feedback ease-snappy',
                          today && 'border-foreground font-semibold ring-1 ring-foreground ring-inset',
                          has ? 'hover:border-input not-focus-visible:active:scale-[0.97]' : !today && 'text-muted-foreground',
                          play('animate-tile', 0).className
                        )}
                      >
                        <span className="text-xs">{today ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                        <span className="text-lg font-medium tabular-nums">{dt.getDate()}</span>
                        <span className="sr-only">
                          {`, ${dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}: ${m} of your shifts, ${sug} suggested`}
                        </span>
                        <span className="flex h-2 items-center gap-1" aria-hidden>
                          {m > 0 && <span className="size-2 rounded-full bg-current" />}
                          {sug > 0 && <span className="size-2 rounded-full border-[1.5px] border-current" />}
                        </span>
                      </button>
                    )
                  })}
                </nav>
                <p
                  {...play('animate-enter', beat(6, gap * 3, gap * 0.6), 0)}
                  className={cn('-mt-3 flex gap-4 text-xs text-text-2', play('animate-enter', 0).className)}
                  aria-hidden
                >
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-foreground" /> your shift
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full border-[1.5px] border-foreground" /> suggested
                  </span>
                </p>

                {/* The agenda. Each of your own rows is one big target; the sheet grows out of it. */}
                {rows.length === 0 ? (
                  <EmptyState
                    icon={<CalendarX />}
                    title="Nothing on your calendar"
                    description="Browse activities, or add skills and free times to your profile for suggestions."
                  />
                ) : (
                  <div aria-label="Your agenda" role="region" className="space-y-6">
                    {days.map((k) => {
                      const dayRows = rows.filter((r) => r.a.startAt.startsWith(k))
                      const h = agenda()
                      return (
                        <section key={k} id={`agenda-${k}`} aria-label={fmtDay(dayRows[0]!.a.startAt)} className="scroll-mt-4">
                          <h2
                            {...h}
                            tabIndex={-1}
                            className={cn('mb-2 flex items-baseline gap-2 text-sm font-medium outline-none', h.className)}
                          >
                            {fmtDay(dayRows[0]!.a.startAt)}
                            {(k === todayKey || k === tomorrowKey) && (
                              <span className="font-normal text-text-2">{k === todayKey ? 'Today' : 'Tomorrow'}</span>
                            )}
                          </h2>
                          <ul className="space-y-2">
                            {dayRows.map(({ a, rec }) => {
                              const r = agenda()
                              return (
                                <li
                                  key={a.id}
                                  {...r}
                                  className={cn(
                                    'relative flex items-stretch overflow-hidden rounded-xl border bg-card transition-[background-color,scale] duration-feedback ease-snappy',
                                    !rec && 'has-[.d-open:hover]:bg-muted has-[.d-open:active:not(:focus-visible)]:scale-[0.985]',
                                    r.className
                                  )}
                                >
                                  <span className="w-1 shrink-0" style={{ background: TYPE_STYLE[a.type].tint }} aria-hidden />
                                  <span className="w-24 shrink-0 py-3 pl-3 text-sm tabular-nums">
                                    <span className="block font-medium">{fmtTime(a.startAt)}</span>
                                    <span className="block text-xs text-text-2">to {fmtTime(a.endAt)}</span>
                                  </span>
                                  <div className="min-w-0 flex-1 py-3 pr-2">
                                    <h3 className="font-medium break-words">
                                      {rec ? (
                                        <Link to={`/activities/${a.id}`} state={{ preview: a }} className="hover:underline">
                                          {a.title}
                                        </Link>
                                      ) : (
                                        <button
                                          type="button"
                                          className="d-open text-left outline-none after:absolute after:inset-0 hover:underline focus-visible:after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                                          aria-label={`${a.title}, shift details`}
                                          onClick={(e) => {
                                            opener.current = e.currentTarget
                                            origin.current = e.currentTarget.closest('li')
                                            setOpen(a)
                                          }}
                                        >
                                          {a.title}
                                          <ChevronRight aria-hidden className="ml-0.5 inline size-4 align-[-3px] text-text-2" />
                                        </button>
                                      )}
                                    </h3>
                                    <p className="mt-0.5 truncate text-xs text-text-2">
                                      {a.location}
                                      {!rec && a === d.upcoming[0] && (
                                        <>
                                          {' '}
                                          · starts <When stamp={a.startAt} />
                                        </>
                                      )}
                                      {rec && <> · {spotsLabel(a)}</>}
                                    </p>
                                    {rec && (
                                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                        {[...rec.factors].sort((x, y) => y.points / y.max - x.points / x.max)[0]?.note}
                                        {rec.factors.map((f) => (
                                          <span key={f.label}>
                                            {' · '}
                                            {f.label} {f.points}/{f.max}
                                          </span>
                                        ))}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2 py-3 pr-3">
                                    {rec ? (
                                      <>
                                        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground tabular-nums">
                                          Suggested · {rec.score}%
                                        </span>
                                        <SignupButton activity={a} onChange={q.reload} size="sm" />
                                      </>
                                    ) : (
                                      <span
                                        className={cn(
                                          'rounded-full px-2.5 py-0.5 text-xs font-medium',
                                          a.mySignup === 'waitlisted' ? 'bg-warning-bg text-warning' : 'bg-success-bg text-success-fg'
                                        )}
                                      >
                                        {a.mySignup === 'waitlisted'
                                          ? `Waitlisted${a.myWaitlistPosition ? ' #' + a.myWaitlistPosition : ''}`
                                          : 'Confirmed'}
                                      </span>
                                    )}
                                  </div>
                                </li>
                              )
                            })}
                          </ul>
                        </section>
                      )
                    })}
                  </div>
                )}
                <p
                  {...play('animate-enter', beat(n, gap * 6, gap), 0)}
                  className={cn('flex justify-between text-sm text-text-2', play('animate-enter', 0).className)}
                >
                  <Link to="/shifts" className="underline underline-offset-4">
                    All my shifts ({d.upcoming.length})
                  </Link>
                  <Link to="/profile" className="hover:text-foreground">
                    Edit my skills
                  </Link>
                </p>
              </div>
            )
          }}
        </Loader>
      </PageBody>
      <DSheet
        activity={open}
        from={origin}
        onClose={() => {
          setOpen(null)
          opener.current?.focus()
        }}
      />
    </>
  )
}
