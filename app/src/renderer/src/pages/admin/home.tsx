/** Coordinator home: the shifts most short of people beside the hour logs, then the calendar, then hours given. */
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ChartTable, Loader } from '@/components/page'
import { MonthBars } from '@/components/month-bars'
import { CountUp } from '@/components/count-up'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtCount, fmtHours, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { ActivityType, ImpactStats, ShiftNeed } from '@shared/types'
import { Board, Masthead, MiniFlyer, Page, Flyer, Section, Panel, Row, Rows, Switch, TextLink, addDays, spotsText } from '@/components/kit'
import { ReviewStack } from '@/components/review-stack'

const byDate = (a: ShiftNeed, b: ShiftNeed): number => a.startAt.localeCompare(b.startAt)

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
      <ChartTable caption={caption} rows={rows.map((r) => ({ label: r.label, value: r.hours }))} />
      <ol className="space-y-4" aria-hidden>
        {rows.map((r, i) => (
          <li key={r.label} data-activity={r.type}>
            <p className="flex items-baseline justify-between gap-3 text-sm font-semibold">
              <span className="min-w-0 truncate" title={r.label}>{r.label}</span>
              <span className="shrink-0 tabular-nums">{fmtHours(r.hours)}</span>
            </p>
            <div className="mt-1.5 h-2.5 rounded-full bg-track">
              <div
                className={cn('h-full origin-left rounded-full bg-[var(--bar)]', intro && 'animate-grow')}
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
  const [introBars, setIntroBars] = useState(w)
  const [instant, setInstant] = useState(false)
  // Hours given sits below the window: its once-per-login numbers and bars wait until someone scrolls to them.
  const [seen, setSeen] = useState(false)
  const watch = useCallback((el: HTMLElement | null) => {
    if (!el) return
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const wait = introBars && !seen
  const held = wait ? 'opacity-0' : undefined // a new key when it ends, so each piece starts from zero
  const end = addDays(today(), 14)
  return (
    <Page>
      <Loader query={q}>
        {(s) => {
          // The most pressing, then in date order, so the row reads as time like everything else.
          const need = s.needsPeople.slice(0, 2).sort(byDate)
          const alsoNeed = s.needsPeople.slice(2, 5).sort(byDate)
          const six = s.hoursByMonth.reduce((t, m) => t + m.hours, 0)
          const upcoming = (all.data ?? []).filter((a) => a.status === 'open' && a.startAt >= today())
          const fortnight = upcoming.filter((a) => a.startAt < end)
          const later = upcoming.length - fortnight.length
          const spots = fortnight.reduce((sum, a) => sum + a.capacity - a.confirmed, 0)
          const figure = (value: number, format = fmtHours, beat = 0): React.JSX.Element | string =>
            instant ? format(value) : <span key={`${wait}${beat}`} className={held}><CountUp value={value} format={format} intro={introBars && seen} delay={step('enter', beat)} /></span>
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
                      {s.needsPeople.length > need.length && <span className="px-3 text-sm"><TextLink to="/admin/activities">See all shifts</TextLink></span>}
                      <Button size="lg" variant={s.pendingApprovals ? 'outline' : 'default'} asChild>
                        <Link to="/admin/activities/new">New shift</Link>
                      </Button>
                    </>
                  }
                >
                  {headline(s)}
                </Masthead>
              </div>

              {/* Two grids, so opening Send back beside the flyers doesn't stretch them. */}
              <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-start gap-x-5 gap-y-10 max-md:grid-cols-1 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
                <div className="col-span-2 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 max-md:col-span-1 max-md:grid-cols-1 lg:min-h-[25.5rem]">
                {need.map((n, i) => (
                  <div key={n.id} {...rise(1 + i, 14, 'flex min-w-0')}>
                    <Flyer
                      a={n}
                      to={`/admin/activities/${n.id}`}
                      preview={all.data?.find((a) => a.id === n.id)}
                      level="h2"
                      className="flex-1"
                      action={
                        <Button size="sm" asChild>
                          <Link to={`/admin/activities/${n.id}`} state={{ findPeople: true }} aria-label={`Find people for ${n.title}`}>Find people</Link>
                        </Button>
                      }
                    >
                      {n.missingSkills.length > 0 && <p>Still needs {n.missingSkills.join(', ')}</p>}
                    </Flyer>
                  </div>
                ))}
                {need.length === 0 && (
                  <Panel className="col-span-2 max-md:col-span-1 flex flex-col items-start justify-center p-8">
                    <p className="type-name">{s.upcomingActivities === 0 ? 'Add a shift to get started' : 'Nothing needs you here'}</p>
                    <p className="mt-2 max-w-[44ch] text-sm text-text-2">
                      {s.upcomingActivities === 0
                        ? 'It shows up here until enough people join.'
                        : 'Each shift is at least half full and has the skills it needs.'}
                    </p>
                  </Panel>
                )}
                </div>
                <div {...rise(3, 14, 'flex min-w-0 flex-col max-lg:col-span-2 max-md:col-span-1 lg:pl-5')}>
                  <ReviewStack onChange={(keyboard) => {
                    setInstant(keyboard)
                    setIntroBars(false)
                    void q.reload()
                  }} />
                </div>
              </div>

              {alsoNeed.length > 0 && (
                <div {...rise(4, 10)}>
                <Section title="Also short of people" aside={s.needsPeople.length > 5 && <TextLink to="/admin/activities">{`${fmtCount(s.needsPeople.length - 5)} more`}</TextLink>}>
                  <Rows>
                    {alsoNeed.map((n) => (
                      <Row key={n.id} type={n.type} stamp={n.startAt} title={n.title} to={`/admin/activities/${n.id}`} meta={n.missingSkills.length > 0 && `Still needs ${n.missingSkills.join(', ')}`}>
                        <span className="font-semibold tabular-nums">{spotsText(n)}</span>
                      </Row>
                    ))}
                  </Rows>
                </Section>
                </div>
              )}

              <div {...rise(5, 10)}>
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
                          .map((a) => <MiniFlyer key={a.id} a={a} to={`/admin/activities/${a.id}`} preview={a} />)
                      }
                    </Board>
                  )}
                </Section>
              </div>

              <Section title="Hours given" aside={<TextLink to="/admin/reports">Make a report</TextLink>}>
                {s.totalApprovedHours === 0 ? (
                  <p className="text-base text-text-2">Approved hours show up here by month and by type.</p>
                ) : (
                  <div ref={watch} className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 max-md:grid-cols-1">
                    <div className="flex min-w-0">
                      <Panel className="flex min-w-0 flex-1 flex-col p-6">
                        <p className="mb-7 flex flex-wrap items-end gap-3 pt-1">
                          <span className="type-figure text-[4.5rem] tabular-nums">
                            {figure(six)}
                          </span>
                          <span className="-mb-1 text-sm leading-tight font-semibold">
                            {six === 1 ? 'hour' : 'hours'} approved
                            <br />
                            in the last 6 months
                          </span>
                        </p>
                        <div key={String(wait)} className={held}><MonthBars months={s.hoursByMonth} intro={introBars && seen} /></div>
                      </Panel>
                    </div>
                    <div className="flex min-w-0">
                      <Panel className="flex min-w-0 flex-1 flex-col p-6">
                        <Switch
                          label="Approved hours"
                          value={breakdown}
                          onChange={(value) => {
                            setIntroBars(false)
                            setBreakdown(value)
                          }}
                          options={[
                            { key: 'activity', label: 'Top shifts' },
                            { key: 'type', label: 'By type' }
                          ]}
                        />
                        <p className="mt-4 mb-5 text-sm text-text-2">
                          {figure(s.totalApprovedHours)} {s.totalApprovedHours === 1 ? 'hour' : 'hours'} all time, from{' '}
                          {figure(s.volunteerCount, fmtCount, 1)} {s.volunteerCount === 1 ? 'volunteer' : 'volunteers'}
                        </p>
                        {breakdown === 'type' ? (
                          <HourBars caption="Approved hours by type" intro={false} rows={[...s.hoursByType].sort((a, b) => b.hours - a.hours).map((r) => ({ label: r.type, type: r.type, hours: r.hours }))} />
                        ) : (
                          <div key={String(wait)} className={held}><HourBars caption="Approved hours by shift" intro={introBars && seen} rows={s.topActivities.map((a) => ({ label: a.title, type: a.type, hours: a.hours }))} /></div>
                        )}
                      </Panel>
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
