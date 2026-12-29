/** PROTOTYPE variant G, volunteer home: your next shift, your hours, flyers to pull a tab off, then two weeks of calendar. */
import { useRef } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/page'
import { CalendarButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { TallyMarks } from '@/components/journey'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, hoursText, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation, VolunteerDashboard as Data } from '@shared/types'
import { BigFlyer } from '../flyer'
import { Board, Masthead, MiniPoster, Page, Poster, Reasons, Section, Sheet, standing, TextLink, addDays, dayWord } from '../kit'
import { usePull } from '../pull'

function NextUp({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  const pull = usePull(a, reload)
  return <BigFlyer className="h-full" a={a} to={`/activities/${a.id}`} pull={pull} actions={<CalendarButton activityId={a.id} size="default" />} />
}

/** Approved hours against the goal, and any finished shifts still owed hours: one topic, one sheet. */
function Hours({ d, welcome }: { d: Data; welcome: boolean }): React.JSX.Element {
  const left = Math.max(0, d.hourGoal - d.approvedHours)
  return (
    <Sheet className="flex h-full flex-col">
      <div className="flex-1 p-6">
        <p className="flex flex-wrap items-end gap-3">
          <span className={cn('c-num tabular-nums', fmtHours(d.approvedHours).length > 5 ? 'text-[3.5rem]' : 'text-[5rem]')}>
            <CountUp value={d.approvedHours} format={fmtHours} intro={welcome} delay={step('meter', 0)} />
          </span>
          <span className="-mb-1 text-sm leading-tight font-semibold">
            of {fmtHours(d.hourGoal)} hours
            <br />
            approved
          </span>
        </p>
        <div className="max-w-56 pt-5">
          <TallyMarks approved={d.approvedHours} pending={d.pendingHours} goal={d.hourGoal} intro={welcome} />
        </div>
        <p className="pt-3 text-sm text-text-2">
          {d.pendingHours > 0 && `${fmtHours(d.pendingHours)} waiting for a coordinator. `}
          {left > 0 ? `${hoursText(left)} to go.` : <TextLink to="/certificate">Goal reached. Get my certificate</TextLink>}
        </p>
      </div>
      {d.toLog.slice(0, 2).map((s) => {
        const back = d.logs.filter((l) => l.activityId === s.activityId && l.status === 'rejected').sort((x, y) => y.id - x.id)[0]
        return (
          <div key={s.activityId} className="flex items-center justify-between gap-4 border-t px-6 py-4">
            <div className="min-w-0 text-sm">
              <h2 className="text-base leading-tight font-semibold [overflow-wrap:anywhere]">{s.title}</h2>
              <p className="mt-0.5 text-text-2 [overflow-wrap:anywhere]">{back ? `Sent back: ${back.reviewNote}` : `Finished ${fmtDay(s.startAt)}`}</p>
            </div>
            <Button className="shrink-0" asChild>
              <Link to={`/hours?shift=${s.activityId}`} aria-label={`${back ? 'Log hours again' : 'Log hours'} for ${s.title}`}>{back ? 'Log again' : 'Log hours'}</Link>
            </Button>
          </div>
        )
      })}
      {d.toLog.length > 2 && <p className="border-t px-6 py-3 text-sm"><TextLink to="/hours">{d.toLog.length - 2} more to log</TextLink></p>}
    </Sheet>
  )
}

/** A suggestion you just signed up for stays where it hung, so the tab you pulled doesn't take the flyer with it. */
function useSuggestions(d: Data | undefined): { r: Recommendation; a: Activity }[] {
  const order = useRef(new Map<number, Recommendation>())
  if (!d) return []
  for (const r of d.recommendations) order.current.set(r.activity.id, r)
  const mine = new Map(d.upcoming.map((a) => [a.id, a]))
  const open = new Set(d.recommendations.map((r) => r.activity.id))
  return [...order.current.values()]
    .filter((r) => mine.has(r.activity.id) || open.has(r.activity.id))
    .map((r) => ({ r, a: mine.get(r.activity.id) ?? r.activity }))
    .slice(0, 3)
}

export function VolunteerHome(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const picks = useSuggestions(q.data)
  return (
    <Page>
      <Loader query={q} skeleton="home">
        {(d) => {
          const next = d.upcoming.find((a) => a.mySignup === 'confirmed') ?? d.upcoming[0]
          const mine = new Set(d.upcoming.map((a) => a.id))
          const recs = d.recommendations.filter((r) => !mine.has(r.activity.id))
          const end = addDays(today(), 14)
          const onBoard = d.upcoming.some((a) => a.startAt < end) || recs.some((r) => r.activity.startAt < end)
          const later = d.upcoming.filter((a) => a.startAt >= end).length
          const rise = (i: number): ReturnType<typeof entrance> => entrance(welcome, step('enter', i), 10)
          return (
            <>
              <Masthead title="Home">
                {!next
                  ? 'Nothing booked yet'
                  : next.mySignup === 'confirmed'
                    ? `You’re on for ${dayWord(next.startAt)}`
                    : `You’re on the waitlist for ${dayWord(next.startAt)}`}
              </Masthead>

              <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] gap-6">
                <div {...rise(0)}>
                  {next ? (
                    <NextUp a={next} reload={q.reload} />
                  ) : (
                    <Sheet className="flex h-full min-h-64 flex-col items-start justify-center p-7">
                      <p className="max-w-[24ch] text-2xl font-semibold">Pull a tab off a flyer and your shift goes here.</p>
                      <Button className="mt-5" asChild><Link to="/activities">Find a shift</Link></Button>
                    </Sheet>
                  )}
                </div>
                <div {...rise(1)}><Hours d={d} welcome={welcome} /></div>
              </div>

              <Section title="Suggested for you" aside={<TextLink to="/profile">Change my skills and free times</TextLink>}>
                {picks.length === 0 ? (
                  <p className="text-base text-text-2">Nothing fits well right now. <TextLink to="/activities">See every shift</TextLink></p>
                ) : (
                  <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${picks.length}, minmax(0, 1fr))` }}>
                    {picks.map(({ r, a }, i) => (
                      <div key={a.id} {...rise(i + 2)} className={cn('flex min-w-0', rise(i + 2).className)}>
                        <Poster a={a} to={`/activities/${a.id}`} wide={picks.length < 3} onJoin={q.reload} className="flex-1">
                          <Reasons r={r} />
                        </Poster>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="The next two weeks" aside={<TextLink to="/shifts">{later > 0 ? `${later} more after that` : 'All my shifts'}</TextLink>}>
                {!onBoard ? (
                  <p className="text-base text-text-2">No shifts in the next two weeks. <TextLink to="/activities">Find a shift</TextLink></p>
                ) : (
                  <Board start={today()} weeks={2}>
                    {(day) => (
                      <>
                        {d.upcoming.filter((a) => a.startAt.startsWith(day)).map((a) => (
                          <MiniPoster key={a.id} a={a} note={standing(a)} to={`/activities/${a.id}`} />
                        ))}
                        {recs.filter((r) => r.activity.startAt.startsWith(day)).map((r) => (
                          <MiniPoster key={r.activity.id} a={r.activity} look="outline" note="Suggested" to={`/activities/${r.activity.id}`} />
                        ))}
                      </>
                    )}
                  </Board>
                )}
              </Section>
            </>
          )
        }}
      </Loader>
    </Page>
  )
}
