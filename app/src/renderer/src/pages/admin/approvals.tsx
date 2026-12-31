/** Hours to check: each shift's flyer beside the people who say they were there. */
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import { ClipboardCheck, Search, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { refreshNavCounts, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtHours, hoursText, whoIs } from '@/lib/format'
import { cn, withViewTransition } from '@/lib/utils'
import { fold } from '@shared/fold'
import type { HourLog, HourStatus } from '@shared/types'
import { DateMark, FlyerPrint, Masthead, Page, Panel, Switch, groupBy } from '@/components/kit'
import { Stamp, approvalToast, leaveTime, useReviewGuard, type Decision } from '@/components/review-stack'

/** What just happened to some rows: they fly off, the list closes the gap, and a message says it. */
type Settle = (ids: number[], decision: Decision, said: string, instant: boolean, undoId?: number) => Promise<void>
type ReviewButtons = ReturnType<typeof useReviewGuard>['buttons']

/**
 * One person's hours. Approve in place; sending back (or reopening an approved entry) opens the reason right under
 * the line it's about.
 */
function HourSlip({ log, settle, selection, leaving, buttons }: {
  log: HourLog
  buttons: ReviewButtons
  settle: Settle
  selection?: ReactNode
  /** Set while the row is on its way out. */
  leaving?: Decision
}): React.JSX.Element {
  const who = whoIs(log.volunteerName, log.sameNameEmail)
  const [asking, setAsking] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const [reason, setReason] = useState('')
  const review = useMutation('hours.review')
  const reopen = useMutation('hours.reopen')
  const reopening = log.status === 'approved'
  const m = reopening ? reopen : review
  const approve = async (instant: boolean): Promise<void> => {
    const result = await review.run({ ids: [log.id], decision: 'approved', note: '' })
    if (result) await settle([log.id], 'approved', `Approved ${hoursText(log.hours)} for ${who}`, instant, result.undoId)
  }
  const send = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const instant = (e.nativeEvent as SubmitEvent).submitter?.matches(':focus-visible') ?? true
    const r = reopening
      ? await reopen.run({ id: log.id, note: reason })
      : await review.run({ ids: [log.id], decision: 'rejected', note: reason })
    if (r === undefined) return
    setAsking(false)
    setReason('')
    // A reopened entry goes back to Waiting: nothing was sent back, so it leaves without the stamp.
    await settle([log.id], 'sent back', reopening ? `Reopened. ${who} can see why.` : `Sent back to ${who}`, reopening || instant)
  }
  const keep = (): void => {
    flushSync(() => {
      setAsking(false)
      m.clearField('note')
    })
    opener.current?.focus()
  }
  return (
    <li
      data-log={log.id}
      className="relative"
      inert={!!leaving}
      style={leaving ? undefined : { viewTransitionName: `log-${log.id}` }}
    >
      {leaving && <Stamp decision={leaving} className={leaving === 'approved' ? 'top-1/2 left-5 -translate-y-1/2' : 'top-1/2 right-5 -translate-y-1/2'} />}
      <div
        className={cn('px-5 py-4 transition-[transform,opacity] duration-leave', leaving && 'opacity-0 [transition-timing-function:var(--ease-snappy),var(--ease-glide)]')}
        style={leaving && { transitionDelay: 'var(--pocket)', transform: `translateX(${leaving === 'approved' ? 60 : -60}%)` }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {selection}
          <p className="w-[8.25rem] shrink-0 text-3xl leading-none font-extrabold tracking-tight tabular-nums">
            {fmtHours(log.hours)}
            <span className="ml-1 text-sm font-semibold tracking-normal">{log.hours === 1 ? 'hour' : 'hours'}</span>
            <span className="block text-sm font-normal tracking-normal text-text-2">{fmtHours(log.shiftHours)}-hour shift</span>
          </p>
          <div className="min-w-0 flex-1 basis-36">
            <Link to={`/admin/volunteers/${log.userId}`} className="font-semibold [overflow-wrap:anywhere] hover:underline">
              {log.volunteerName}
            </Link>
            {log.sameNameEmail && <p className="text-sm [overflow-wrap:anywhere]">{log.sameNameEmail}</p>}
            {log.note && <p className="text-sm text-text-2 [overflow-wrap:anywhere]">“{log.note}”</p>}
            {log.status === 'rejected' && log.reviewNote && (
              <p className="text-sm text-destructive [overflow-wrap:anywhere]">Sent back: {log.reviewNote}</p>
            )}
          </div>
          {!asking && log.status !== 'rejected' && (
            <div className="ml-auto flex shrink-0 gap-1 max-md:ml-0">
              <Button
                variant={reopening ? 'outline' : 'ghost'}
                size="sm"
                disabled={review.pending}
                ref={opener}
                onClick={() => setAsking(true)}
                aria-label={`${reopening ? 'Reopen' : 'Send back'} ${who}, ${log.activityTitle}`}
              >
                {reopening ? 'Reopen' : 'Send back'}
              </Button>
              {!reopening && (
                <Button
                  size="sm"
                  pending={review.pending}
                  {...buttons}
                  onClick={(e) => void approve(e.detail === 0)}
                  aria-label={`Approve ${who}, ${log.activityTitle}`}
                >
                  Approve
                </Button>
              )}
            </div>
          )}
        </div>
        {asking && (
          <form onSubmit={(e) => void send(e)} onKeyDown={(e) => { if (e.key === 'Escape' && !m.pending) keep() }} noValidate className="mt-4 max-w-xl">
            <FormField
              label={reopening ? 'Why reopen these hours?' : 'Why send these hours back?'}
              hint={
                reopening
                  ? 'They stop counting until you approve them again. The volunteer sees your reason.'
                  : 'The volunteer sees your reason and can log the hours again.'
              }
              error={m.fieldErrors.note}
            >
              {(p) => (
                <Textarea
                  {...p}
                  autoFocus
                  rows={2}
                  value={reason}
                  placeholder="The sign-in sheet shows 2 hours, not 3"
                  onChange={(e) => {
                    setReason(e.target.value)
                    m.clearField('note')
                  }}
                />
              )}
            </FormField>
            <div className="mt-3 flex gap-2">
              <Button type="submit" size="sm" pending={m.pending}>
                {reopening ? 'Reopen' : 'Send back'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={m.pending}
                onClick={keep}
              >
                Keep as it is
              </Button>
            </div>
          </form>
        )}
      </div>
    </li>
  )
}

/** A shift's flyer beside the people who say they were there. */
function ShiftLogs({ logs, settle, select, leaving, changed, buttons }: {
  logs: HourLog[]
  buttons: ReviewButtons
  settle: Settle
  select: (log: HourLog) => ReactNode
  leaving: (id: number) => Decision | undefined
  /** Some of its rows just left: it swaps in place at its new height, and only the rows and the shifts below slide. */
  changed: boolean
}): React.JSX.Element {
  const first = logs[0]!
  const review = useMutation('hours.review')
  const total = logs.reduce((n, l) => n + l.hours, 0)
  return (
    <section
      aria-label={`${first.activityTitle}, ${first.date}`}
      className="grid grid-cols-[12.5rem_minmax(0,1fr)] max-md:grid-cols-1 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]"
      style={changed ? undefined : { viewTransitionName: `shift-${first.activityId}` }}
    >
      <div data-activity={first.activityType} className="min-w-0">
        <div className="paper relative isolate flex h-full flex-col rounded-flyer p-5">
          <FlyerPrint type={first.activityType} />
          <DateMark stamp={first.date} className="pt-1" size="4.5rem" />
          <h2 className="type-name mt-6 [overflow-wrap:anywhere]">
            <Link to={`/admin/activities/${first.activityId}`} className="hover:underline">
              {first.activityTitle}
            </Link>
          </h2>
          <p className="mt-1.5 text-sm">
            {logs.length} {logs.length === 1 ? 'person' : 'people'}, {hoursText(total)}
          </p>
          {first.status === 'pending' && logs.length > 1 && (
            <Button
              className="mt-6 self-start"
              pending={review.pending}
              {...buttons}
              onClick={async (e) => {
                const instant = e.detail === 0
                const ids = logs.map((l) => l.id)
                const result = await review.run({ ids, decision: 'approved', note: '' })
                if (result) await settle(ids, 'approved', `Approved ${hoursText(total)} for ${logs.length} people`, instant, result.undoId)
              }}
            >
              Approve all {logs.length}
            </Button>
          )}
        </div>
      </div>
      <Panel className="flex min-w-0 flex-col justify-center">
        <ul className="divide-y">
          {logs.map((l) => (
            <HourSlip key={l.id} log={l} settle={settle} buttons={buttons} selection={select(l)} leaving={leaving(l.id)} />
          ))}
        </ul>
      </Panel>
    </section>
  )
}

const VIEWS: { key: HourStatus; label: string }[] = [
  { key: 'pending', label: 'Waiting' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Sent back' }
]

export function Approvals(): React.JSX.Element {
  const [view, setView] = useState<HourStatus>('pending')
  const [q, setQ] = useState('')
  const list = useQuery('hours.forReview', view)
  // Until the new view's rows arrive, the old ones must not show under its name.
  const data = list.data?.every((l) => l.status === view) ? list.data : undefined
  const term = fold(q.trim())
  const rows = (data ?? []).filter(
    (l) => !term || fold(whoIs(l.volunteerName, l.sameNameEmail)).includes(term) || fold(l.activityTitle).includes(term)
  )
  const page = useShowMore(rows, [view, q])
  const [selected, setSelected] = useState<number[]>([])
  const [reason, setReason] = useState<string | null>(null)
  const bulk = useMutation('hours.review')
  const guard = useReviewGuard()
  const ids = page.shown.map((l) => l.id)
  const picked = ids.filter((id) => selected.includes(id))
  const clearSelection = (): void => {
    setSelected([])
    setReason(null)
    bulk.clearField('note')
  }
  const [gone, setGone] = useState<{ ids: number[]; decision: Decision; shifts: number[] } | null>(null)
  // The rows fly off first (not for a keyboard press or reduced motion), then the ones below slide up into the gap.
  const settle: Settle = async (ids, decision, said, instant, undoId) => {
    guard.moving()
    const rows = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-log]')]
    const at = rows().findIndex((r) => ids.includes(Number(r.dataset.log)))
    const shifts = (list.data ?? []).filter((l) => ids.includes(l.id)).map((l) => l.activityId)
    flushSync(() => setGone({ ids: instant ? [] : ids, decision, shifts }))
    await leaveTime(instant)
    const refresh = async (): Promise<void> => {
      await list.reload()
      guard.settled()
      if (undoId) approvalToast(said, undoId, () => {
        clearSelection()
        void list.reload().then(guard.settled)
      })
      else if (decision === 'sent back') toast(said)
      setGone({ ids: [], decision, shifts })
      // The button just pressed left with its row: the keyboard moves on to the row that took its place, or the heading.
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return
        const left = rows()
        const next = left[Math.min(at, left.length - 1)]?.querySelector<HTMLElement>('[data-slot="button"]:last-of-type')
        ;(next ?? document.querySelector<HTMLElement>('#main h1'))?.focus()
      })
    }
    if (instant) await refresh()
    else withViewTransition(refresh)
    refreshNavCounts()
  }
  const decide = async (decision: 'approved' | 'rejected', instant: boolean): Promise<void> => {
    if (!picked.length || bulk.pending) return
    const result = await bulk.run({ ids: picked, decision, note: reason ?? '' })
    if (!result) return
    clearSelection()
    await settle(picked, decision === 'approved' ? 'approved' : 'sent back', decision === 'approved' ? 'Selected hours approved.' : 'Selected hours sent back.', instant, result.undoId)
  }
  const select = (l: HourLog): ReactNode => view === 'pending' && (
    <Checkbox
      aria-label={'Select ' + whoIs(l.volunteerName, l.sameNameEmail) + ', ' + l.activityTitle}
      checked={picked.includes(l.id)}
      onCheckedChange={(v) => setSelected(v ? [...picked, l.id] : picked.filter((id) => id !== l.id))}
    />
  )
  const n = data?.length ?? 0
  return (
    <Page>
      <Masthead
        title="Hours to check"
        actions={
          <div className="relative w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
            <Input
              data-page-search
              aria-label="Search by volunteer or shift"
              placeholder="Volunteer or shift"
              className="h-10 rounded-full pr-4 pl-10"
              value={q}
              onChange={(e) => { clearSelection(); setQ(e.target.value) }}
            />
          </div>
        }
      >
        {view !== 'pending' || !data
          ? 'Hours to check'
          : n === 0
            ? 'All hours are checked'
            : `${n} hour ${n === 1 ? 'log' : 'logs'} to check`}
      </Masthead>
      <div className="flex flex-wrap items-center gap-4">
        <Switch label="Which hours" value={view} onChange={(v) => { clearSelection(); setView(v) }} options={VIEWS} />
        {view === 'pending' && ids.length > 0 && (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={picked.length === ids.length ? true : picked.length > 0 ? 'indeterminate' : false}
              onCheckedChange={(v) => v ? setSelected(ids) : clearSelection()}
              disabled={reason !== null || bulk.pending}
            />
            Select all
          </label>
        )}
        {picked.length > 0 && reason === null && (
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" disabled={bulk.pending} onClick={() => setReason('')}>Send back selected</Button>
            <Button pending={bulk.pending} {...guard.buttons} onClick={(e) => void decide('approved', e.detail === 0)}>Approve {picked.length} selected</Button>
          </div>
        )}
      </div>
      {picked.length > 0 && reason !== null && (
        <form className="mt-5 max-w-2xl rounded-flyer border bg-card p-6" onSubmit={(e) => {
          e.preventDefault()
          void decide('rejected', (e.nativeEvent as SubmitEvent).submitter?.matches(':focus-visible') ?? true)
        }}>
          <FormField label="Why send these hours back?" hint="Each selected volunteer will see this reason." error={bulk.fieldErrors.note}>
            {(p) => <Textarea {...p} autoFocus rows={2} maxLength={500} value={reason}
              onChange={(e) => { setReason(e.target.value); bulk.clearField('note') }} />}
          </FormField>
          <div className="mt-3 flex gap-2">
            <Button type="submit" pending={bulk.pending}>Send back {picked.length} selected</Button>
            <Button type="button" variant="ghost" disabled={bulk.pending} onClick={() => { setReason(null); bulk.clearField('note') }}>Keep reviewing</Button>
          </div>
        </form>
      )}
      <div className="mt-7">
        <Loader query={{ ...list, data }} skeleton="table">
          {() =>
            rows.length === 0 ? (
              <EmptyState
                icon={q ? <SearchX /> : <ClipboardCheck />}
                title={q ? 'Nobody matches' : view === 'pending' ? 'Nothing waiting' : 'Nothing here yet'}
                description={
                  q
                    ? `${n} ${n === 1 ? 'entry is' : 'entries are'} in this list.`
                    : view === 'pending'
                      ? 'New hours show up here after each shift.'
                      : 'Hours you’ve checked are listed here.'
                }
                action={q ? <Button onClick={() => setQ('')}>Clear search</Button> : undefined}
              />
            ) : (
              <div className="space-y-5" inert={bulk.pending || reason !== null}>
                {groupBy(page.shown, (l) => `${l.activityId}`).map(([k, logs]) => (
                  <ShiftLogs key={k} logs={logs} buttons={guard.buttons} select={select} settle={settle} leaving={(id) => (gone?.ids.includes(id) ? gone.decision : undefined)} changed={!!gone?.shifts.includes(logs[0]!.activityId)} />
                ))}
                <ShowMore page={page} noun="entries" />
              </div>
            )
          }
        </Loader>
      </div>
    </Page>
  )
}
