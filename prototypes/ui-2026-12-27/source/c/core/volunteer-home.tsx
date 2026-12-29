/** PROTOTYPE variant C, volunteer home: your next shift as one big flyer, then two weeks of calendar. */
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/page'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { TallyMarks, When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtRange, hoursText, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { Activity, VolunteerDashboard as Data } from '@shared/types'
import { Board, DateMark, Masthead, MiniPoster, Page, Poster, Reasons, Section, Sheet, spotsText, standing, TearTabs, TextLink, addDays, dayWord } from '../kit'

/** The next shift at full size: the date, what it is, and its tabs with yours marked. */
function NextUp({ a }: { a: Activity }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  return (
    <article data-poster={a.type} className="c-poster flex h-full min-w-0 flex-col">
      <div className="c-paper relative flex flex-1 flex-col overflow-hidden p-6 lg:p-7">
        <Icon className="absolute top-6 right-6 size-28 lg:size-36" strokeWidth={0.9} aria-hidden />
        <DateMark stamp={a.startAt} size="clamp(7rem, 13vw, 11rem)" className="pt-3" />
        <h2 className="mt-7 max-w-[16ch] text-3xl leading-none font-bold tracking-tight [overflow-wrap:anywhere] lg:text-4xl">
          {a.title}
        </h2>
        <p className="mt-3 text-base">
          <span className="font-semibold tabular-nums">{fmtRange(a.startAt, a.endAt)}</span>, <When stamp={a.startAt} />
          <span className="block [overflow-wrap:anywhere]">{a.location}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
          <p className="text-sm font-semibold">
            <span className="block">{standing(a)}</span>
            {spotsText(a)}
          </p>
          <div className="flex flex-wrap gap-2">
            <CalendarButton activityId={a.id} size="default" />
            <Button asChild>
              <Link to={`/activities/${a.id}`}>Shift details</Link>
            </Button>
          </div>
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={44} />
    </article>
  )
}

/** Finished shifts with no hours yet: the loudest thing on the page, because credit is lost without it. */
function ToLog({ d }: { d: Data }): React.JSX.Element | null {
  if (d.toLog.length === 0) return null
  return (
    <section aria-label="Hours to log" className="c-ink divide-y">
      {d.toLog.slice(0, 2).map((s) => {
        const back = d.logs
          .filter((l) => l.activityId === s.activityId && l.status === 'rejected')
          .sort((x, y) => y.id - x.id)[0]
        return (
          <div key={s.activityId} className="p-5">
            <h2 className="c-title [overflow-wrap:anywhere]">
              {back ? `${s.title} hours were sent back` : `You finished ${s.title}`}
            </h2>
            <p className="mt-1.5 text-sm text-text-2 [overflow-wrap:anywhere]">
              {back ? back.reviewNote : `${fmtDay(s.startAt)}. Log your hours to get credit.`}
            </p>
            <Button className="mt-4" asChild>
              <Link to={`/hours?shift=${s.activityId}`}>{back ? 'Log again' : 'Log hours'}</Link>
            </Button>
          </div>
        )
      })}
      {d.toLog.length > 2 && (
        <p className="px-5 py-3 text-sm">
          <TextLink to="/hours">{d.toLog.length - 2} more to log</TextLink>
        </p>
      )}
    </section>
  )
}

export function VolunteerHome(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  return (
    <Page>
      <Loader query={q} skeleton="home">
        {(d) => {
          const next = d.upcoming.find((a) => a.mySignup === 'confirmed') ?? d.upcoming[0]
          const mine = new Set(d.upcoming.map((a) => a.id))
          const recs = d.recommendations.filter((r) => !mine.has(r.activity.id))
          const left = Math.max(0, d.hourGoal - d.approvedHours)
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

              <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
                <div {...rise(0)}>
                  {next ? (
                    <NextUp a={next} />
                  ) : (
                    <Sheet className="flex h-full min-h-48 flex-col items-start justify-center p-7">
                      <p className="max-w-[24ch] text-2xl font-semibold">Pick a shift and it goes up here.</p>
                      <Button className="mt-5" asChild>
                        <Link to="/activities">Find a shift</Link>
                      </Button>
                    </Sheet>
                  )}
                </div>
                <div {...rise(1)} className={cn('flex flex-col gap-5', rise(1).className)}>
                  <ToLog d={d} />
                  <Sheet className="flex flex-1 flex-col justify-center p-5">
                    <p className="flex flex-wrap items-end gap-3">
                      <span className="c-num text-[clamp(3rem,7vw,6.5rem)] tabular-nums">
                        <CountUp value={d.approvedHours} format={fmtHours} intro={welcome} delay={step('meter', 0)} />
                      </span>
                      <span className="-mb-1 text-sm leading-tight font-semibold">
                        of {fmtHours(d.hourGoal)} hours
                        <br />
                        approved
                      </span>
                    </p>
                    <div className="pt-6">
                      <TallyMarks approved={d.approvedHours} pending={d.pendingHours} goal={d.hourGoal} intro={welcome} />
                    </div>
                    <p className="pt-4 text-sm text-text-2">
                      {d.pendingHours > 0 && `${fmtHours(d.pendingHours)} waiting for a coordinator. `}
                      {left > 0 ? (
                        `${hoursText(left)} to go.`
                      ) : (
                        <TextLink to="/certificate">Goal reached. Get my certificate</TextLink>
                      )}
                    </p>
                  </Sheet>
                </div>
              </div>

              <Section
                title="The next two weeks"
                aside={
                  <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
                    <span className="flex items-center gap-2">
                      <span className="size-3.5 rounded-full bg-foreground" aria-hidden /> Your shift
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="size-3.5 rounded-full border-2 border-foreground" aria-hidden /> Suggested
                    </span>
                    <TextLink to="/shifts">
                      {later > 0 ? `${later} more after that` : 'All my shifts'}
                    </TextLink>
                  </span>
                }
              >
                {!onBoard ? (
                <p className="text-base text-text-2">No shifts in the next two weeks. <TextLink to="/activities">Find a shift</TextLink></p>
              ) : <Board start={today()} weeks={2}>
                  {(day) => (
                    <>
                      {d.upcoming
                        .filter((a) => a.startAt.startsWith(day))
                        .map((a) => (
                          <MiniPoster key={a.id} a={a} note={standing(a)} to={`/activities/${a.id}`} />
                        ))}
                      {recs
                        .filter((r) => r.activity.startAt.startsWith(day))
                        .map((r) => (
                          <MiniPoster
                            key={r.activity.id}
                            a={r.activity}
                            look="outline"
                            note={'Suggested'}
                            to={`/activities/${r.activity.id}`}
                          />
                        ))}
                    </>
                  )}
                </Board>}
              </Section>

              <Section title="Suggested for you" aside={<TextLink to="/profile">Change my skills and free times</TextLink>}>
                {recs.length === 0 ? (
                  <p className="text-base text-text-2">
                    Nothing fits well right now. <TextLink to="/activities">See every shift</TextLink>
                  </p>
                ) : (
                  <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${Math.min(3, recs.length)}, minmax(0, 1fr))` }}>
                    {recs.map((r) => (
                      <Poster
                        key={r.activity.id}
                        a={r.activity}
                        to={`/activities/${r.activity.id}`}
                        flag="Suggested"
                        wide={recs.length < 3}
                        action={<SignupButton activity={r.activity} onChange={q.reload} size="sm" />}
                      >
                        <Reasons r={r} />
                      </Poster>
                    ))}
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
