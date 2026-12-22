/** Throwaway motion study. The agenda comes to rest as one surface, then a selected shift lifts off it. */
import { memo, useState } from 'react'
import { Link } from 'react-router'
import { CalendarX, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { TallyMarks, When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtTime, spotsLabel } from '@/lib/format'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { PhysicalSheet, type Selection } from './variant-b-sheet'
import { step } from '@/lib/motion'

const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

type Row = { a: Activity; rec?: Recommendation }

export const name = 'Paper Lift'

const textAction =
  'inline-block rounded-sm underline-offset-4 transition-[scale,color] duration-feedback ease-snappy hover:text-primary hover:underline motion-safe:not-focus-visible:active:scale-[0.97]'

export default function VariantB(): React.JSX.Element {
  const [selection, select] = useState<Selection | null>(null)
  return (
    <>
      <Agenda select={select} />
      {selection && (
        <PhysicalSheet key={selection.activity.id} selection={selection} select={select} />
      )}
    </>
  )
}

// Selecting a shift only mounts the floating layer. Leave the page underneath untouched.
const Agenda = memo(function Agenda({ select }: { select: (next: Selection) => void }) {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const settle = entrance(welcome, 0, 10)
  const week = entrance(welcome, step('enter', 1), 0)
  const list = entrance(welcome, step('enter', 2), 0)

  return (
    <div className="paper-lift">
      <style>{`
        .paper-lift [data-slot="button"] {
          transition-property: color, background-color, border-color, scale;
          clip-path: none;
        }
        .paper-lift [data-slot="button"][aria-busy=true] {
          transition: none;
        }
        dialog.paper-lift:not([open]) :is(button,a) {
          interactivity: inert;
        }
        .paper-lift [data-slot="button"]:focus-visible {
          outline: 2px solid var(--ring);
          outline-offset: 2px;
          box-shadow: none;
        }
        .paper-lift .secondary-action [data-slot="button"]:not([aria-busy=true]),
        .paper-lift [data-variant="outline"]:not([aria-busy=true]) {
          border: 1px solid var(--input);
          background: var(--card);
          color: var(--foreground);
          box-shadow: none;
        }
        @media (hover:hover) {
          .paper-lift :is(.secondary-action [data-slot="button"], [data-variant="outline"]):not([aria-busy=true]):hover {
            background: var(--accent);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .paper-lift [data-slot="button"]:active { scale: none !important; opacity: .8 }
          .paper-lift .animate-enter { animation: none }
        }
      `}</style>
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
      <PageBody className="max-w-[760px] pt-6 pb-20">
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
            const jump = (k: string, keyboard: boolean): void => {
              const day = document.getElementById(`agenda-${k}`)
              day?.scrollIntoView({
                behavior:
                  keyboard || matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'auto'
                    : 'smooth',
                block: 'start'
              })
              day?.querySelector('h2')?.focus({ preventScroll: true })
            }
            return (
              <div {...settle} className={cn('space-y-5', settle.className)}>
                <div className="divide-y rounded-2xl border bg-card px-5">
                  <section
                    aria-label="Service hours"
                    className="flex items-center justify-between gap-5 py-4"
                  >
                    <div className="flex shrink-0 items-center gap-3 tabular-nums">
                      <span className="text-[2.25rem] leading-none font-medium tracking-[-0.03em] text-primary">
                        <CountUp value={d.approvedHours} format={fmtHours} />
                      </span>
                      <div>
                        <p className="text-sm font-medium">of {fmtHours(d.hourGoal)} h approved</p>
                        <p className="mt-0.5 text-xs text-text-2">
                          {d.pendingHours > 0 && <>{fmtHours(d.pendingHours)} waiting · </>}
                          {left > 0 ? (
                            `${fmtHours(left)} to go`
                          ) : (
                            <Link
                              to="/certificate"
                              className={cn(textAction, 'font-medium underline')}
                            >
                              Goal reached: get my certificate
                            </Link>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 [&_[role=img]]:flex-nowrap [&_[role=img]]:justify-end [&_[role=img]]:gap-x-2 [&_svg]:min-w-0">
                      <TallyMarks
                        approved={d.approvedHours}
                        pending={d.pendingHours}
                        goal={d.hourGoal}
                        intro={false}
                      />
                    </div>
                  </section>
                  {d.toLog.length > 0 && (
                    <section aria-label="Needs your hours" className="divide-y">
                      {d.toLog.slice(0, 3).map((s) => (
                        <div
                          key={s.activityId}
                          className="flex items-center justify-between gap-4 py-3"
                        >
                          <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
                            <span className="font-medium">{s.title}</span>{' '}
                            <span className="text-text-2">
                              finished {fmtDay(s.startAt)}, hours not logged
                            </span>
                          </p>
                          <Button size="sm" asChild>
                            <Link to={`/hours?shift=${s.activityId}`}>Log hours</Link>
                          </Button>
                        </div>
                      ))}
                      {d.toLog.length > 3 && (
                        <Link to="/hours" className={cn(textAction, 'py-2 text-sm underline')}>
                          and {d.toLog.length - 3} more to log
                        </Link>
                      )}
                    </section>
                  )}
                </div>
                <div {...week}>
                  <nav
                    aria-label="Next seven days"
                    className="grid grid-cols-7 gap-1 rounded-2xl border bg-card p-1.5"
                  >
                    {strip.map(({ dt, k, mine: m, sug }, i) => {
                      const has = m + sug > 0
                      const today = i === 0
                      return (
                        <button
                          key={k}
                          type="button"
                          disabled={!has}
                          aria-current={today ? 'date' : undefined}
                          onClick={(e) => jump(k, e.detail === 0)}
                          className={cn(
                            'flex flex-col items-center gap-0.5 rounded-xl border border-transparent py-1.5 transition-[scale,background-color,border-color] duration-feedback ease-snappy',
                            today &&
                              'border-foreground font-medium ring-1 ring-foreground ring-inset',
                            has
                              ? 'cursor-pointer hover:border-input hover:bg-muted motion-safe:not-focus-visible:active:scale-[0.97]'
                              : !today && 'text-muted-foreground'
                          )}
                        >
                          <span className="text-xs">
                            {today ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                          <span className="text-lg leading-tight font-medium tabular-nums">
                            {dt.getDate()}
                          </span>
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
                  <p className="mt-2 flex justify-end gap-4 px-1 text-xs text-text-2" aria-hidden>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-foreground" /> your shift
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full border-[1.5px] border-foreground" />{' '}
                      suggested
                    </span>
                  </p>
                </div>

                <div {...list}>
                  {rows.length === 0 ? (
                    <EmptyState
                      icon={<CalendarX />}
                      title="Nothing on your calendar"
                      description="Browse activities, or add skills and free times to your profile for suggestions."
                    />
                  ) : (
                    <div aria-label="Your agenda" role="region" className="space-y-5">
                      {days.map((k) => {
                        const dayRows = rows.filter((r) => r.a.startAt.startsWith(k))

                        return (
                          <section
                            key={k}
                            id={`agenda-${k}`}
                            aria-label={fmtDay(dayRows[0]!.a.startAt)}
                            className="scroll-mt-4"
                          >
                            <h2
                              tabIndex={-1}
                              className="mb-2 flex w-fit items-baseline gap-2 rounded-sm text-sm font-medium tabular-nums"
                            >
                              {fmtDay(dayRows[0]!.a.startAt)}
                              {(k === todayKey || k === tomorrowKey) && (
                                <span className="font-normal text-text-2">
                                  {k === todayKey ? 'Today' : 'Tomorrow'}
                                </span>
                              )}
                            </h2>
                            <ul className="space-y-2">
                              {dayRows.map(({ a, rec }) => {
                                return (
                                  <li
                                    key={a.id}
                                    className={cn(
                                      'relative grid grid-cols-[5.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-2xl border bg-card px-4 py-3.5',
                                      !rec &&
                                        'hover:border-input motion-safe:has-[button:active:not(:focus-visible)]:scale-[0.97]'
                                    )}
                                  >
                                    <span
                                      aria-hidden
                                      className="absolute inset-y-3.5 left-0 w-1 rounded-r-full"
                                      style={{ backgroundColor: TYPE_STYLE[a.type].tint }}
                                    />
                                    <span
                                      className="self-start pl-0.5 tabular-nums"
                                      id={`time-${a.id}`}
                                    >
                                      <span className="block text-[15px] leading-6 font-medium">
                                        {fmtTime(a.startAt)}
                                      </span>
                                      <span className="block text-xs text-text-2">
                                        to {fmtTime(a.endAt)}
                                      </span>
                                    </span>
                                    <div className="min-w-0 self-start">
                                      <h3 className="text-base leading-6 font-medium [overflow-wrap:anywhere]">
                                        {rec ? (
                                          <Link
                                            to={`/activities/${a.id}`}
                                            state={{ preview: a }}
                                            className={textAction}
                                          >
                                            {a.title}
                                          </Link>
                                        ) : (
                                          <button
                                            type="button"
                                            className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                                            aria-label={`${a.title}, shift details`}
                                            aria-haspopup="dialog"
                                            aria-describedby={`time-${a.id} place-${a.id} status-${a.id}`}
                                            onClick={(e) =>
                                              select({
                                                activity: a,
                                                trigger: e.currentTarget,
                                                keyboard: e.detail === 0
                                              })
                                            }
                                          >
                                            {a.title}
                                          </button>
                                        )}
                                      </h3>
                                      <p
                                        id={`place-${a.id}`}
                                        className="text-xs text-text-2 [overflow-wrap:anywhere]"
                                      >
                                        {a.location}
                                        {!rec && a === d.upcoming[0] && (
                                          <>
                                            {' '}
                                            · starts <When stamp={a.startAt} />
                                          </>
                                        )}
                                        {rec && <> · {spotsLabel(a)}</>}
                                      </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                      {rec ? (
                                        <div
                                          className={
                                            d.toLog.length ? 'secondary-action' : undefined
                                          }
                                        >
                                          <SignupButton
                                            activity={a}
                                            onChange={q.reload}
                                            size="sm"
                                          />
                                        </div>
                                      ) : (
                                        <>
                                          <span
                                            id={`status-${a.id}`}
                                            className={cn(
                                              'rounded-full px-2.5 py-1 text-xs font-medium tabular-nums',
                                              a.mySignup === 'waitlisted'
                                                ? 'bg-warning-bg text-warning'
                                                : 'bg-success-bg text-success-fg'
                                            )}
                                          >
                                            {a.mySignup === 'waitlisted'
                                              ? `Waitlisted${a.myWaitlistPosition ? ' #' + a.myWaitlistPosition : ''}`
                                              : 'Confirmed'}
                                          </span>
                                          <ChevronRight
                                            aria-hidden
                                            className="size-4 text-text-2"
                                          />
                                        </>
                                      )}
                                    </div>
                                    {rec && (
                                      <div className="col-span-full flex items-baseline gap-3 border-t pt-2 text-xs text-text-2 tabular-nums">
                                        <span className="shrink-0 font-medium">
                                          Suggested · {rec.score}%
                                        </span>
                                        <p>
                                          {
                                            [...rec.factors].sort(
                                              (x, y) => y.points / y.max - x.points / x.max
                                            )[0]?.note
                                          }
                                          {rec.factors.map((f) => (
                                            <span key={f.label} className="inline-block">
                                              &nbsp;· {f.label} {f.points}/{f.max}
                                            </span>
                                          ))}
                                        </p>
                                      </div>
                                    )}
                                  </li>
                                )
                              })}
                            </ul>
                          </section>
                        )
                      })}
                    </div>
                  )}
                  <p className="mt-5 flex justify-between text-sm text-text-2">
                    <Link to="/shifts" className={cn(textAction, 'underline')}>
                      All my shifts ({d.upcoming.length})
                    </Link>
                    <Link to="/profile" className={cn(textAction, 'underline')}>
                      Edit my skills
                    </Link>
                  </p>
                </div>
              </div>
            )
          }}
        </Loader>
      </PageBody>
    </div>
  )
})