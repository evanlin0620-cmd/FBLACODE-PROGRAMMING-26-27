/**
 * PROTOTYPE, throwaway. Variant C of the volunteer home, "Quiet" (prototypes/motion-polish/BRIEF.md).
 * The same Agenda, with hierarchy from type, spacing and alignment instead of boxes: no card borders, one surface
 * (the next shift). Motion only where a state changes: the page fades once per login while the hours count up and
 * the tally strokes grow; the shift sheet rises in `change` and leaves in `exit`. Everything else is instant.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarX, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, EmptyState } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { CountUp } from '@/components/count-up'
import { When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useWelcome } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtTime, spotsLabel } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { C_MOTION, Sheet, Tally } from './variant-c-parts'

export const name = 'Quiet'

const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

type Row = { a: Activity; rec?: Recommendation }

// Pressable text: inline-block so the press scale applies; colour answers hover, never movement.
const press = 'inline-block transition-[color,scale] duration-feedback ease-snappy not-focus-visible:active:scale-[0.97]'

export default function VariantC(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const welcome = useWelcome()
  const [sheet, setSheet] = useState<{ a: Activity; open: boolean } | null>(null)

  return (
    <>
      <style>{C_MOTION}</style>
      <PageHeader
        title="Your week"
        subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        actions={
          <Button variant="outline" asChild>
            <Link to="/activities">Find activities</Link>
          </Button>
        }
      />
      <PageBody className="max-w-[720px]">
        <Loader query={q} skeleton="home">
          {(d) => {
            const mine = new Set(d.upcoming.map((a) => a.id))
            const rows: Row[] = [
              ...d.upcoming.map((a) => ({ a })),
              ...d.recommendations.filter((r) => !mine.has(r.activity.id)).map((r) => ({ a: r.activity, rec: r }))
            ].sort((x, y) => x.a.startAt.localeCompare(y.a.startAt))
            const days = [...new Set(rows.map((r) => r.a.startAt.slice(0, 10)))]
            const todayKey = dayKey(new Date())
            const tomorrowKey = dayKey(new Date(new Date().setDate(new Date().getDate() + 1)))
            const strip = Array.from({ length: 7 }, (_, i) => {
              const dt = new Date()
              dt.setDate(dt.getDate() + i)
              const k = dayKey(dt)
              const on = rows.filter((r) => r.a.startAt.startsWith(k))
              return { dt, k, mine: on.filter((r) => !r.rec).length, sug: on.filter((r) => r.rec).length }
            })
            const left = Math.max(0, d.hourGoal - d.approvedHours)
            const next = d.upcoming[0]
            // Instant: a jump people trigger by key or click shouldn't make them watch a scroll.
            const jump = (k: string): void => {
              const day = document.getElementById(`agenda-${k}`)
              day?.scrollIntoView({ block: 'start' })
              day?.querySelector('h2')?.focus({ preventScroll: true })
            }
            return (
              <div className={cn('space-y-10', welcome && 'c-fade')}>
                <div className="space-y-6">
                  {/* Hours: the figure, the tally, what's left. */}
                  <section aria-label="Service hours" className="flex flex-wrap items-end gap-x-8 gap-y-3">
                    <div className="shrink-0 tabular-nums">
                      <p className="flex items-baseline gap-2">
                        <span className="text-4xl leading-none font-medium tracking-[-0.02em]">
                          <CountUp value={d.approvedHours} format={fmtHours} intro={welcome} />
                        </span>
                        <span className="text-sm text-text-2">of {fmtHours(d.hourGoal)} h approved</span>
                      </p>
                      <p className="mt-2 text-xs text-text-2">
                        {d.pendingHours > 0 && <>{fmtHours(d.pendingHours)} waiting · </>}
                        {left > 0 ? (
                          `${fmtHours(left)} to go`
                        ) : (
                          <Link
                            to="/certificate"
                            className={cn(press, 'font-medium text-foreground underline underline-offset-4 hover:text-primary')}
                          >
                            Goal reached: get my certificate
                          </Link>
                        )}
                      </p>
                    </div>
                    <div className="pb-0.5">
                      <Tally approved={d.approvedHours} pending={d.pendingHours} goal={d.hourGoal} intro={welcome} />
                    </div>
                  </section>

                  {/* Hours to log: the primary button is the one loud thing on the page. */}
                  {d.toLog.length > 0 && (
                    <section aria-label="Needs your hours" className="space-y-1 border-t pt-4">
                      {d.toLog.slice(0, 3).map((s) => (
                        <div key={s.activityId} className="flex items-center justify-between gap-4 py-1">
                          <p className="min-w-0 text-sm">
                            <span className="font-medium">{s.title}</span>{' '}
                            <span className="text-text-2">finished {fmtDay(s.startAt)}, hours not logged</span>
                          </p>
                          <Button size="sm" asChild>
                            <Link to={`/hours?shift=${s.activityId}`}>Log hours</Link>
                          </Button>
                        </div>
                      ))}
                      {d.toLog.length > 3 && (
                        <Link to="/hours" className={cn(press, 'text-sm text-text-2 underline underline-offset-4 hover:text-foreground')}>
                          and {d.toLog.length - 3} more to log
                        </Link>
                      )}
                    </section>
                  )}
                </div>

                {/* The next seven days: today is set by weight alone, so the next shift stays the only surface; hover is a fill. */}
                <div className="space-y-2">
                  <nav aria-label="Next seven days" className="-mx-2 grid grid-cols-7">
                    {strip.map(({ dt, k, mine: m, sug }, i) => {
                      const has = m + sug > 0
                      const today = i === 0
                      return (
                        <button
                          key={k}
                          type="button"
                          disabled={!has}
                          onClick={() => jump(days.find((x) => x >= k) ?? k)}
                          className={cn(
                            'flex flex-col items-center gap-0.5 rounded-lg py-2 transition-[scale,background-color] duration-feedback ease-snappy',
                            today && 'font-medium',
                            has ? 'hover:bg-muted not-focus-visible:active:scale-[0.97]' : !today && 'text-muted-foreground'
                          )}
                        >
                          <span className={cn('text-xs', !today && has && 'text-text-2')}>
                            {today ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                          <span className="text-lg font-medium tabular-nums">{dt.getDate()}</span>
                          <span className="sr-only">
                            {`, ${dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}: ${m} of your shifts, ${sug} suggested`}
                          </span>
                          <span className="flex h-2 items-center gap-1" aria-hidden>
                            {m > 0 && <span className="size-1.5 rounded-full bg-current" />}
                            {sug > 0 && <span className="size-1.5 rounded-full border border-current" />}
                          </span>
                        </button>
                      )
                    })}
                  </nav>
                  <p className="flex gap-4 text-xs text-text-2" aria-hidden>
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-foreground" /> your shift
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full border border-foreground" /> suggested
                    </span>
                  </p>
                </div>

                {/* The agenda, by day. Rows are type on the page; only the next shift sits on a surface. */}
                {rows.length === 0 ? (
                  <EmptyState
                    icon={<CalendarX />}
                    title="Nothing on your calendar"
                    description="Browse activities, or add skills and free times to your profile for suggestions."
                  />
                ) : (
                  <div aria-label="Your agenda" role="region" className="space-y-8">
                    {days.map((k) => {
                      const dayRows = rows.filter((r) => r.a.startAt.startsWith(k))
                      return (
                        <section key={k} id={`agenda-${k}`} aria-label={fmtDay(dayRows[0]!.a.startAt)} className="scroll-mt-6">
                          <h2 tabIndex={-1} className="mb-1 flex items-baseline gap-2 text-sm font-medium outline-none">
                            {fmtDay(dayRows[0]!.a.startAt)}
                            {(k === todayKey || k === tomorrowKey) && (
                              <span className="font-normal text-text-2">{k === todayKey ? 'Today' : 'Tomorrow'}</span>
                            )}
                          </h2>
                          <ul className="-mx-4">
                            {dayRows.map(({ a, rec }) => (
                              <AgendaRow
                                key={a.id}
                                a={a}
                                rec={rec}
                                next={a === next}
                                reload={q.reload}
                                onOpen={() => setSheet({ a, open: true })}
                              />
                            ))}
                          </ul>
                        </section>
                      )
                    })}
                  </div>
                )}

                <p className="flex justify-between border-t pt-4 text-sm text-text-2">
                  <Link to="/shifts" className={cn(press, 'hover:text-foreground')}>
                    All my shifts ({d.upcoming.length})
                  </Link>
                  <Link to="/profile" className={cn(press, 'hover:text-foreground')}>
                    Edit my skills
                  </Link>
                </p>
              </div>
            )
          }}
        </Loader>
      </PageBody>
      <Sheet
        activity={sheet?.a ?? null}
        open={sheet?.open ?? false}
        onOpenChange={(o) => setSheet((s) => s && { ...s, open: o })}
      />
    </>
  )
}

