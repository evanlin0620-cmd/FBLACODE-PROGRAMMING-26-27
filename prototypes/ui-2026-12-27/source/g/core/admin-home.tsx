/** PROTOTYPE variant G, coordinator home: one sentence that says what's needed, the flyers and the hour logs behind it, then the calendar. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ChartTable, Loader } from '@/components/page'
import { MonthBars } from '@/components/month-bars'
import { CountUp } from '@/components/count-up'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtCount, fmtHours, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { ImpactStats } from '@shared/types'
import { Board, Masthead, MiniPoster, Page, Poster, Section, Switch, TextLink, addDays } from '../kit'
import { ThrowStack, useReview } from '../throw'

const big = 'underline [text-decoration-skip-ink:none] decoration-[0.05em] underline-offset-[0.14em] hover:decoration-[0.1em]'

function Headline({ s, logs }: { s: ImpactStats; logs: number }): React.JSX.Element {
  const shifts = s.needsPeople.length
  const people = (
    <Link to="/admin/activities" className={big}>
      {shifts} {shifts === 1 ? 'shift' : 'shifts'}
    </Link>
  )
  const hours = (
    <Link to="/admin/approvals" className={big}>
      {logs} hour {logs === 1 ? 'log' : 'logs'}
    </Link>
  )
  if (shifts && logs) return <>{people} {shifts === 1 ? 'needs' : 'need'} people, {hours} to check</>
  if (shifts) return <>{people} {shifts === 1 ? 'needs' : 'need'} people</>
  if (logs) return <>{hours} to check</>
  return <>{s.upcomingActivities === 0 ? 'Nothing planned yet' : 'Every shift is in good shape'}</>
}

/** Approved hours by kind of activity, as a skyline in the poster colours. */
function Skyline({ rows, intro }: { rows: ImpactStats['hoursByType']; intro: boolean }): React.JSX.Element {
  const sorted = [...rows].sort((a, b) => b.hours - a.hours)
  const max = Math.max(1, ...sorted.map((r) => r.hours))
  return (
    <>
      <ChartTable caption="Approved hours by kind of activity" unit="hours" rows={sorted.map((r) => ({ label: r.type, value: r.hours }))} />
      <div className="grid h-80 min-w-0 auto-cols-[minmax(0,1fr)] grid-flow-col gap-1" aria-hidden>
        {sorted.map((r, i) => {
          const { Icon } = TYPE_STYLE[r.type]
          return (
            <div key={r.type} data-poster={r.type} className="flex min-w-0 flex-col">
              <div className="relative flex flex-1 flex-col justify-end">
                <p className="mb-1 text-lg leading-none font-bold tabular-nums">{fmtHours(r.hours)}</p>
                <div
                  className={cn('c-paper relative min-h-1 origin-bottom overflow-hidden rounded-t-lg', intro && 'animate-grow [--grow-from:1_0]')}
                  style={{ height: `${(r.hours / max) * 88}%`, animationDelay: intro ? `${step('bar', i)}ms` : undefined }}
                >
                  <Icon className="absolute bottom-2 left-2 size-7 max-lg:size-6" strokeWidth={1.25} />
                </div>
              </div>
              <p className="mt-2 h-9 text-xs leading-tight tracking-tight [overflow-wrap:anywhere]">{r.type}</p>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function AdminHome(): React.JSX.Element {
  const [breakdown, setBreakdown] = useState<'activity' | 'type'>('activity')
  const q = useQuery('dashboard.impact')
  const pending = useQuery('hours.forReview', 'pending')
  const all = useQuery('activities.list', {})
  const w = useWelcome()
  const end = addDays(today(), 14)
  const review = useReview(pending.data, () => Promise.all([q.reload(), pending.reload()]))
  // The stack stays up after its last card, so Undo and "all checked" have somewhere to be.
  const had = useRef(false)
  if (review.list.length > 0) had.current = true
  return (
    <Page>
      <Loader query={q}>
        {(s) => {
          // The two most pressing, then in date order, so the row reads as time like everything else.
          const need = s.needsPeople.slice(0, 2).sort((a, b) => a.startAt.localeCompare(b.startAt))
          const stack = had.current
          const six = s.hoursByMonth.reduce((t, m) => t + m.hours, 0)
          const upcoming = (all.data ?? []).filter((a) => a.status === 'open' && a.startAt >= today())
          const fortnight = upcoming.filter((a) => a.startAt < end)
          const later = upcoming.length - fortnight.length
          const spots = fortnight.reduce((sum, a) => sum + a.capacity - a.confirmed, 0)
          return (
            <>
              <Masthead
                title="Home"
                sub={s.needsPeople.length > 0 && 'A shift counts when it’s under half full or missing a skill.'}
                actions={
                  <Button size="lg" asChild>
                    <Link to="/admin/activities/new">New activity</Link>
                  </Button>
                }
              >
                <Headline s={s} logs={pending.data ? review.list.length : s.pendingApprovals} />
              </Masthead>

              {(need.length > 0 || stack) && (
                <div className={cn('grid grid-cols-1 gap-x-8 gap-y-6', stack && need.length > 0 && 'grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]')}>
                  {need.length > 0 && (
                    <div className="grid grid-cols-2 gap-6">
                      {need.map((n, i) => (
                        <div key={n.id} {...entrance(w, step('enter', i), 10)} className={cn('flex min-w-0', entrance(w, 0, 10).className)}>
                          <Poster
                            a={n}
                            to={`/admin/activities/${n.id}`}
                            level="h2"
                            className="flex-1"
                            action={
                              <Button size="sm" variant="outline" asChild>
                                <Link to={`/admin/activities/${n.id}`} aria-label={`Find people for ${n.title}`}>Find people</Link>
                              </Button>
                            }
                          >
                            {n.missingSkills.length > 0 && <p>Still needs {n.missingSkills.join(', ')}</p>}
                          </Poster>
                        </div>
                      ))}
                    </div>
                  )}
                  {stack && (
                    <div {...entrance(w, step('enter', 2), 10)} className={cn('min-w-0', need.length === 0 && 'max-w-md', entrance(w, 0, 10).className)}>
                      <ThrowStack review={review} />
                    </div>
                  )}
                </div>
              )}

              <Section
                title="The next two weeks"
                aside={
                  <>
                    {fortnight.length > 0 && `${fmtCount(spots)} ${spots === 1 ? 'spot' : 'spots'} to fill in ${fortnight.length} ${fortnight.length === 1 ? 'activity' : 'activities'}. `}
                    <TextLink to="/admin/activities">{later > 0 ? `${later} more after that` : 'Full calendar'}</TextLink>
                  </>
                }
              >
                {fortnight.length === 0 ? <p className="text-text-2">No shifts planned for these two weeks.</p> : <Board start={today()} weeks={2}>
                  {(day) =>
                    fortnight.filter((a) => a.startAt.startsWith(day))
                      .map((a) => <MiniPoster key={a.id} a={a} to={`/admin/activities/${a.id}`} />)
                  }
                </Board>}
              </Section>

              <Section title="Hours given" aside={<TextLink to="/admin/reports">Make a report</TextLink>}>
                {s.totalApprovedHours === 0 ? (
                  <p className="text-base text-text-2">Approved hours show up here by month and by kind of activity.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-2">
                    <div className="flex flex-col">
                      <p className="mb-6 flex flex-wrap items-end gap-3">
                        <span className="c-num text-[5rem] tabular-nums">
                          <CountUp value={six} format={fmtHours} intro={w} delay={step('meter', 0)} />
                        </span>
                        <span className="-mb-1 text-sm leading-tight font-semibold">
                          hours approved
                          <br />
                          in the last 6 months
                        </span>
                      </p>
                      <MonthBars months={s.hoursByMonth} intro={w} />
                    </div>
                    <div className="min-w-0">
                      <Switch label="Approved hours" value={breakdown} onChange={setBreakdown} options={[
                        { key: 'activity', label: 'Top activities' },
                        { key: 'type', label: 'By type' }
                      ]} />
                      <p className="my-4 text-sm text-text-2">
                        {fmtHours(s.totalApprovedHours)} hours approved all time, from {s.volunteerCount} volunteers
                      </p>
                      {breakdown === 'type' ? (
                        <Skyline rows={s.hoursByType} intro={w} />
                      ) : (
                        <ol className="space-y-4">
                          {s.topActivities.map((a) => (
                            <li key={a.title} data-poster={a.type}>
                              <p className="flex items-baseline justify-between gap-3 text-sm font-semibold">
                                <span className="[overflow-wrap:anywhere]">{a.title}</span>
                                <span className="shrink-0 tabular-nums">{fmtHours(a.hours)} h</span>
                              </p>
                              <div className="mt-1.5 h-3 rounded-full bg-track" aria-hidden>
                                <div className="h-full rounded-full bg-[var(--m)]" style={{ width: a.hours / s.topActivities[0]!.hours * 100 + '%' }} />
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                )}
              </Section>
            </>
          )
        }}
      </Loader>
    </Page>
  )
}
