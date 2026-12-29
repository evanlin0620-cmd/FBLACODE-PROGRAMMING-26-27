/** PROTOTYPE variant E, volunteer home: your next shift as one big flyer beside your hours, then two weeks of calendar. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/page'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { TallyMarks, When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtRange, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation, VolunteerDashboard as Data } from '@shared/types'
import { Board, DateMark, Flyers, Masthead, MiniPoster, Page, Poster, Reasons, Section, Sheet, spotsText, standing, TearTabs, TextLink, addDays, dayWord, flight, useFlight } from '../kit'
import { FlyerSheet } from '../sheet'

/** The next shift at full size: the date, what it is, and its tabs with yours marked. */
function NextUp({ a, held }: { a: Activity; held: boolean }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const fly = useFlight()
  const to = `/activities/${a.id}`
  return (
    <article data-poster={a.type} className="c-poster flex h-full min-w-0 flex-col" style={held ? undefined : flight(a.id)}>
      <div className="c-paper flex flex-1 flex-col p-7 max-lg:p-6">
        <div className="flex items-start justify-between gap-4">
          <DateMark stamp={a.startAt} size="clamp(6.5rem, 11vw, 9rem)" className="pt-2" />
          <Icon className="size-28 shrink-0 max-lg:size-20" strokeWidth={1} aria-hidden />
        </div>
        <h2 className="mt-8 text-3xl leading-none font-bold tracking-tight [overflow-wrap:anywhere]">{a.title}</h2>
        <p className="mt-3 text-base">
          <span className="font-semibold tabular-nums">{fmtRange(a.startAt, a.endAt)}</span>, <When stamp={a.startAt} />
          <span className="block [overflow-wrap:anywhere]">{a.location}</span>
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
          <p className="text-sm font-semibold">
            <span className="block">{standing(a)}</span>
            {spotsText(a)}
          </p>
          <div className="flex flex-wrap gap-2">
            {a.mySignup === 'confirmed' && <CalendarButton activityId={a.id} size="default" />}
            <Button asChild>
              <Link to={to} state={{ preview: a }} onClick={(e) => fly(e, to, a)}>Shift details</Link>
            </Button>
          </div>
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={40} />
    </article>
  )
}