function AgendaRow({
  a,
  rec,
  next,
  reload,
  onOpen
}: {
  a: Activity
  rec?: Recommendation
  next: boolean
  reload: () => Promise<unknown>
  onOpen: () => void
}): React.JSX.Element {
  const waitlisted = a.mySignup === 'waitlisted'
  return (
    <li
      className={cn(
        'relative grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 rounded-xl px-4',
        next ? 'my-1 bg-card py-4 shadow-xs' : 'py-3'
      )}
    >
      <span
        className={cn('absolute left-1.5 w-[3px] rounded-full', next ? 'inset-y-4' : 'inset-y-3')}
        style={{ background: TYPE_STYLE[a.type].tint }}
        aria-hidden
      />
      <span className="text-sm tabular-nums">
        <span className="block font-medium">{fmtTime(a.startAt)}</span>
        <span className="block text-xs text-text-2">to {fmtTime(a.endAt)}</span>
      </span>
      <div className="min-w-0">
        {next && <p className="mb-0.5 text-xs font-medium text-primary">Next up</p>}
        <h3 className={cn('font-medium break-words', next && 'text-lg leading-snug')}>
          {rec ? (
            <Link to={`/activities/${a.id}`} state={{ preview: a }} className={cn(press, 'text-left hover:underline')}>
              {a.title}
            </Link>
          ) : (
            <button
              type="button"
              className={cn(press, 'text-left hover:underline')}
              aria-label={`${a.title}, shift details`}
              onClick={onOpen}
            >
              {a.title}
              <ChevronRight aria-hidden className="ml-0.5 inline size-4 align-[-3px] text-text-2" />
            </button>
          )}
        </h3>
        <p className="mt-0.5 truncate text-xs text-text-2">
          {a.location}
          {next && (
            <>
              {' '}
              · starts <When stamp={a.startAt} />
            </>
          )}
          {rec && <> · {spotsLabel(a)}</>}
        </p>
        {/* Why it was suggested: the strongest reason and every score, so the match is never a black box. */}
        {rec && (
          <p className="mt-1 text-xs text-text-2 tabular-nums">
            {[...rec.factors].sort((x, y) => y.points / y.max - x.points / x.max)[0]?.note}
            {rec.factors.map((f) => (
              <span key={f.label}>
                {' · '}
                {f.label} {f.points}/{f.max}
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3 self-center">
        {rec ? (
          <>
            <span className="text-xs text-text-2 tabular-nums">Suggested · {rec.score}%</span>
            <SignupButton activity={a} onChange={reload} size="sm" />
          </>
        ) : (
          <span className={cn('text-xs font-medium', waitlisted ? 'text-warning' : 'text-success-fg')}>
            {waitlisted ? `Waitlisted${a.myWaitlistPosition ? ' #' + a.myWaitlistPosition : ''}` : 'Confirmed'}
          </span>
        )}
      </div>
    </li>
  )
}
