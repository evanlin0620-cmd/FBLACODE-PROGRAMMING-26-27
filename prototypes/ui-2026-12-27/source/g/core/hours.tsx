/** PROTOTYPE variant G, Hours to check: the stack to throw from, beside the whole list for doing many at once. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ClipboardCheck, Search, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { TYPE_STYLE } from '@/lib/activity-style'
import { refreshNavCounts, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtDay, fmtHours, hoursText } from '@/lib/format'
import { fold } from '@shared/fold'
import type { HourLog, HourStatus } from '@shared/types'
import { cn } from '@/lib/utils'
import { Masthead, Page, Sheet, Switch, groupBy } from '../kit'
import { ThrowStack, useReview } from '../throw'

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
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {selection}
        <p className="w-20 shrink-0 text-3xl leading-none font-bold tracking-tight tabular-nums">
          {fmtHours(log.hours)}
          <span className="ml-1 text-sm font-normal tracking-normal">h</span>
        </p>
        <div className="min-w-0 flex-1 basis-40">
          <Link to={`/admin/volunteers/${log.userId}`} className="font-semibold [overflow-wrap:anywhere] hover:underline">
            {log.volunteerName}
          </Link>
          {showShift && <p className="text-sm text-text-2">{log.activityTitle}</p>}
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
        <form onSubmit={(e) => void send(e)} noValidate className="mt-4 max-w-xl">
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
              onClick={() => {
                setAsking(false)
                m.clearField('note')
              }}
            >
              Keep as it is
            </Button>
          </div>
        </form>
      )}
    </li>
  )
}

/** One shift's people, in the list beside the stack. */
function ShiftGroup({ logs, onDone, select }: {
  logs: HourLog[]
  onDone: () => Promise<unknown>
  /** The tick box, while they're waiting. Without it each line has its own action. */
  select?: (log: HourLog) => ReactNode
}): React.JSX.Element {
  const first = logs[0]!
  const { Icon } = TYPE_STYLE[first.activityType]
  return (
    <section aria-label={`${first.activityTitle}, ${first.date}`}>
      <div data-poster={first.activityType} className="flex items-center gap-3 px-5 pt-5 pb-2">
        <span className="c-paper c-block grid size-10 shrink-0 place-items-center"><Icon className="size-5" strokeWidth={1.5} aria-hidden /></span>
        <div className="min-w-0 text-sm">
          <h3 className="font-semibold [overflow-wrap:anywhere]">
            <Link to={`/admin/activities/${first.activityId}`} className="hover:underline">{first.activityTitle}</Link>
          </h3>
          <p className="text-text-2">{fmtDay(first.date)}</p>
        </div>
      </div>
      <ul className="divide-y">
        {logs.map((l) =>
          select ? (
            <li key={l.id}>
              <label className="flex cursor-pointer items-center gap-4 px-5 py-3 hover:bg-muted">
                {select(l)}
                <span className="min-w-0 flex-1">
                  <span className="font-medium [overflow-wrap:anywhere]">{l.volunteerName}</span>
                  {l.note && <span className="block text-sm text-text-2 [overflow-wrap:anywhere]">“{l.note}”</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{hoursText(l.hours)}</span>
              </label>
            </li>
          ) : (
            <HourSlip key={l.id} log={l} onDone={onDone} />
          )
        )}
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
  const review = useReview(view === 'pending' ? data : undefined, list.reload)
  const rows = (view === 'pending' ? review.list : (data ?? [])).filter(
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
  const select = (l: HourLog): ReactNode => (
    <Checkbox
      aria-label={'Select ' + l.volunteerName + ', ' + l.activityTitle}
      checked={picked.includes(l.id)}
      onCheckedChange={(v) => setSelected(v ? [...picked, l.id] : picked.filter((id) => id !== l.id))}
    />
  )
  const waiting = (
    <Sheet>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b px-5 py-2.5">
        <label className="flex cursor-pointer items-center gap-4 text-sm font-medium">
          <Checkbox
            checked={picked.length === ids.length ? true : picked.length > 0 ? 'indeterminate' : false}
            onCheckedChange={(v) => (v ? setSelected(ids) : clearSelection())}
            disabled={reason !== null || bulk.pending}
          />
          {picked.length === 0 ? 'Select all' : `${picked.length} selected`}
        </label>
        {picked.length > 0 && reason === null && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={bulk.pending} onClick={() => setReason('')}>Send back</Button>
            <Button size="sm" pending={bulk.pending} onClick={() => void decide('approved')}>Approve {picked.length}</Button>
          </div>
        )}
      </div>
      {picked.length > 0 && reason !== null && (
        <form className="border-b p-5" onSubmit={(e) => { e.preventDefault(); void decide('rejected') }}>
          <FormField label="Why send these hours back?" hint="Each selected volunteer will see this reason." error={bulk.fieldErrors.note}>
            {(p) => <Textarea {...p} autoFocus rows={2} maxLength={500} value={reason}
              onChange={(e) => { setReason(e.target.value); bulk.clearField('note') }} />}
          </FormField>
          <div className="mt-3 flex gap-2">
            <Button type="submit" size="sm" pending={bulk.pending}>Send back {picked.length}</Button>
            <Button type="button" size="sm" variant="ghost" disabled={bulk.pending} onClick={() => { setReason(null); bulk.clearField('note') }}>Keep reviewing</Button>
          </div>
        </form>
      )}
      <div className="divide-y" inert={bulk.pending || reason !== null}>
        {groupBy(page.shown, (l) => `${l.activityId}`).map(([k, logs]) => <ShiftGroup key={k} logs={logs} select={select} onDone={list.reload} />)}
      </div>
      <ShowMore page={page} noun="entries" />
    </Sheet>
  )
  const n = view === 'pending' ? review.list.length : (data?.length ?? 0)
  return (
    <Page>
      <Masthead
        title="Hours to check"
        actions={
          <div className="relative w-72">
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
        }
      >
        {view !== 'pending' || !data
          ? 'Hours to check'
          : n === 0
            ? 'All hours are checked'
            : `${n} hour ${n === 1 ? 'log' : 'logs'} to check`}
      </Masthead>
      <Switch label="Which hours" value={view} onChange={(v) => { review.flush(); clearSelection(); setView(v) }} options={VIEWS} />
      <div className="mt-6">
        <Loader query={{ ...list, data }} skeleton="table">
          {() =>
            view === 'pending' && !q ? (
              <div className={cn('grid items-start gap-10 max-lg:gap-7', rows.length > 0 ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]' : 'max-w-md grid-cols-1')}>
                <ThrowStack review={review} className="sticky top-6" />
                {rows.length > 0 && <div><h2 className="c-title mb-3">Or check several at once</h2>{waiting}</div>}
              </div>
            ) : rows.length === 0 && !(view === 'pending' && review.last) ? (
              <EmptyState
                icon={q ? <SearchX /> : <ClipboardCheck />}
                title={q ? 'Nobody matches' : 'Nothing here yet'}
                description={q ? `${n} ${n === 1 ? 'entry is' : 'entries are'} in this list.` : 'Hours you’ve checked are listed here.'}
                action={q ? <Button onClick={() => setQ('')}>Clear search</Button> : undefined}
              />
            ) : view === 'pending' ? (
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-10 max-lg:gap-7">
                <ThrowStack review={review} list={rows} className="sticky top-6" />
                {rows.length > 0 && <div><h2 className="c-title mb-3">Or check several at once</h2>{waiting}</div>}
              </div>
            ) : (
              <Sheet>
                <div className="divide-y">
                  {groupBy(page.shown, (l) => `${l.activityId}`).map(([k, logs]) => <ShiftGroup key={k} logs={logs} onDone={list.reload} />)}
                </div>
                <ShowMore page={page} noun="entries" />
              </Sheet>
            )
          }
        </Loader>
      </div>
    </Page>
  )
}
