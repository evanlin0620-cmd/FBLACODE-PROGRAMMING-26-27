/** PROTOTYPE variant E, coordinator home: the shifts most short of people beside the hour logs, then the calendar, then hours given. */
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ChartTable, Loader } from '@/components/page'
import { MonthBars } from '@/components/month-bars'
import { CountUp } from '@/components/count-up'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtCount, fmtHours, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { ActivityType, ImpactStats } from '@shared/types'
import { Board, Masthead, MiniPoster, Page, Poster, Section, Sheet, Switch, TextLink, addDays } from '../kit'
import { ReviewStack } from './review-stack'

function headline(s: ImpactStats): string {
  const n = s.needsPeople.length
  if (n) return `${n} ${n === 1 ? 'shift needs' : 'shifts need'} people`
  return s.upcomingActivities === 0 ? 'Nothing planned yet' : 'Every shift is in good shape'
}

/** Hours by activity or by kind, longest first. The bars grow from the left once per login. */
function HourBars({ rows, caption, intro }: { rows: { label: string; type: ActivityType; hours: number }[]; caption: string; intro: boolean }): React.JSX.Element {
  const max = Math.max(1, ...rows.map((r) => r.hours))
  return (
    <>
      <ChartTable caption={caption} unit="hours" rows={rows.map((r) => ({ label: r.label, value: r.hours }))} />
      <ol className="space-y-4" aria-hidden>
        {rows.map((r, i) => (
          <li key={r.label} data-poster={r.type}>
            <p className="flex items-baseline justify-between gap-3 text-sm font-semibold">
              <span className="min-w-0 truncate" title={r.label}>{r.label}</span>
              <span className="shrink-0 tabular-nums">{fmtHours(r.hours)}</span>
            </p>
            <div className="mt-1.5 h-2.5 rounded-full bg-track">
              <div
                className={cn('h-full origin-left rounded-full bg-[var(--p)]', intro && 'animate-grow')}
                style={{ width: `${(r.hours / max) * 100}%`, animationDelay: intro ? `${step('bar', i)}ms` : undefined }}
              />
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

export function AdminHome(): React.JSX.Element {
  const [breakdown, setBreakdown] = useState<'activity' | 'type'>('activity')
  const q = useQuery('dashboard.impact')
  const all = useQuery('activities.list', {})
  const w = useWelcome()
  const end = addDays(today(), 14)
  return (
    <Page>
      <Loader query={q}>
        {(s) => {
          // The most pressing, then in date order, so the row reads as time like everything else.
          const need = s.needsPeople.slice(0, 2).sort((a, b) => a.startAt.localeCompare(b.startAt))
          const six = s.hoursByMonth.reduce((t, m) => t + m.hours, 0)
          const upcoming = (all.data ?? []).filter((a) => a.status === 'open' && a.startAt >= today())
          const fortnight = upcoming.filter((a) => a.startAt < end)
          const later = upcoming.length - fortnight.length
          const spots = fortnight.reduce((sum, a) => sum + a.capacity - a.confirmed, 0)
          const rise = (i: number, px = 8, c?: string): ReturnType<typeof entrance> => {
            const e = entrance(w, step('enter', i), px)
            return { ...e, className: cn(c, e.className) }
          }
          return (
            <>
              <div {...rise(0, 6)}>
                <Masthead
                  title="Home"
                  sub={need.length > 0 && 'Under half full or missing a skill. The most urgent are here.'}
                  actions={
                    <>
                      {s.needsPeople.length > need.length && <span className="px-3 text-sm"><TextLink to="/admin/activities">See all activities</TextLink></span>}
                      <Button size="lg" variant={s.pendingApprovals ? 'outline' : 'default'} asChild>
                        <Link to="/admin/activities/new">New activity</Link>
                      </Button>
                    </>
                  }
                >
                  {headline(s)}
                </Masthead>
              </div>

              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-stretch gap-x-5 gap-y-10 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
                {need.map((n, i) => (
                  <div key={n.id} {...rise(1 + i, 14, 'flex min-w-0')}>
                    <Poster
                      a={n}
                      to={`/admin/activities/${n.id}`}
                      level="h2"
                      className="flex-1"
                      action={
                        <Button size="sm" asChild>
                          <Link to={`/admin/activities/${n.id}`} aria-label={`Find volunteers for ${n.title}`}>Find people</Link>
                        </Button>
                      }
                    >
                      {n.missingSkills.length > 0 && <p>Still needs {n.missingSkills.join(', ')}</p>}
                    </Poster>
                  </div>
                ))}
                {need.length === 0 && (
                  <Sheet className="col-span-2 flex flex-col items-start justify-center p-8">
                    <p className="c-title">{s.upcomingActivities === 0 ? 'Add an activity to get started' : 'Nothing needs you here'}</p>
                    <p className="mt-2 max-w-[44ch] text-sm text-text-2">
                      {s.upcomingActivities === 0
                        ? 'It shows up here until enough people join.'
                        : 'Each shift is at least half full and has the skills it needs.'}
                    </p>
                  </Sheet>
                )}
                <div {...rise(4, 14, cn('flex min-w-0 flex-col max-lg:col-span-2 lg:pl-5', need.length === 1 && 'lg:col-start-3'))}>
                  <ReviewStack onChange={() => void q.reload()} />
                </div>
              </div>

              <div {...rise(6, 10)}>
                <Section
                  title="The next two weeks"
                  aside={
                    <>
                      {fmtCount(spots)} {spots === 1 ? 'spot' : 'spots'} to fill.{' '}
                      <TextLink to="/admin/activities">{later > 0 ? `${later} more after that` : 'Full calendar'}</TextLink>
                    </>
                  }
                >
                  {fortnight.length === 0 ? (
                    <p className="text-text-2">No shifts planned for these two weeks.</p>
                  ) : (
                    <Board start={today()} weeks={2}>
                      {(day) =>
                        fortnight
                          .filter((a) => a.startAt.startsWith(day))
                          .map((a) => <MiniPoster key={a.id} a={a} to={`/admin/activities/${a.id}`} />)
                      }
                    </Board>
                  )}
                </Section>
              </div>

              <Section title="Hours given" aside={<TextLink to="/admin/reports">Make a report</TextLink>}>
                {s.totalApprovedHours === 0 ? (
                  <p className="text-base text-text-2">Approved hours show up here by month and by kind of activity.</p>
                ) : (
                  <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5">
                    <div {...rise(7, 8, 'flex min-w-0')}>
                      <Sheet className="flex flex-1 flex-col p-6">
                        <p className="mb-7 flex flex-wrap items-end gap-3 pt-1">
                          <span className="c-num text-[4.5rem] tabular-nums">
                            <CountUp value={six} format={fmtHours} intro={w} delay={step('figure', 0)} />
                          </span>
                          <span className="-mb-1 text-sm leading-tight font-semibold">
                            hours approved
                            <br />
                            in the last 6 months
                          </span>
                        </p>
                        <MonthBars months={s.hoursByMonth} intro={w} />
                      </Sheet>
                    </div>
                    <div {...rise(8, 8, 'flex min-w-0')}>
                      <Sheet className="flex flex-1 flex-col p-6">
                        <Switch
                          label="Approved hours"
                          value={breakdown}
                          onChange={setBreakdown}
                          options={[
                            { key: 'activity', label: 'Top activities' },
                            { key: 'type', label: 'By kind' }
                          ]}
                        />
                        <p className="mt-4 mb-5 text-sm text-text-2">
                          {fmtHours(s.totalApprovedHours)} hours all time, from {s.volunteerCount} volunteers
                        </p>
                        {breakdown === 'type' ? (
                          <HourBars caption="Approved hours by kind of activity" intro={false} rows={[...s.hoursByType].sort((a, b) => b.hours - a.hours).map((r) => ({ label: r.type, type: r.type, hours: r.hours }))} />
                        ) : (
                          <HourBars caption="Approved hours by activity" intro={w} rows={s.topActivities.map((a) => ({ label: a.title, type: a.type, hours: a.hours }))} />
                        )}
                      </Sheet>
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
