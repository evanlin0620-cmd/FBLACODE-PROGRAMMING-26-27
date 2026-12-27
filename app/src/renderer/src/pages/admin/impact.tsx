/**
 * Admin home. What needs the coordinator comes first (shifts short of people, hour logs to approve in place);
 * the chart answers "how are we doing" second.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ChartColumn, Check, Clock, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { EmptyState, Loader, PageBody, PageHeader, Panel } from '@/components/page'
import { TypeMark } from '@/components/activity'
import { MonthBars } from '@/components/month-bars'
import { SpotsRow } from '@/components/slots'
import { refreshNavCounts, useMutation, useQuery, useWelcome } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtCount, fmtDay, fmtHours, hoursText } from '@/lib/format'
import { cn, entrance } from '@/lib/utils'
import { CountUp } from '@/components/count-up'
import { typeInk } from '@/lib/activity-style'
import type { HourLog, ShiftNeed } from '@shared/types'
import { motionMs, step } from '@/lib/motion'

/** A stat card. On the once-per-login entrance it rises in and its figure counts up with it. */
function Stat({
  label,
  value,
  note,
  intro,
  delay,
  rise
}: {
  label: string
  value: number
  note: string
  intro: boolean
  delay: number
  rise: number
}): React.JSX.Element {
  const enter = entrance(intro, delay, rise)
  return (
    <div
      className={cn('h-full rounded-2xl border bg-card p-5', enter.className)}
      style={enter.style}
    >
      <p className="text-sm text-text-2">{label}</p>
      <p className="mt-2 text-3xl leading-none font-medium tabular-nums">
        <CountUp value={value} format={fmtCount} intro={intro} delay={delay} />
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

function SendBack({
  entry,
  onClose,
  onSent
}: {
  entry: HourLog | null
  onClose: () => void
  onSent: () => void
}): React.JSX.Element {
  const [reason, setReason] = useState('')
  const review = useMutation('hours.review')
  const close = (): void => {
    setReason('')
    review.clearField('note')
    onClose()
  }
  return (
    <Dialog open={entry !== null} onOpenChange={(o) => !o && !review.pending && close()}>
      <DialogContent className="sm:max-w-[440px]" aria-busy={review.pending} showCloseButton={!review.pending}>
        <DialogHeader>
          <DialogTitle>Send these hours back?</DialogTitle>
          <DialogDescription>
            {entry?.volunteerName} sees your reason and can log the hours again.{' '}
            {entry && hoursText(entry.hours)}, {entry?.activityTitle}.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              entry &&
              (await review.run({ ids: [entry.id], decision: 'rejected', note: reason }))
            ) {
              toast(`Sent back to ${entry.volunteerName}`, {
                description: 'They can see your reason and log the hours again.'
              })
              setReason('')
              onSent()
            }
          }}
        >
          <FormField label="Reason" error={review.fieldErrors.note}>
            {(p) => (
              <Textarea
                {...p}
                rows={3}
                autoFocus
                value={reason}
                placeholder="The sign-in sheet shows 2 hours, not 4"
                onChange={(e) => {
                  setReason(e.target.value)
                  review.clearField('note')
                }}
              />
            )}
          </FormField>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={close} disabled={review.pending}>
              Keep reviewing
            </Button>
            <Button type="submit" variant="destructive" pending={review.pending} onKeyDown={preventRepeat}>
              Send back
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type Decision = 'approved' | 'sent back'

function preventRepeat(e: React.KeyboardEvent<HTMLButtonElement>): void {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
}

function ReviewNote({ note }: { note: string }): React.JSX.Element {
  const text = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const el = text.current
    if (!el || expanded) return
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, note])

  return (
    <div className="relative mt-1 text-xs text-muted-foreground">
      <span className="absolute right-full">“</span>
      <p ref={text} className={cn('whitespace-pre-line wrap-anywhere', !expanded && 'line-clamp-3')}>
        {note}”
      </p>
      {overflows && (
        <button
          type="button"
          className="mt-1 text-text-2 underline underline-offset-4"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show less' : 'Show full note'}
        </button>
      )}
    </div>
  )
}

