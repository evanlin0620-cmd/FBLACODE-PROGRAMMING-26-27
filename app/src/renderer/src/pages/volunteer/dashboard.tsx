/** Volunteer home, ordered by next shift, recommended activities, and service history. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Info, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton, TypeBand } from '@/components/activity'
import { HoursTally, SeasonGrid, ShiftSheet, When } from '@/components/journey'
import { Slots } from '@/components/slots'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtRange, spotsLabel } from '@/lib/format'
import { cn, entrance } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'

/** One recommended shift: its type band and score, the reason it fits, and the points behind the score. */
function Dealt({
  rec,
  best,
  onChange
}: {
  rec: Recommendation
  best: boolean
  onChange: () => Promise<unknown>
}): React.JSX.Element {
  const a = rec.activity
  const top = [...rec.factors].sort((x, y) => y.points / y.max - x.points / x.max)[0]
  return (
    <article
      className="flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors duration-150 hover:border-foreground/15"
      style={{ viewTransitionName: `rec-${a.id}` }}
    >
      <TypeBand type={a.type} badge={`${rec.score}% match`} shared={a.id} />
      <div className="flex flex-1 flex-col p-4">
        <p className={cn('text-xs', best ? 'text-foreground' : 'text-muted-foreground')}>
          {best ? 'Best match for you' : a.type}
        </p>
        <h3 className="mt-0.5 font-medium">
          <Link
            to={`/activities/${a.id}`}
            state={{ preview: a }}
            viewTransition
            className="hover:underline"
          >
            {a.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-xs text-text-2 tabular-nums">
          {fmtDay(a.startAt)} · {fmtRange(a.startAt, a.endAt)}
        </p>
        {top && <p className="mt-3 text-sm text-text-2">{top.note}</p>}
        {/* The whole score, so the match is never a black box. */}
        <dl className="mt-2 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
          {rec.factors.map((f) => (
            <div key={f.label} className="flex gap-1">
              <dt>{f.label}</dt>
              <dd className="text-text-2">
                {f.points}/{f.max}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)} />
          <SignupButton activity={a} onChange={onChange} size="sm" />
        </div>
      </div>
    </article>
  )
}

export function VolunteerDashboard(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const lead = entrance(welcome, 0, 12)
  const hours = entrance(welcome, 90, 6)
  const recs = entrance(welcome, 50, 8)
  const [open, setOpen] = useState<Activity | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  return (
    <>
      <PageHeader
        title={new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        subtitle={new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric'
        })}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/activities">Find activities</Link>
            </Button>
            <Button asChild>
              <Link to="/hours">Log hours</Link>
            </Button>
          </>
        }
      />
      <PageBody>
        <Loader query={q} skeleton="home">
          {(d) => {
            const shift = d.upcoming[0]
            const singleMatch = d.recommendations.length === 1
            return (
              <div className="space-y-6">
                <section
                  aria-labelledby="next-shift"
                  className={cn('rounded-2xl border bg-card px-6 py-5', lead.className)}
                  style={lead.style}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 id="next-shift" className="text-sm font-medium text-text-2">
                      Your next shift
                    </h2>
                    {d.upcoming.length > 1 && (
                      <Link className="text-sm underline underline-offset-4" to="/shifts">
                        All my shifts ({d.upcoming.length})
                      </Link>
                    )}
                  </div>
                  {shift ? (
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                      <div className="min-w-0 flex-1 basis-72">
                        <h3 className="break-words font-serif text-3xl leading-tight">
                          {shift.title}
                        </h3>
                        <p className="mt-2 text-sm">
                          {fmtDay(shift.startAt)} · {fmtRange(shift.startAt, shift.endAt)}
                        </p>
                        <p className="mt-1 break-words text-sm text-text-2">{shift.location}</p>
                      </div>
                      <div className="flex flex-col items-start gap-2">
                        <p className="text-xs text-text-2">
                          {shift.mySignup === 'waitlisted'
                            ? `Waitlisted${shift.myWaitlistPosition ? ' #' + shift.myWaitlistPosition : ''}`
                            : 'Confirmed'}{' '}
                          · Starts <When stamp={shift.startAt} />
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(event) => {
                            opener.current = event.currentTarget
                            setOpen(shift)
                          }}
                        >
                          View shift details
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 font-serif text-2xl">No upcoming shifts</p>
                  )}
                </section>

                <div className={cn('grid items-start gap-6', singleMatch && 'md:grid-cols-2')}>
                  <section
                    aria-labelledby="recs"
                    className={recs.className}
                    style={{ ...recs.style, viewTransitionName: 'recs' }}
                  >
                    <div className="mb-4 flex items-baseline justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <h2 id="recs" className="text-[15px] font-medium">
                          Recommended shifts
                        </h2>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              className="grid size-6 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                              aria-label="How matches work"
                            >
                              <Info className="size-4" strokeWidth={1.5} aria-hidden />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-[260px]">
                            A match adds up to 100 points: up to 50 for your skills, 30 for your
                            free times and 20 for your interests. Only 50% or better is shown.
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Link to="/profile" className="text-sm text-text-2 hover:text-foreground">
                        Edit my skills
                      </Link>
                    </div>
                    {d.recommendations.length === 0 ? (
                      <EmptyState
                        icon={<SearchX />}
                        title="Nothing fits you well right now"
                        description="No open shift is a 50% match or better. Browse all activities, or add skills and free times to your profile."
                      />
                    ) : (
                      <div
                        className={cn(
                          'grid gap-4',
                          !singleMatch && 'md:grid-cols-2 xl:grid-cols-3'
                        )}
                      >
                        {d.recommendations.map((r, i) => (
                          <Dealt key={r.activity.id} rec={r} best={i === 0} onChange={q.reload} />
                        ))}
                      </div>
                    )}
                  </section>
                  <div className={hours.className} style={hours.style}>
                    <HoursTally
                      approved={d.approvedHours}
                      pending={d.pendingHours}
                      goal={d.hourGoal}
                      intro={welcome}
                      season={
                        <>
                          {d.toLog.length > 0 && (
                            <Link
                              className="mt-3 self-start text-sm underline underline-offset-4"
                              to={
                                d.toLog.length === 1
                                  ? `/hours?shift=${d.toLog[0].activityId}`
                                  : '/hours'
                              }
                            >
                              Log hours for {d.toLog.length} finished{' '}
                              {d.toLog.length === 1 ? 'shift' : 'shifts'}
                            </Link>
                          )}
                          <SeasonGrid upcoming={d.upcoming} toLog={d.toLog} logs={d.logs} />
                        </>
                      }
                    />
                  </div>
                </div>
              </div>
            )
          }}
        </Loader>
      </PageBody>
      <ShiftSheet
        activity={open}
        onClose={() => {
          setOpen(null)
          opener.current?.focus() // back to the card that opened it
        }}
      />
    </>
  )
}
