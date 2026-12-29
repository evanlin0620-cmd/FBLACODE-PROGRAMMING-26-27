/** PROTOTYPE variant F: shift flyers above the hours logged for them. */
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
import { fmtHours, hoursText } from '@/lib/format'
import { fold } from '@shared/fold'
import type { HourLog, HourStatus } from '@shared/types'
import { Cutout, DateMark, Masthead, Page, Switch, groupBy } from '../kit'

/**
 * One person's hours. Approve in place; sending back (or reopening an approved entry) opens the reason right under
 * the line it's about. `showShift` names the shift, for lists that aren't grouped by it.
 */
export function HourSlip({
  log,
  onDone,
  selection,
  showShift = false
}: {
  log: HourLog
  onDone: () => Promise<unknown>
  selection?: ReactNode
  showShift?: boolean
}): React.JSX.Element {
  const [asking, setAsking] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const [reason, setReason] = useState('')
  const review = useMutation('hours.review')
  const reopen = useMutation('hours.reopen')
  const reopening = log.status === 'approved'
  const m = reopening ? reopen : review
  const done = async (said: string): Promise<void> => {
    toast(said)
    await onDone()
    refreshNavCounts()
  }
  const approve = async (): Promise<void> => {
    if (await review.run({ ids: [log.id], decision: 'approved', note: '' }))
      await done(`Approved ${hoursText(log.hours)} for ${log.volunteerName}`)
  }
  const send = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const r = reopening
      ? await reopen.run({ id: log.id, note: reason })
      : await review.run({ ids: [log.id], decision: 'rejected', note: reason })
    if (r === undefined) return
    setAsking(false)
    setReason('')
    await done(reopening ? `Reopened. ${log.volunteerName} can see why.` : `Sent back to ${log.volunteerName}`)
  }
  const keep = (): void => {
    flushSync(() => {
      setAsking(false)
      m.clearField('note')
    })
    opener.current?.focus()
  }
  return (
    <li className={showShift ? 'px-4 py-3' : 'px-5 py-4'}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {selection}
        <p className="c-num w-16 shrink-0 text-[1.65rem] tabular-nums">
          {fmtHours(log.hours)}
          <span className="ml-1 text-sm font-normal tracking-normal">h</span>
        </p>
        <div className="min-w-0 flex-1 basis-40">
          <Link to={`/admin/volunteers/${log.userId}`} className="font-semibold [overflow-wrap:anywhere] hover:underline">
            {log.volunteerName}
          </Link>
          {showShift && <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{log.activityTitle}</p>}
          {log.note && <p className="text-sm text-text-2 [overflow-wrap:anywhere]">“{log.note}”</p>}
          {log.status === 'rejected' && log.reviewNote && (
            <p className="text-sm text-destructive [overflow-wrap:anywhere]">Sent back: {log.reviewNote}</p>
          )}
        </div>
        {!asking && log.status !== 'rejected' && (
          <div className="ml-auto flex shrink-0 gap-2">
            <Button
              variant={reopening ? 'outline' : 'ghost'}
              size="sm"
              disabled={review.pending}
              ref={opener}
              onClick={() => setAsking(true)}
              aria-label={`${reopening ? 'Reopen' : 'Send back'} ${log.volunteerName}, ${log.activityTitle}`}
            >
              {reopening ? 'Reopen' : 'Send back'}
            </Button>
            {!reopening && (
              <Button
                size="sm"
                pending={review.pending}
                onClick={() => void approve()}
                aria-label={`Approve ${log.volunteerName}, ${log.activityTitle}`}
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
    </li>
  )
}

/** An illustrated shift heading above the review slips. */
function ShiftSheetRow({ logs, onDone, select }: {
  logs: HourLog[]
  onDone: () => Promise<unknown>
  select: (log: HourLog) => ReactNode
}): React.JSX.Element {
  const first = logs[0]!
  const review = useMutation('hours.review')
  const total = logs.reduce((n, l) => n + l.hours, 0)
  return (
    <section
      aria-label={`${first.activityTitle}, ${first.date}`}
      data-poster={first.activityType}
      className="overflow-clip rounded-[1.25rem] border bg-card"
    >
      <div className="c-paper flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-3">
        <DateMark stamp={first.date} size="2.75rem" className="shrink-0" />
        <div className="min-w-0 flex-1 basis-36">
          <h2 className="c-title [overflow-wrap:anywhere]">
            <Link to={`/admin/activities/${first.activityId}`} className="hover:underline">
              {first.activityTitle}
            </Link>
          </h2>
          <p className="mt-1 text-sm">{first.activityType}</p>
          <p className="text-sm">
            {logs.length} {logs.length === 1 ? 'person' : 'people'}, {hoursText(total)}
          </p>
        </div>
        <Cutout type={first.activityType} className="w-20 shrink-0" />
        {first.status === 'pending' && logs.length > 1 && (
          <Button
            variant="outline"
            pending={review.pending}
            onClick={async () => {
              if (!(await review.run({ ids: logs.map((l) => l.id), decision: 'approved', note: '' }))) return
              toast(`Approved ${hoursText(total)} for ${logs.length} people`)
              await onDone()
              refreshNavCounts()
            }}
          >
            Approve all {logs.length}
          </Button>
        )}
      </div>
      <ul className="divide-y">
        {logs.map((l) => (
          <HourSlip key={l.id} log={l} onDone={onDone} selection={select(l)} />
        ))}
      </ul>
    </section>
  )
}

const VIEWS: { key: HourStatus; label: string }[] = [
  { key: 'pending', label: 'Waiting' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Sent back' }
]

export function Hours(): React.JSX.Element {
  const [view, setView] = useState<HourStatus>('pending')
  const [q, setQ] = useState('')
  const list = useQuery('hours.forReview', view)
  // Until the new view's rows arrive, the old ones must not show under its name.
  const data = list.data?.every((l) => l.status === view) ? list.data : undefined
  const term = fold(q.trim())
  const rows = (data ?? []).filter(
    (l) => !term || fold(l.volunteerName).includes(term) || fold(l.activityTitle).includes(term)
  )
  const page = useShowMore(rows, [view, q])
  const [selected, setSelected] = useState<number[]>([])
  const [reason, setReason] = useState<string | null>(null)
  const bulk = useMutation('hours.review')
  const ids = page.shown.map((l) => l.id)
  const picked = ids.filter((id) => selected.includes(id))
  const clearSelection = (): void => {
    setSelected([])
    setReason(null)
    bulk.clearField('note')
  }
  const decide = async (decision: 'approved' | 'rejected'): Promise<void> => {
    if (!picked.length || bulk.pending) return
    if (await bulk.run({ ids: picked, decision, note: reason ?? '' }) === undefined) return
    toast(decision === 'approved' ? 'Selected hours approved.' : 'Selected hours sent back.')
    clearSelection()
    await list.reload()
    refreshNavCounts()
  }
  const select = (l: HourLog): ReactNode => view === 'pending' && (
    <Checkbox
      aria-label={'Select ' + l.volunteerName + ', ' + l.activityTitle}
      checked={picked.includes(l.id)}
      onCheckedChange={(v) => setSelected(v ? [...picked, l.id] : picked.filter((id) => id !== l.id))}
    />
  )
  const n = data?.length ?? 0
  return (
    <Page>
      <Masthead
        title="Review hours"
        sub={view === 'pending' && data
          ? n === 0 ? 'All hours are checked' : `${n} hour ${n === 1 ? 'log is' : 'logs are'} waiting for approval`
          : undefined}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Switch label="Which hours" value={view} onChange={(v) => { clearSelection(); setView(v) }} options={VIEWS} />
        <div className="relative w-60" role="search">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
          <Input
            data-page-search
            aria-label="Search by volunteer or activity"
            placeholder="Volunteer or activity"
            className="h-10 pl-9"
            value={q}
            onChange={(e) => { clearSelection(); setQ(e.target.value) }}
          />
        </div>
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
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button variant="outline" disabled={bulk.pending} onClick={() => setReason('')}>Send back selected</Button>
            <Button pending={bulk.pending} onClick={() => void decide('approved')}>Approve {picked.length} selected</Button>
          </div>
        )}
      </div>
      {picked.length > 0 && reason !== null && (
        <form className="mt-4 rounded-[1.25rem] border bg-card p-5" onSubmit={(e) => { e.preventDefault(); void decide('rejected') }}>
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
      <div className="mt-5">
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
                  <ShiftSheetRow key={k} logs={logs} select={select} onDone={list.reload} />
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
