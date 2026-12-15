/**
 * Volunteer home, "Agenda" (picked 2026-12-13 from the dashboard prototype, pattern C): one column, time first.
 * Approved hours as a one-line tally, any finished shifts still owed hours, a 7-day strip that jumps to a day,
 * then one list of your shifts and the suggested ones, grouped by day, each row with its own action.
 */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarX, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { ShiftSheet, TallyMarks, When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtTime, spotsLabel } from '@/lib/format'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { step } from '@/lib/motion'

const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

type Row = { a: Activity; rec?: Recommendation }

export function VolunteerDashboard(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  // Once per login the page settles in top to bottom; rows stagger --enter-gap apart, capped so a long list doesn't wait.
  const enter = (i: number): ReturnType<typeof entrance> => entrance(welcome, step('enter', Math.min(i, 8)), 6)
  const [open, setOpen] = useState<Activity | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  return (
    <>
      <PageHeader
        title="Your week"
        subtitle={new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric'
        })}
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
              ...d.recommendations
                .filter((r) => !mine.has(r.activity.id))
                .map((r) => ({ a: r.activity, rec: r }))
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
            let n = 3
            return (
              <div className="space-y-6">
                {/* Hours, as one line: the number, the tally, what's left. */}
                <section
                  aria-label="Service hours"
                  {...enter(0)}
                  className={cn(
                    'flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border bg-card px-5 py-4',
                    enter(0).className
                  )}
                >
                  <div className="shrink-0 tabular-nums">
                    <p>
                      <span className="text-3xl font-medium tracking-[-0.02em]">
                        <CountUp value={d.approvedHours} format={fmtHours} intro={welcome} delay={step('figure', 5)} />
                      </span>
                      <span className="ml-1.5 text-sm text-text-2">of {fmtHours(d.hourGoal)} h approved</span>
                    </p>
                    {/* Under the number, not after the tally, so the row never wraps at 960. */}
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
                  <TallyMarks
                    approved={d.approvedHours}
                    pending={d.pendingHours}
                    goal={d.hourGoal}
                    intro={welcome}
                  />
                </section>

                {/* Hours to log: the one loud thing on the page. */}
                {d.toLog.length > 0 && (
                  <section
                    aria-label="Needs your hours"
                    {...enter(1)}
                    className={cn('space-y-2', enter(1).className)}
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

                {/* The next seven days. */}
                <nav
                  aria-label="Next seven days"
                  {...enter(2)}
                  className={cn('grid grid-cols-7 gap-1.5', enter(2).className)}
                >
                  {strip.map(({ dt, k, mine: m, sug }, i) => {
                    const has = m + sug > 0
                    const today = i === 0
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={!has}
                        onClick={() => jump(days.find((x) => x >= k) ?? k)}
                        className={cn(
                          'flex flex-col items-center gap-0.5 rounded-xl border bg-card py-2 transition-[scale,border-color] duration-feedback ease-snappy',
                          today && 'border-foreground font-semibold ring-1 ring-foreground ring-inset',
                          has ? 'hover:border-input not-focus-visible:active:scale-[0.97]' : !today && 'text-muted-foreground'
                        )}
                      >
                        <span className="text-xs">
                          {today ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <span className="text-lg font-medium tabular-nums">{dt.getDate()}</span>
                        {/* The full date and counts for screen readers, after the visible text so the name contains it. */}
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
                <p {...enter(2)} className={cn('-mt-3 flex gap-4 text-xs text-text-2', enter(2).className)} aria-hidden>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-foreground" /> your shift
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full border-[1.5px] border-foreground" /> suggested
                  </span>
                </p>

                {/* The agenda. */}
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
                      const h = enter(n++)
                      return (
                        <section key={k} id={`agenda-${k}`} aria-label={fmtDay(dayRows[0]!.a.startAt)} className="scroll-mt-4">
                          <h2 {...h} tabIndex={-1} className={cn('mb-2 flex items-baseline gap-2 text-sm font-medium outline-none', h.className)}>
                            {fmtDay(dayRows[0]!.a.startAt)}
                            {(k === todayKey || k === tomorrowKey) && (
                              <span className="font-normal text-text-2">
                                {k === todayKey ? 'Today' : 'Tomorrow'}
                              </span>
                            )}
                          </h2>
                          <ul className="space-y-2">
                            {dayRows.map(({ a, rec }) => {
                              const r = enter(n++)
                              return (
                                <li
                                  key={a.id}
                                  {...r}
                                  className={cn('flex items-stretch overflow-hidden rounded-xl border bg-card', r.className)}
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
                                          className="text-left hover:underline"
                                          aria-label={`${a.title}, shift details`}
                                          onClick={(e) => {
                                            opener.current = e.currentTarget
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
                                    {/* Why it was suggested: the strongest reason and the whole score, so the match is never a black box. */}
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
                                          a.mySignup === 'waitlisted'
                                            ? 'bg-warning-bg text-warning'
                                            : 'bg-success-bg text-success-fg'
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
                <p {...enter(n)} className={cn('flex justify-between text-sm text-text-2', enter(n).className)}>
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
      <ShiftSheet
        activity={open}
        onClose={() => {
          setOpen(null)
          opener.current?.focus()
        }}
      />
    </>
  )
}