/** Approved hours, the tally, and any finished shift still owed hours: one topic, one panel. */
function HoursPanel({ d, intro }: { d: Data; intro: boolean }): React.JSX.Element {
  const left = Math.max(0, d.hourGoal - d.approvedHours)
  return (
    <Sheet className="flex h-full flex-col p-6 max-lg:p-5">
      <h2 className="sr-only">My hours</h2>
      <p className="flex flex-wrap items-end gap-x-3 gap-y-2 pt-1">
        <span className="c-num text-[5.5rem] tabular-nums max-lg:text-[4.5rem]">
          <CountUp value={d.approvedHours} format={fmtHours} intro={intro} delay={step('meter', 0)} />
        </span>
        <span className="-mb-1 text-sm leading-tight font-semibold">
          {d.approvedHours > d.hourGoal ? 'hours approved,' : `of ${fmtHours(d.hourGoal)} hours`}
          <br />
          {d.approvedHours > d.hourGoal ? `past your ${fmtHours(d.hourGoal)}` : 'approved'}
        </span>
      </p>
      <div className="max-w-[12.5rem] pt-6">
        <TallyMarks approved={d.approvedHours} pending={d.pendingHours} goal={d.hourGoal} intro={intro} />
      </div>
      <p className="pt-4 text-sm text-text-2">
        {d.pendingHours > 0 && `${fmtHours(d.pendingHours)} waiting for a coordinator. `}
        {left > 0 ? `${fmtHours(left)} to go.` : <TextLink to="/certificate">Goal reached. Get my certificate</TextLink>}
      </p>
      {d.toLog.length > 0 && (
        <section aria-label="Hours to log" className="mt-auto pt-6">
          <ul className="space-y-4 border-t pt-5">
            {d.toLog.slice(0, 2).map((s) => {
              const back = d.logs
                .filter((l) => l.activityId === s.activityId && l.status === 'rejected')
                .sort((x, y) => y.id - x.id)[0]
              return (
                <li key={s.activityId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <p className="min-w-0 flex-1 basis-36 text-sm text-text-2 [overflow-wrap:anywhere]">
                    <span className="block text-base font-semibold text-foreground">{s.title}</span>
                    {back ? `Sent back: ${back.reviewNote}` : `Finished ${fmtDay(s.startAt)}`}
                  </p>
                  <Button asChild>
                    <Link to={`/hours?shift=${s.activityId}`}>{back ? 'Log again' : 'Log hours'}</Link>
                  </Button>
                </li>
              )
            })}
          </ul>
          {d.toLog.length > 2 && <p className="pt-4 text-sm"><TextLink to="/hours">{d.toLog.length - 2} more to log</TextLink></p>}
        </section>
      )}
    </Sheet>
  )
}

export function VolunteerHome(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const [open, setOpen] = useState<{ a: Activity; r?: Recommendation } | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const show = (a: Activity, r?: Recommendation) => (el: HTMLElement) => {
    opener.current = el
    setOpen({ a, r })
  }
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
          // Once per login the page settles in top to bottom; the lead rises furthest, so the wave isn't a metronome.
          const rise = (i: number, px = 8): ReturnType<typeof entrance> => entrance(welcome, step('enter', i), px)
          const row = (i: number, px?: number, c?: string): ReturnType<typeof entrance> => {
            const e = rise(i, px)
            return { ...e, className: cn(c, e.className) }
          }
          return (
            <>
              <div {...rise(0, 6)}>
                <Masthead title="Home">
                  {!next
                    ? 'Nothing booked yet'
                    : next.mySignup === 'confirmed'
                      ? `You’re on for ${dayWord(next.startAt)}`
                      : `You’re on the waitlist for ${dayWord(next.startAt)}`}
                </Masthead>
              </div>

              <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5">
                <div {...rise(1, 14)}>
                  {next ? (
                    <NextUp a={next} held={open?.a.id === next.id} />
                  ) : (
                    <Sheet className="flex h-full min-h-80 flex-col items-start justify-center p-8">
                      <p className="c-h2 max-w-[24ch]">Pick a shift and it goes up here.</p>
                      <Button className="mt-5" asChild>
                        <Link to="/activities">Find a shift</Link>
                      </Button>
                    </Sheet>
                  )}
                </div>
                <div {...rise(3, 14)}>
                  <HoursPanel d={d} intro={welcome} />
                </div>
              </div>

              <div {...rise(5, 10)}>
                <Section
                  title="The next two weeks"
                  aside={<TextLink to="/shifts">{later > 0 ? `${later} more after that` : 'All my shifts'}</TextLink>}
                >
                  {!onBoard ? (
                    <p className="text-base text-text-2">No shifts in the next two weeks. <TextLink to="/activities">Find a shift</TextLink></p>
                  ) : (
                    <>
                      <Board start={today()} weeks={2}>
                        {(day) => (
                          <>
                            {d.upcoming
                              .filter((a) => a.startAt.startsWith(day))
                              .map((a) => (
                                <MiniPoster key={a.id} a={a} note={standing(a)} to={`/activities/${a.id}`} onOpen={show(a)} />
                              ))}
                            {recs
                              .filter((r) => r.activity.startAt.startsWith(day))
                              .map((r) => (
                                <MiniPoster key={r.activity.id} a={r.activity} look="outline" note="Suggested" to={`/activities/${r.activity.id}`} onOpen={show(r.activity, r)} />
                              ))}
                          </>
                        )}
                      </Board>
                    </>
                  )}
                </Section>
              </div>

              <Section title="Suggested for you" aside={<TextLink to="/profile">Change my skills and free times</TextLink>}>
                {recs.length === 0 ? (
                  <p className="text-base text-text-2">
                    Nothing fits well right now. <TextLink to="/activities">See every shift</TextLink>
                  </p>
                ) : (
                  <Flyers>
                    {recs.map((r, i) => (
                      <div key={r.activity.id} {...row(7 + Math.min(i, 2), 10, 'flex min-w-0')}>
                        <Poster
                          a={r.activity}
                          to={`/activities/${r.activity.id}`}
                          // Its copy in the open sheet carries the name then; two at once would cancel the flight.
                          preview={open?.a.id === r.activity.id ? undefined : r.activity}
                          className="flex-1"
                          action={<SignupButton activity={r.activity} onChange={q.reload} size="sm" />}
                        >
                          <Reasons r={r} />
                        </Poster>
                      </div>
                    ))}
                    {recs.length < 3 && (
                      <div {...row(9, 10, cn('flex min-w-0', recs.length === 1 ? 'lg:col-span-2' : 'max-lg:col-span-2'))}>
                        <Sheet className="flex flex-1 flex-col items-start justify-center gap-2 p-7">
                          <p className="c-title">Looking for something else?</p>
                          <p className="max-w-[40ch] text-sm text-text-2">See every open shift, by day, kind of work or skill.</p>
                          <Button variant="outline" className="mt-3" asChild><Link to="/activities">Find a shift</Link></Button>
                        </Sheet>
                      </div>
                    )}
                  </Flyers>
                )}
              </Section>
            </>
          )
        }}
      </Loader>
      <FlyerSheet
        activity={open?.a ?? null}
        onClose={() => {
          setOpen(null)
          opener.current?.focus()
        }}
        actions={(close) =>
          open?.r ? (
            <SignupButton activity={open.a} onChange={() => { close(); return q.reload() }} />
          ) : (
            open?.a.mySignup === 'confirmed' && <CalendarButton activityId={open.a.id} size="default" variant="outline" />
          )
        }
      >
        {open?.r ? <Reasons r={open.r} lead /> : open?.a.myPlan && <p><b className="font-semibold">Your plan:</b> {open.a.myPlan}</p>}
      </FlyerSheet>
    </Page>
  )
}