/**
 * Hour logs as a stack of cards, reviewed one at a time: Approve throws the top card right, Send back throws it
 * left (after asking for a reason). Arrow keys do the same while the stack has focus. Decision and keyboard model
 * from "Card Stack" by kuratlielia on 21st.dev, rebuilt with CSS transitions (this app doesn't ship `motion`).
 * No undo here: taking back an approval needs a reason, so it's in Hour approvals (Approved, then Reopen).
 */
function ReviewStack({ fresh, onChange }: { fresh: boolean; onChange: () => void }): React.JSX.Element {
  const waiting = useQuery('hours.forReview', 'pending')
  const review = useMutation('hours.review')
  const [leaving, setLeaving] = useState<Decision | null>(null)
  const [log, setLog] = useState<{ e: HourLog; decision: Decision }[]>([])
  const [sendingBack, setSendingBack] = useState<HourLog | null>(null)
  const [done, setDone] = useState(0)
  const list = waiting.data ?? []
  const top = list[0]
  const total = done + list.length

  /**
   * The card flies off while the ones behind rise into its place (one gesture), then the list reloads.
   * A keyboard review or reduced motion skips the flight: keyboard actions stay still (DESIGN.md).
   */
  const finish = async (e: HourLog, decision: Decision, instant = false): Promise<void> => {
    if (!instant && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLeaving(decision)
      await new Promise((r) => setTimeout(r, motionMs('transition-duration-leave')))
    }
    setLog((l) => [{ e, decision }, ...l].slice(0, 5))
    await waiting.reload()
    setDone((n) => n + 1) // after the reload, so the total never counts the reviewed card twice
    setLeaving(null)
    onChange()
    refreshNavCounts()
  }
  const approve = async (instant = false): Promise<void> => {
    if (!top || leaving) return
    if (await review.run({ ids: [top.id], decision: 'approved', note: '' })) {
      toast(`Approved ${hoursText(top.hours)} for ${top.volunteerName}`, {
        description: 'To take it back, use Reopen in Hour approvals.'
      })
      await finish(top, 'approved', instant)
    }
  }

  return (
    <Panel
      title={
        top
          ? `${fmtCount(list.length)} hour ${list.length === 1 ? 'log' : 'logs'} to review`
          : 'Hour logs'
      }
      className="flex flex-col"
    >
      <div
        className={cn(
          'relative mx-auto mt-2 min-h-[212px] w-full max-w-[380px] rounded-2xl',
          // "All caught up" fills the panel beside the chart; a card keeps its own height.
          waiting.data && !top && 'max-w-none flex-1'
        )}
        role="group"
        aria-roledescription="card stack"
        aria-label="Hour logs to review"
        aria-describedby={top ? 'stack-hint' : undefined}
        tabIndex={top ? 0 : -1}
        onKeyDown={(e) => {
          if (e.repeat || e.target !== e.currentTarget || !top || leaving || review.pending) return
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            void approve(true)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            setSendingBack(top)
          }
        }}
      >
        {waiting.data === undefined ? null : !top && fresh ? (
          <EmptyState
            className="absolute inset-0"
            icon={<Clock />}
            title="No hour logs yet"
            description="After a shift, volunteers send you their hours. You approve them here."
          />
        ) : !top ? (
          // An empty queue is good news, so it says so instead of leaving a dashed hole and two dead buttons.
          <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 rounded-2xl bg-muted/60 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-success-bg text-success-fg">
              <Check className="size-5" aria-hidden />
            </span>
            <p className="text-base font-medium">All caught up</p>
            <p className="max-w-[260px] text-sm text-text-2">
              New hour logs land here the moment a volunteer sends them.
            </p>
            <Link
              to="/admin/approvals"
              className="mt-1 text-sm text-text-2 underline underline-offset-4 hover:text-foreground"
            >
              See past reviews
            </Link>
          </div>
        ) : (
          list.slice(0, 3).map((e, depth) => {
            const flying = depth === 0 && leaving
            // The cards behind move up a slot during the flight, not after it.
            const slot = leaving && depth > 0 ? depth - 1 : depth
            return (
              <article
                key={e.id}
                aria-hidden={depth > 0 || undefined}
                inert={depth > 0}
                style={{
                  zIndex: 10 - depth,
                  transform: flying
                    ? `translate(${leaving === 'approved' ? 440 : -440}px, -24px) rotate(${leaving === 'approved' ? 14 : -14}deg)`
                    : `translateY(${slot * 12}px) scale(${1 - slot * 0.05})`,
                  opacity: flying ? 0 : 1
                }}
                className={cn(
                  depth === 0 ? 'relative min-h-[212px]' : 'absolute inset-0 overflow-hidden',
                  slot > 0 && '[&>*]:invisible',
                  'flex flex-col rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_14px_30px_-14px_rgb(0_0_0/0.3)] transition-[transform,opacity] duration-leave ease-snappy starting:opacity-0',
                  // Thrown from its bottom edge, and the fade starts late (glide) so the stamp can be read.
                  flying && 'origin-bottom [transition-timing-function:var(--ease-snappy),var(--ease-glide)]'
                )}
              >
                {flying && (
                  <span
                    className={cn(
                      'absolute top-4 flex items-center gap-1 rounded-md border-2 bg-card px-2 py-0.5 text-sm font-medium',
                      leaving === 'approved'
                        ? 'left-4 border-primary text-primary'
                        : 'right-4 border-destructive text-destructive'
                    )}
                  >
                    {leaving === 'approved' ? (
                      <Check className="size-4" aria-hidden />
                    ) : (
                      <X className="size-4" aria-hidden />
                    )}
                    {leaving === 'approved' ? 'Approved' : 'Sent back'}
                  </span>
                )}
                <div className="flex items-center justify-between gap-3">
                  <TypeMark type={e.activityType} size={40} />
                  <p className="text-xs text-muted-foreground tabular-nums">{fmtDay(e.date)}</p>
                </div>
                <h3 className="mt-auto pt-2 text-xl font-medium wrap-anywhere">{e.volunteerName}</h3>
                <p className="text-sm wrap-anywhere text-text-2">{e.activityTitle}</p>
                {e.note && <ReviewNote note={e.note} />}
                <p className="mt-3 text-4xl leading-none font-medium tabular-nums">
                  {fmtHours(e.hours)}
                  <span className="ml-1 text-base font-normal text-muted-foreground">{e.hours === 1 ? 'hour' : 'hours'}</span>
                </p>
              </article>
            )
          })
        )}
      </div>
      {top && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={!top || !!leaving || review.pending}
            onClick={() => top && setSendingBack(top)}
            onKeyDown={preventRepeat}
            aria-label={top ? `Send back ${top.volunteerName}’s hours` : 'Send back'}
          >
            <X aria-hidden /> Send back
          </Button>
          <Button
            disabled={!top || !!leaving}
            pending={review.pending}
            onClick={(e) => void approve(e.detail === 0)} // detail 0: Enter or Space, so no flight
            onKeyDown={preventRepeat}
            aria-label={
              top ? `Approve ${hoursText(top.hours)} for ${top.volunteerName}` : 'Approve'
            }
          >
            <Check aria-hidden /> Approve
          </Button>
        </div>
      )}
      {/* Progress through this sitting, not just a count going down: how far along, and how much is left. */}
      {total > 0 && (
        <div className="mx-auto mt-5 w-full max-w-[380px]">
          <p className="text-xs text-text-2 tabular-nums">
            {fmtCount(done)} of {fmtCount(total)} reviewed
          </p>
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-track"
            role="progressbar"
            aria-label="Hour logs reviewed"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
          >
            <div
              className="h-full origin-left rounded-full bg-primary transition-transform duration-travel ease-snappy"
              style={{ transform: `scaleX(${done / total})` }}
            />
          </div>
        </div>
      )}
      {top && (
        <p id="stack-hint" className="mt-2 text-center text-xs text-muted-foreground">
          Shortcut: click the card, then press → to approve or ← to send back.
        </p>
      )}
      {log.length > 0 && (
        <ul
          className="mt-4 divide-y border-t text-sm"
          aria-label="Just reviewed"
          aria-live="polite"
        >
          {log.map(({ e, decision }) => (
            <li
              key={e.id}
              className="flex items-center gap-3 py-2 transition-[opacity,translate] duration-travel ease-snappy starting:-translate-y-1 starting:opacity-0"
            >
              <span
                className={cn(
                  'grid size-5 place-items-center rounded-full',
                  decision === 'approved'
                    ? 'bg-success-bg text-success-fg'
                    : 'bg-destructive/10 text-destructive'
                )}
              >
                {decision === 'approved' ? (
                  <Check className="size-3" aria-hidden />
                ) : (
                  <X className="size-3" aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{e.volunteerName}</span>{' '}
                <span className="text-muted-foreground">
                  · {fmtHours(e.hours)} h {decision}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <SendBack
        entry={sendingBack}
        onClose={() => setSendingBack(null)}
        onSent={() => {
          const e = sendingBack
          setSendingBack(null)
          if (e) void finish(e, 'sent back')
        }}
      />
    </Panel>
  )
}

/** Shifts short of people or of a skill, most pressing first (shiftsNeedingPeople), each with the way to fix it. */
function NeedsPeople({ shifts, upcoming }: { shifts: ShiftNeed[]; upcoming: number }): React.JSX.Element {
  const more = shifts.length - 5
  return (
    <Panel
      className="flex flex-col"
      title="Shifts that need people"
      description="Under half full or missing a skill. This week first."
    >
      {shifts.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<Check />}
          title={upcoming === 0 ? 'No upcoming shifts yet' : 'Every shift is in good shape'}
          description={
            upcoming === 0
              ? 'Add an activity, and it shows up here until enough people join.'
              : 'Each one is at least half full and has the skills it needs.'
          }
        />
      ) : (
        <ul className="divide-y">
          {shifts.slice(0, 5).map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <TypeMark type={s.type} size={32} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="flex flex-wrap gap-x-2">
                  <Link to={`/admin/activities/${s.id}`} className="min-w-0 font-medium wrap-anywhere hover:underline">
                    {s.title}
                  </Link>
                  <span className="whitespace-nowrap text-text-2">{fmtDay(s.startAt)}</span>
                </p>
                <div className="mt-1">
                  <SpotsRow confirmed={s.confirmed} capacity={s.capacity} />
                </div>
                {s.missingSkills.length > 0 && (
                  <p className="mt-1 line-clamp-2 text-xs text-text-2" title={s.missingSkills.join(', ')}>
                    Still needs: {s.missingSkills.join(', ')}
                  </p>
                )}
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/admin/activities/${s.id}`} aria-label={`Find volunteers for ${s.title}, ${fmtDay(s.startAt)}`}>
                  Find volunteers
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <Link
          to="/admin/activities"
          className="mt-auto self-start pt-4 text-sm text-text-2 underline underline-offset-4 hover:text-foreground"
        >
          and {fmtCount(more)} more in Activities
        </Link>
      )}
    </Panel>
  )
}

export function ImpactDashboard(): React.JSX.Element {
  const q = useQuery('dashboard.impact')
  const w = useWelcome()
  const { org } = useSession()
  const panels = entrance(w, 0, 10) // top row first, in reading order; the stat cards below follow
  return (
    <>
      <PageHeader
        title="Impact"
        subtitle={org}
        actions={
          // Nothing to report and nothing planned: the first step is an activity.
          q.data?.totalApprovedHours === 0 && q.data.upcomingActivities === 0 ? (
            <Button asChild>
              <Link to="/admin/activities/new">Add your first activity</Link>
            </Button>
          ) : (
            <Button asChild variant={q.data?.pendingApprovals ? 'outline' : 'default'}>
              <Link to="/admin/reports">Create report</Link>
            </Button>
          )
        }
      />
      <PageBody>
        <Loader query={q}>
          {(s) => {
            const topMax = Math.max(1, ...s.topActivities.map((t) => t.hours))
            const sixMonthTotal = s.hoursByMonth.reduce((t, m) => t + m.hours, 0)
            const top = (
              <Panel
                title="Top activities"
                action={<span className="text-sm text-muted-foreground">Hours, all time</span>}
              >
                {s.topActivities.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No approved hours yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {s.topActivities.map((t, i) => (
                      <li key={t.title} className="flex items-center gap-3">
                        <TypeMark type={t.type} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-3 text-sm">
                            <span className="truncate" title={t.title}>{t.title}</span>
                            <span className="shrink-0 text-text-2 tabular-nums">{fmtHours(t.hours)}</span>
                          </div>
                          <div className="mt-1.5 h-1.5 rounded-full bg-track" aria-hidden>
                            <div
                              className={cn('h-full origin-left rounded-full', w && 'animate-grow')}
                              style={{
                                background: typeInk(t.type),
                                width: `${(t.hours / topMax) * 100}%`,
                                animationDelay: w ? `${step('bar', i)}ms` : undefined
                              }}
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>
            )
            return (
              <div className="space-y-4">
                {/* The two to-do lists side by side, then how it's going. */}
                <div
                  className={cn('grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]', panels.className)}
                  style={panels.style}
                >
                  <NeedsPeople shifts={s.needsPeople} upcoming={s.upcomingActivities} />
                  <ReviewStack fresh={s.totalApprovedHours === 0} onChange={() => void q.reload()} />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {/* Once per login, left to right in reading order; gaps shrink so it lands as one wave. */}
                  <Stat
                    label="Volunteers"
                    value={s.volunteerCount}
                    note="With a Turnout account"
                    intro={w}
                    delay={step('enter', 4)}
                    rise={10}
                  />
                  <Stat
                    label="Upcoming activities"
                    value={s.upcomingActivities}
                    note="Open and scheduled"
                    intro={w}
                    delay={step('enter', 5)}
                    rise={8}
                  />
                  <Stat
                    label="Spots to fill"
                    value={s.openSpots}
                    note="Across upcoming activities"
                    intro={w}
                    delay={step('enter', 6)}
                    rise={8}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <Panel
                    className="flex flex-col"
                    title="Approved hours by month"
                    action={
                      // Said only when it differs: a young organization's six months are its whole history.
                      s.totalApprovedHours !== sixMonthTotal && (
                        <span className="text-sm text-muted-foreground tabular-nums">
                          {fmtHours(s.totalApprovedHours)} all time
                        </span>
                      )
                    }
                  >
                    {sixMonthTotal === 0 ? (
                      <EmptyState
                        className="flex-1"
                        icon={<ChartColumn />}
                        title={s.totalApprovedHours === 0 ? 'No approved hours yet' : 'No approved hours in the last 6 months'}
                        description="Once you approve logged hours, they show up here by month."
                      />
                    ) : (
                      <>
                        <p className="mb-4 text-4xl leading-none font-medium tabular-nums">
                          <CountUp value={sixMonthTotal} format={fmtHours} intro={w} delay={step('meter', 0)} />
                          <span className="ml-2 text-sm font-normal text-muted-foreground">hours in the last 6 months</span>
                        </p>
                        <MonthBars months={s.hoursByMonth} intro={w} />
                        {s.pendingApprovals > 0 && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            Hours still waiting for your review aren’t counted yet.
                          </p>
                        )}
                      </>
                    )}
                  </Panel>
                  {top}
                </div>
              </div>
            )
          }}
        </Loader>
      </PageBody>
    </>
  )
}
