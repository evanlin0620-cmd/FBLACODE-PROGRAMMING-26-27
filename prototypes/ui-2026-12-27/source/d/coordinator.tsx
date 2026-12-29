// PROTOTYPE variant D: the coordinator's home (what needs you, then how it's going) and hour approvals.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Check, Search } from 'lucide-react'
import { MonthBars } from '@/components/month-bars'
import { Loader, ShowMore } from '@/components/page'
import { FormField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { fmtCount, fmtDay, fmtHours, fmtRange, fmtTime, hoursText } from '@/lib/format'
import { refreshNavCounts, useMutation, usePageTitle, useQuery, useShowMore } from '@/lib/hooks'
import { fold } from '@shared/fold'
import type { HourLog, HourStatus, ImpactStats, ShiftNeed } from '@shared/types'
import { Big, firstName, lengthOf, longDay, Page, Queue, Quiet, room, Say, span, Tally, type Step } from './shared'

type Next = (said?: string) => void
const quietLink = 'shrink-0 text-base text-text-2 underline-offset-4 hover:text-foreground hover:underline'

/** One hour log, with what's needed to judge it: what they claim against how long the shift ran. */
function ReviewStep({ log, next }: { log: HourLog; next: Next }): React.JSX.Element {
  const [reason, setReason] = useState<string | null>(null)
  const shift = useQuery('activities.get', log.activityId).data
  const review = useMutation('hours.review')
  const length = shift ? lengthOf(shift) : 0
  const gap = length - log.hours
  const name = firstName(log.volunteerName)
  const decide = async (decision: 'approved' | 'rejected'): Promise<void> => {
    if (!(await review.run({ ids: [log.id], decision, note: reason ?? '' }))) return
    refreshNavCounts()
    next(decision === 'approved' ? `Approved ${hoursText(log.hours)} for ${log.volunteerName}.` : `Sent back to ${log.volunteerName} with your reason.`)
  }
  if (reason !== null)
    return (
      <Say
        key="reason"
        title={<>What should {name} fix?</>}
        lead={
          <>
            {name} sees your reason and can log the {hoursText(log.hours)} at {log.activityTitle} again.
          </>
        }
        actions={
          <>
            <Big pending={review.pending} onClick={() => void decide('rejected')}>
              Send it back
            </Big>
            <Quiet onClick={() => setReason(null)}>Keep reviewing</Quiet>
          </>
        }
      >
        <div className="max-w-xl">
          <FormField label="Your reason" error={review.fieldErrors.note}>
            {(p) => (
              <Textarea
                {...p}
                autoFocus
                rows={3}
                className="text-lg"
                placeholder="The sign-in sheet shows 2 hours, not 3."
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value)
                  review.clearField('note')
                }}
              />
            )}
          </FormField>
        </div>
      </Say>
    )
  return (
    <Say
      title={
        <>
          {log.volunteerName} logged {hoursText(log.hours).replace(' ', '\u00a0')} at {log.activityTitle}.
        </>
      }
      lead={
        shift && (
          <>
            {longDay(log.date)}. The shift ran {fmtRange(shift.startAt, shift.endAt)}, {hoursText(length)}.
          </>
        )
      }
      art={shift ? <Tally filled={log.hours} total={Math.ceil(Math.max(length, log.hours))} label={`${hoursText(log.hours)} of a ${hoursText(length)} shift`} /> : <span />}
      actions={
        <>
          <Big pending={review.pending} onClick={() => void decide('approved')}>
            Approve {hoursText(log.hours)}
          </Big>
          <Quiet onClick={() => setReason('')}>Send back</Quiet>
          <Quiet onClick={() => next()}>Later</Quiet>
        </>
      }
    >
      {shift && (
        <div className="max-w-md text-lg">
          <p className="font-medium">{gap === 0 ? 'That’s the whole shift.' : gap > 0 ? `That’s ${span(gap)} less than the whole shift.` : `That’s ${span(-gap)} more than the shift ran.`}</p>
          <p className="mt-1 text-base text-text-2 [overflow-wrap:anywhere]">{log.note ? `“${log.note}”` : `${name} didn’t leave a note.`}</p>
        </div>
      )}
    </Say>
  )
}

