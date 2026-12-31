/** Volunteer home: your next shift as one big flyer beside your hours, then two weeks of calendar. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/page'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { TallyMarks, When } from '@/components/journey'
import { useKeepFocus, useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtRange, hoursText, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation, VolunteerDashboard as Data } from '@shared/types'
import { Board, DateMark, Flyers, Masthead, MiniFlyer, Page, Flyer, FlyerPrint, Reasons, Section, Panel, spotsText, standing, TearTabs, TextLink, addDays, dayWord, hoursFigure, useFlight } from '@/components/kit'
import { FlyerSheet } from '@/components/flyer-sheet'

/** The next shift at full size: the date, what it is, and its tabs with yours marked. */
function NextUp({ a }: { a: Activity }): React.JSX.Element {
  const fly = useFlight()
  const to = `/activities/${a.id}`
  return (
    <article data-activity={a.type} className="flyer flex h-full min-w-0 flex-col">
      <div className="paper flex flex-1 flex-col p-7 max-lg:p-6">
        <FlyerPrint type={a.type} />
        <DateMark stamp={a.startAt} size="clamp(6.5rem, 11vw, 9rem)" className="pt-2" />
        <span className="sr-only">{a.type}</span>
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
    <Panel className="flex h-full flex-col p-6 max-lg:p-5">
      <h2 className="sr-only">My hours</h2>
      <p className="flex flex-wrap items-end gap-x-3 gap-y-2 pt-1">
        <span className={hoursFigure(d.approvedHours)}>
          <CountUp value={d.approvedHours} format={fmtHours} intro={intro} delay={step('meter', 0)} />
        </span>
        <span className="-mb-1 text-sm leading-tight font-semibold">
          {d.approvedHours > d.hourGoal ? 'hours approved,' : `of ${hoursText(d.hourGoal)}`}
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
    </Panel>
  )
}

/** A suggestion you just signed up for stays where it was, so the tab you pulled doesn't take its flyer with it. */
function useSuggestions(d: Data | undefined): Recommendation[] {
  const [seen, setSeen] = useState<Recommendation[]>([])
  const added = (d?.recommendations ?? []).filter((r) => !seen.some((s) => s.activity.id === r.activity.id))
  if (added.length > 0) setSeen([...seen, ...added])
  if (!d) return []
  const now = new Map(d.recommendations.map((r) => [r.activity.id, r]))
  const mine = new Map(d.upcoming.map((a) => [a.id, a]))
  return seen
    .flatMap((r) => {
      const a = mine.get(r.activity.id)
      return a ? [{ ...r, activity: a }] : (now.get(r.activity.id) ?? [])
    })
    .slice(0, 3)
}

export function VolunteerDashboard(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const picks = useSuggestions(q.data)
  const [open, setOpen] = useState<{ a: Activity; r?: Recommendation } | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const board = useRef<HTMLDivElement>(null)
  // Signing up in the sheet redraws the flyer that opened it: go to the new one.
  useKeepFocus(board, q.loading, () => [...board.current!.querySelectorAll('button')].find((b) => b.title === opener.current?.title))
  const show = (a: Activity, r?: Recommendation) => (el: HTMLElement) => {
    opener.current = el
    setOpen({ a, r })
  }
  return (
    <Page>
      <Loader query={q} skeleton="home">
        {(d) => {
          const upcoming = d.upcoming.filter((a) => a.mySignup !== 'cancelled')
          const next = upcoming.find((a) => a.mySignup === 'confirmed') ?? upcoming[0]
          const mine = new Set(d.upcoming.map((a) => a.id))
          const recs = d.recommendations.filter((r) => !mine.has(r.activity.id))
          const end = addDays(today(), 14)
          const onBoard = upcoming.some((a) => a.startAt < end) || recs.some((r) => r.activity.startAt < end)
          const later = upcoming.filter((a) => a.startAt >= end).length
          // Once per login the page settles in under its headline: your next shift first, rising furthest, then hours, board, ideas.
          const rise = (i: number, px = 8): ReturnType<typeof entrance> => entrance(welcome, step('enter', i), px)
          const row = (i: number, px?: number, c?: string): ReturnType<typeof entrance> => {
            const e = rise(i, px)
            return { ...e, className: cn(c, e.className) }
          }
          return (
            <>
              <Masthead title="Home">
                {!next
                  ? 'Nothing booked yet'
                  : next.mySignup === 'confirmed'
                    ? `You’re on for ${dayWord(next.startAt)}`
                    : `You’re on the waitlist for ${dayWord(next.startAt)}`}
              </Masthead>

              <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] max-md:grid-cols-1 gap-5">
                <div {...rise(0, 18)}>
                  {next ? (
                    <NextUp a={next} />
                  ) : (
                    <Panel className="flex h-full min-h-80 flex-col items-start justify-center p-8">
                      <p className="type-section max-w-[24ch]">Pick a shift and it goes up here.</p>
                      <Button className="mt-5" asChild>
                        <Link to="/activities">Find a shift</Link>
                      </Button>
                    </Panel>
                  )}
                </div>
                <div {...rise(2, 12)}>
                  <HoursPanel d={d} intro={welcome} />
                </div>
              </div>

              <div ref={board} {...rise(4, 10)}>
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
                            {upcoming
                              .filter((a) => a.startAt.startsWith(day))
                              .map((a) => (
                                <MiniFlyer key={a.id} a={a} note={standing(a)} to={`/activities/${a.id}`} onOpen={show(a)} />
                              ))}
                            {recs
                              .filter((r) => r.activity.startAt.startsWith(day))
                              .map((r) => (
                                <MiniFlyer key={r.activity.id} a={r.activity} look="outline" note="Suggested" to={`/activities/${r.activity.id}`} onOpen={show(r.activity, r)} />
                              ))}
                          </>
                        )}
                      </Board>
                    </>
                  )}
                </Section>
              </div>

              <Section title="Suggested for you" aside={<TextLink to="/profile">Change my skills and free times</TextLink>}>
                {picks.length === 0 ? (
                  <p className="text-base text-text-2">
                    Nothing fits well right now. <TextLink to="/activities">See every shift</TextLink>
                  </p>
                ) : (
                  <Flyers>
                    {picks.map((r, i) => (
                      <div key={r.activity.id} {...row(6 + i, 8, 'flex min-w-0')}>
                        <Flyer
                          a={r.activity}
                          to={`/activities/${r.activity.id}`}
                          preview={r.activity}
                          className="flex-1"
                          onJoin={q.reload}
                        >
                          <Reasons r={r} />
                        </Flyer>
                      </div>
                    ))}
                    {picks.length < 3 && (
                      <div {...row(8, 8, cn('flex min-w-0', picks.length === 1 ? 'lg:col-span-2' : 'max-lg:col-span-2 max-md:col-span-1'))}>
                        <Panel className="flex flex-1 flex-col items-start justify-center gap-2 p-7">
                          <p className="type-name">Looking for something else?</p>
                          <p className="max-w-[40ch] text-sm text-text-2">See every open shift, by day, type or skill.</p>
                          <Button variant="outline" className="mt-3" asChild><Link to="/activities">Find a shift</Link></Button>
                        </Panel>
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
