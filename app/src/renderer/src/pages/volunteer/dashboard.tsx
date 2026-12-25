/**
 * Volunteer home, "Agenda" (picked 2026-12-13 from the dashboard prototype, pattern C): one column, time first.
 * Approved hours as a one-line tally, any finished shifts still owed hours, a 7-day strip that jumps to a day,
 * then one list of your shifts and the suggested ones, grouped by day, each row with its own action.
 */
import { Fragment, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarX, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { SignupPill } from '@/components/status'
import { CountUp } from '@/components/count-up'
import { ShiftSheet, TallyMarks, When } from '@/components/journey'
import { typeInk } from '@/lib/activity-style'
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
  // The lead (hours) rises furthest and later blocks less (10/8/6/4px), so the wave isn't a metronome; 0 is opacity only.
  const enter = (i: number, rise = 4): ReturnType<typeof entrance> =>
    entrance(welcome, step('enter', Math.min(i, 8)), rise)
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
      <PageBody className="mx-0 max-w-[760px]">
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
              return {
                dt,
                k,
                mine: on.filter((r) => !r.rec).length,
                sug: on.filter((r) => r.rec).length
              }
            })
            const left = Math.max(0, d.hourGoal - d.approvedHours)
            // A keyboard press jumps at once (keyboard actions never animate); a click scrolls smoothly.
            const jump = (k: string, keyboard: boolean): void => {
              const day = document.getElementById(`agenda-${k}`)
              day?.scrollIntoView({
                behavior:
                  keyboard || matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'instant'
                    : 'smooth',
                block: 'start'
              })
              day?.querySelector('h2')?.focus({ preventScroll: true })
            }
            let n = 2
            return (
              <div className="space-y-6">
                {/* One card for one topic: the hours line, then any finished shifts still owed hours, under a hairline. */}
                <div
                  {...enter(0, 10)}
                  className={cn('divide-y rounded-2xl border bg-card px-5', enter(0, 10).className)}
                >
                  {/* Hours, as one line: the number, the tally, what's left. */}
                  <section
                    aria-label="Service hours"
                    className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4"
                  >
                    <div className="shrink-0 tabular-nums">
                      <p>
                        <span className="text-3xl font-medium">
                          <CountUp
                            value={d.approvedHours}
                            format={fmtHours}
                            intro={welcome}
                            delay={step('meter', 0)}
                          />
                        </span>
                        <span className="ml-1.5 text-sm text-text-2">
                          of {fmtHours(d.hourGoal)} h approved
                        </span>
                      </p>
                      {/* Under the number, not after the tally, so the row never wraps at 960. */}
                      <p className="mt-0.5 text-xs text-text-2">
                        {d.pendingHours > 0 && <>{fmtHours(d.pendingHours)} waiting · </>}
                        {left > 0 ? (
                          `${fmtHours(left)} to go`
                        ) : (
                          <Link
                            to="/certificate"
                            className="font-medium text-foreground underline underline-offset-4 duration-feedback hover:decoration-primary not-focus-visible:active:text-primary"
                          >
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
                    <section aria-label="Needs your hours" className="divide-y">
                      {d.toLog.slice(0, 3).map((s) => {
                        // Sent back rather than never logged: say so, with the coordinator's reason.
                        const back = d.logs
                          .filter((l) => l.activityId === s.activityId && l.status === 'rejected')
                          .sort((x, y) => y.id - x.id)[0]
                        return (
                        <div
                          key={s.activityId}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
                            <span className="font-medium">{s.title}</span>{' '}
                            <span className="text-text-2">
                              {back
                                ? `hours sent back: ${back.reviewNote}`
                                : `finished ${fmtDay(s.startAt)}, hours not logged`}
                            </span>
                          </p>
                          <Button size="sm" asChild>
                            <Link to={`/hours?shift=${s.activityId}`}>{back ? 'Log again' : 'Log hours'}</Link>
                          </Button>
                        </div>
                        )
                      })}
                      {d.toLog.length > 3 && (
                        <Link
                          to="/hours"
                          className="inline-block py-2 text-sm underline underline-offset-4 duration-feedback hover:decoration-primary not-focus-visible:active:text-primary"
                        >
                          and {d.toLog.length - 3} more to log
                        </Link>
                      )}
                    </section>
                  )}
                </div>

                {/* The next seven days. */}
                <nav
                  aria-label="Next seven days"
                  {...enter(1, 8)}
                  className={cn('grid grid-cols-7 gap-1.5', enter(1, 8).className)}
                >
                  {strip.map(({ dt, k, mine: m, sug }, i) => {
                    const has = m + sug > 0
                    const today = i === 0
                    return (
                      <button
                        key={k}
                        type="button"
                        disabled={!has}
                        onClick={(e) => jump(days.find((x) => x >= k) ?? k, e.detail === 0)}
                        className={cn(
                          'flex flex-col items-center gap-0.5 rounded-xl border bg-card py-2 transition-transform duration-feedback ease-snappy',
                          today &&
                            'border-foreground font-semibold ring-1 ring-foreground ring-inset',
                          has
                            ? 'hover:border-input motion-safe:not-focus-visible:active:scale-[0.97]'
                            : !today && 'text-muted-foreground'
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
                          {sug > 0 && (
                            <span className="size-2 rounded-full border-[1.5px] border-current" />
                          )}
                        </span>
                      </button>
                    )
                  })}
                </nav>
                <p
                  {...enter(1, 8)}
                  className={cn('-mt-3 flex gap-4 text-xs text-text-2', enter(1, 8).className)}
                  aria-hidden
                >
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-foreground" /> your shift
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full border-[1.5px] border-foreground" />{' '}
                    suggested
                  </span>
                </p>

                {/* The agenda. */}
                {rows.length === 0 ? (
                  <EmptyState
                    icon={<CalendarX />}
                    title="Nothing on your calendar"
                    description="Browse activities, or add your free times and interests to your profile for suggestions."
                  />
                ) : (
                  <div aria-label="Your agenda" role="region" className="space-y-6">
                    {days.map((k) => {
                      const dayRows = rows.filter((r) => r.a.startAt.startsWith(k))
                      // The heading and its first row read as one unit, so they share a beat.
                      const h = enter(n)
                      return (
                        <section
                          key={k}
                          id={`agenda-${k}`}
                          aria-label={fmtDay(dayRows[0]!.a.startAt)}
                          className="scroll-mt-4"
                        >
                          <h2
                            {...h}
                            tabIndex={-1}
                            className={cn(
                              'mb-2 flex items-baseline gap-2 text-lg font-medium outline-none',
                              h.className
                            )}
                          >
                            {fmtDay(dayRows[0]!.a.startAt)}
                            {(k === todayKey || k === tomorrowKey) && (
                              <span className="text-sm font-normal text-text-2">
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
                                  // Your own shift: the whole row opens the sheet, so it hovers and presses as one object (0.985: a 0.97 shrink on a row this wide is 20px).
                                  className={cn(
                                    'relative flex items-stretch overflow-hidden rounded-xl border bg-card',
                                    !rec &&
                                      'transition-transform duration-feedback ease-snappy has-[[data-opener]:hover]:border-input motion-safe:has-[[data-opener]:active:not(:focus-visible)]:scale-[0.985]',
                                    r.className
                                  )}
                                >
                                  <span
                                    className="w-1 shrink-0"
                                    style={{ background: typeInk(a.type) }}
                                    aria-hidden
                                  />
                                  <span className="w-24 shrink-0 py-3 pl-3 text-sm tabular-nums">
                                    <span className="block font-medium">{fmtTime(a.startAt)}</span>
                                    <span className="block text-xs text-text-2">
                                      to {fmtTime(a.endAt)}
                                    </span>
                                  </span>
                                  <div className="min-w-0 flex-1 py-3 pr-2">
                                    <h3 className="font-medium break-words">
                                      {rec ? (
                                        <Link
                                          to={`/activities/${a.id}`}
                                          state={{ preview: a }}
                                          className="hover:underline"
                                        >
                                          {a.title}
                                        </Link>
                                      ) : (
                                        <button
                                          type="button"
                                          data-opener
                                          // after: stretches the hit area and the focus ring over the row (inset: the row clips overflow).
                                          className="text-left after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid"
                                          aria-label={`${a.title}, shift details`}
                                          onClick={(e) => {
                                            opener.current = e.currentTarget
                                            setOpen(a)
                                          }}
                                        >
                                          {a.title}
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
                                        <span className="font-medium text-text-2">
                                          Suggested · {rec.score}%
                                        </span>
                                        {' · '}
                                        {
                                          [...rec.factors].sort(
                                            (x, y) => y.points / y.max - x.points / x.max
                                          )[0]?.note
                                        }
                                        {'\u00a0·'}
                                        {/* A factor never breaks inside itself and keeps its dot after it, so no line starts with one. */}
                                        {rec.factors.map((f, i) => (
                                          <Fragment key={f.label}>
                                            {' '}
                                            <span className="whitespace-nowrap">
                                              {f.label} {f.points}/{f.max}
                                              {i < rec.factors.length - 1 && '\u00a0·'}
                                            </span>
                                          </Fragment>
                                        ))}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2 py-3 pr-3">
                                    {rec ? (
                                      <>
                                        {/* While hours are due, Log hours is the one filled button on the page. */}
                                        <SignupButton
                                          activity={a}
                                          onChange={q.reload}
                                          size="sm"
                                          variant={d.toLog.length > 0 ? 'outline' : undefined}
                                        />
                                      </>
                                    ) : (
                                      a.mySignup && (
                                        <>
                                          <SignupPill
                                            status={a.mySignup}
                                            position={a.myWaitlistPosition}
                                          />
                                          <ChevronRight
                                            aria-hidden
                                            className="size-4 text-text-2"
                                          />
                                        </>
                                      )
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
                  {...enter(n, 0)}
                  className={cn('flex justify-between text-sm text-text-2', enter(n, 0).className)}
                >
                  <Link
                    to="/shifts"
                    className="underline underline-offset-4 duration-feedback hover:decoration-primary not-focus-visible:active:text-primary"
                  >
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