/** A shift short of people, with the best matches already picked. */
function InviteStep({ shift, next }: { shift: ShiftNeed; next: Next }): React.JSX.Element {
  const found = useQuery('volunteers.suggest', shift.id)
  const invite = useMutation('volunteers.invite')
  const [off, setOff] = useState<number[]>([]) // unticked
  const [busy, setBusy] = useState(false)
  const best = (found.data ?? []).filter((v) => !v.invited).slice(0, 3)
  const picked = best.filter((v) => !off.includes(v.userId))
  const invited = (found.data ?? []).filter((v) => v.invited).length
  const left = shift.capacity - shift.confirmed
  const send = async (): Promise<void> => {
    setBusy(true)
    let sent = 0
    for (const v of picked) if ((await invite.run({ activityId: shift.id, userId: v.userId })) !== undefined) sent++
    setBusy(false)
    if (sent === picked.length) next(`Invited ${picked.map((v) => firstName(v.fullName)).join(', ')} to ${shift.title}.`)
    else void found.reload()
  }
  const open = <Link to={`/admin/activities/${shift.id}`}>Open the shift</Link>
  return (
    <Say
      title={
        <>
          {shift.title} needs {left} more {left === 1 ? 'person' : 'people'}.
        </>
      }
      lead={
        <>
          {longDay(shift.startAt)} at {fmtTime(shift.startAt)}.
          {shift.missingSkills.length > 0 && <> Nobody going yet has {shift.missingSkills.join(' or ')}.</>}
          {invited > 0 && ` ${invited} already invited.`}
        </>
      }
      art={<Tally filled={shift.confirmed} total={shift.capacity} max={30} label={`${shift.confirmed} of ${shift.capacity} spots filled`} />}
      actions={
        <>
          {best.length > 0 ? (
            <Big pending={busy} disabled={picked.length === 0} onClick={() => void send()}>
              {picked.length === 1 ? `Invite ${firstName(picked[0]!.fullName)}` : `Invite ${picked.length === 0 ? 'someone' : `these ${picked.length}`}`}
            </Big>
          ) : (
            <Big asChild>{open}</Big>
          )}
          {best.length > 0 && <Quiet asChild>{open}</Quiet>}
          <Quiet onClick={() => next()}>Later</Quiet>
        </>
      }
    >
      {found.data &&
          (best.length > 0 ? (
            <ul aria-label="Best matches" className="max-w-xl divide-y">
              {best.map((v) => (
                <li key={v.userId}>
                  <label className="flex cursor-pointer items-center gap-4 py-2.5">
                    <Checkbox className="size-6" checked={!off.includes(v.userId)} onCheckedChange={(on) => setOff(on ? off.filter((x) => x !== v.userId) : [...off, v.userId])} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg leading-snug font-medium">{v.fullName}</span>
                      <span className="block text-sm text-text-2">{v.note}</span>
                    </span>
                    <span className="shrink-0 text-sm text-text-2 tabular-nums">Match {v.score} of 100</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="max-w-md text-base text-text-2">{invited > 0 ? 'Everyone who fits well is already invited.' : 'No volunteer fits this one well yet.'}</p>
          ))}
    </Say>
  )
}

function QueueEnd({ home = false }: { home?: boolean }): React.JSX.Element {
  const pending = useQuery('hours.forReview', 'pending')
  return (
    <Loader query={pending} skeleton="form">
      {(logs) => logs.length ? (
        <Say
          title={logs.length === 1 ? 'One time entry still needs a decision.' : `${logs.length} time entries still need a decision.`}
          lead="Review them now or come back to Hours later."
          actions={<Big asChild><Link to="/admin/approvals?see=list">Review waiting hours</Link></Big>}
        />
      ) : home ? <CaughtUp /> : (
        <Say
          title={<><Check className="mr-3 inline size-[0.8em] align-[-0.08em] text-primary" strokeWidth={3} aria-hidden />All hours are checked.</>}
          lead="New ones land here as soon as a volunteer sends them."
          actions={
            <>
              <Big asChild><Link to="/admin">See what’s next</Link></Big>
              <Quiet asChild><Link to="/admin/approvals?see=list">Look back at past ones</Link></Quiet>
            </>
          }
        />
      )}
    </Loader>
  )
}

function CaughtUp(): React.JSX.Element {
  const s = useQuery('dashboard.impact').data
  if (!s) return <></>
  const empty = s.totalApprovedHours === 0 && s.upcomingActivities === 0
  return (
    <Say
      title={empty ? 'Add your first shift.' : 'You’re through today’s list.'}
      lead={empty ? 'Volunteers can sign up as soon as it’s here.' : `${hoursText(s.totalApprovedHours)} given so far, by ${fmtCount(s.volunteerCount)} volunteers. ${fmtCount(s.upcomingActivities)} shifts are coming up.`}
      actions={
        <>
          <Big asChild>{empty ? <Link to="/admin/activities/new">Add a shift</Link> : <Link to="/admin?see=impact">See our impact</Link>}</Big>
          {!empty && (
            <Quiet asChild>
              <Link to="/admin/activities/new">Add a shift</Link>
            </Quiet>
          )}
        </>
      }
    />
  )
}

function Impact({ s }: { s: ImpactStats }): React.JSX.Element {
  const months = s.hoursByMonth.reduce((t, m) => t + m.hours, 0)
  const top = Math.max(1, ...s.topActivities.map((t) => t.hours))
  return (
    <Page
      title={`Volunteers gave ${hoursText(months)} in the last six months.`}
      lead={`${fmtCount(s.volunteerCount)} volunteers, ${fmtCount(s.upcomingActivities)} shifts coming up, ${fmtCount(s.openSpots)} spots still open.`}
      action={
        <Button size="lg" asChild>
          <Link to="/admin/reports">Make a report</Link>
        </Button>
      }
    >
      <h2 className="sr-only">Approved hours by month</h2>
      <div className="flex h-72 flex-col [&_.text-2xs]:text-sm">
        <MonthBars months={s.hoursByMonth} />
      </div>
      {s.topActivities.length > 0 && (
        <section className="mt-14">
          <h2 className="text-2xl font-medium">Where the hours went</h2>
          <ul className="mt-4 space-y-2">
            {s.topActivities.map((t) => (
              // The band's length is the figure.
              <li key={t.title} className="flex items-center gap-4">
                <div className="relative min-w-0 flex-1 px-5 py-3 text-lg font-medium">
                  <div style={{ ...room(t.type), width: `${(t.hours / top) * 100}%` }} className="d-room absolute inset-y-0 left-0 rounded-2xl" aria-hidden />
                  <span className="relative">{t.title}</span>
                </div>
                <span className="w-24 shrink-0 text-right text-lg tabular-nums">{hoursText(t.hours)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-10 text-base">
        <Link to="/admin" className="underline hover:text-primary">
          Back to what’s next
        </Link>
      </p>
    </Page>
  )
}

export function CoordinatorHome(): React.JSX.Element {
  usePageTitle('Next')
  const stats = useQuery('dashboard.impact')
  const logs = useQuery('hours.forReview', 'pending')
  const [params] = useSearchParams()
  const both = { ...stats, error: stats.error ?? logs.error, data: stats.data && logs.data && { s: stats.data, logs: logs.data } }
  return (
    <Loader query={both} skeleton="form">
      {({ s, logs }) =>
        params.get('see') === 'impact' ? (
          <Impact s={s} />
        ) : (
          <Queue
            // Five of each at most: this is what's next, not everything there is.
            steps={[
              ...logs.slice(0, 5).map((l): Step => ({ key: `log-${l.id}`, type: l.activityType, name: `Check ${l.volunteerName}’s hours`, body: (next) => <ReviewStep log={l} next={next} /> })),
              ...s.needsPeople.slice(0, 5).map((n): Step => ({ key: `need-${n.id}`, type: n.type, name: `Find people for ${n.title}`, body: (next) => <InviteStep shift={n} next={next} /> }))
            ]}
            end={<QueueEnd home />}
            extra={
              <Link to="/admin?see=impact" className={quietLink}>
                Our impact
              </Link>
            }
          />
        )
      }
    </Loader>
  )
}

// ---------- Approvals ----------

const TABS: [HourStatus, string][] = [
  ['pending', 'Waiting'],
  ['approved', 'Approved'],
  ['rejected', 'Sent back']
]

function LogList({ tab }: { tab: HourStatus }): React.JSX.Element {
  const list = useQuery('hours.forReview', tab)
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<number[]>([])
  const [asking, setAsking] = useState<number[] | null>(null)
  const [reason, setReason] = useState('')
  const review = useMutation('hours.review', { success: 'Saved' })
  const reopen = useMutation('hours.reopen', { success: 'Moved back to Waiting' })
  const again = tab === 'approved'
  const change = again ? reopen : review
  const rows = (list.data ?? []).filter((h) => fold(`${h.volunteerName} ${h.activityTitle}`).includes(fold(q.trim())))
  const page = useShowMore(rows, [tab, q], 50)
  const ids = page.shown.filter((h) => picked.includes(h.id)).map((h) => h.id)
  const saved = (): void => {
    setPicked([])
    setAsking(null)
    setReason('')
    refreshNavCounts()
    void list.reload()
  }
  return (
    <>
      <div className="mb-3 flex min-h-11 flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2" aria-hidden />
          <Input data-page-search aria-label="Search by volunteer or shift" placeholder="Volunteer or shift" className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {ids.length > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="lg" onClick={() => setAsking(ids)}>
              Send back {ids.length}
            </Button>
            <Button size="lg" pending={review.pending && !asking} onClick={async () => (await review.run({ ids, decision: 'approved', note: '' })) && saved()}>
              Approve {ids.length}
            </Button>
          </div>
        )}
      </div>
      <Loader query={list} skeleton="table">
        {() =>
          rows.length === 0 ? (
            <p className="py-10 text-xl">{q ? `Nothing matches “${q}”.` : tab === 'pending' ? 'No hours are waiting.' : 'Nothing here yet.'}</p>
          ) : (
            <ul className="divide-y border-y">
              {page.shown.map((h) => (
                <li key={h.id} className="flex items-center gap-5 py-3.5">
                  {tab === 'pending' && (
                    <Checkbox
                      className="size-6"
                      aria-label={`Select ${h.volunteerName}, ${h.activityTitle}`}
                      checked={picked.includes(h.id)}
                      onCheckedChange={(on) => setPicked(on ? [...picked, h.id] : picked.filter((x) => x !== h.id))}
                    />
                  )}
                  <span className="w-16 shrink-0 text-2xl font-medium tabular-nums">
                    {fmtHours(h.hours)}
                    <span className="ml-0.5 text-sm font-normal text-text-2">h</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/volunteers/${h.userId}`} className="text-lg font-medium hover:underline">
                      {h.volunteerName}
                    </Link>
                    <p className="text-base text-text-2 [overflow-wrap:anywhere]">
                      {h.activityTitle}, {fmtDay(h.date)}
                      {h.note && <>, “{h.note}”</>}
                    </p>
                    {tab === 'rejected' && h.reviewNote && <p className="text-base [overflow-wrap:anywhere]">Your reason: {h.reviewNote}</p>}
                  </div>
                  {again && (
                    <Button variant="ghost" onClick={() => setAsking([h.id])} aria-label={`Reopen ${h.volunteerName}, ${h.activityTitle}`}>
                      Reopen
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </Loader>
      <ShowMore page={page} noun="entries" />
      <Dialog open={asking !== null} onOpenChange={(o) => !o && !change.pending && setAsking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{again ? 'Reopen these hours?' : `Send ${asking?.length === 1 ? 'this' : `these ${asking?.length}`} back?`}</DialogTitle>
            <DialogDescription>{again ? 'They stop counting until you approve them again. The volunteer sees your reason.' : 'Each volunteer sees your reason and can log the hours again.'}</DialogDescription>
          </DialogHeader>
          <FormField label="Your reason" error={change.fieldErrors.note}>
            {(p) => (
              <Textarea
                {...p}
                autoFocus
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value)
                  change.clearField('note')
                }}
              />
            )}
          </FormField>
          <DialogFooter>
            <Button variant="ghost" size="lg" onClick={() => setAsking(null)}>
              Cancel
            </Button>
            <Button
              size="lg"
              pending={change.pending}
              onClick={async () => {
                const r = again ? await reopen.run({ id: asking![0]!, note: reason }) : await review.run({ ids: asking!, decision: 'rejected', note: reason })
                if (r !== undefined) saved()
              }}
            >
              {again ? 'Reopen' : 'Send back'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function LogLists(): React.JSX.Element {
  return (
    <Page
      title="All logged hours"
      lead="Approve several at once, or look back at what you decided."
      action={
        <Button variant="outline" size="lg" asChild>
          <Link to="/admin/approvals">One at a time</Link>
        </Button>
      }
    >
      <Tabs defaultValue="pending" className="gap-5">
        <TabsList>
          {TABS.map(([v, label]) => (
            <TabsTrigger key={v} value={v} className="px-4 text-base">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(([v]) => (
          <TabsContent key={v} value={v}>
            <LogList tab={v} />
          </TabsContent>
        ))}
      </Tabs>
    </Page>
  )
}

export function Approve(): React.JSX.Element {
  usePageTitle('Hours')
  const [params] = useSearchParams()
  const logs = useQuery('hours.forReview', 'pending')
  if (params.get('see') === 'list') return <LogLists />
  return (
    <Loader query={logs} skeleton="form">
      {(all) => (
        <Queue
          steps={all.map((l) => ({ key: `log-${l.id}`, type: l.activityType, name: `${l.volunteerName}, ${hoursText(l.hours)}`, body: (next) => <ReviewStep log={l} next={next} /> }))}
          extra={
            <Link to="/admin/approvals?see=list" className={quietLink}>
              See them all as a list
            </Link>
          }
          end={<QueueEnd />}
        />
      )}
    </Loader>
  )
}
