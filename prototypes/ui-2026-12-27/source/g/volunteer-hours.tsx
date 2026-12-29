/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant G, my hours: a form on white paper, then the history month by month. */
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Award, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FieldGroup } from '@/components/ui/field'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { FormField, numberValue } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtMonthYear, hoursText } from '@/lib/format'
import { cn } from '@/lib/utils'
import { logHoursSchema } from '@shared/schemas'
import type { HourLog, LoggableShift } from '@shared/types'
import { DateMark, Masthead, Page, Section, Sheet, groupBy } from './kit'

function LogHoursForm({ shifts, initialShift, onLogged }: {
  shifts: LoggableShift[]
  initialShift: string
  onLogged: (id: number) => void
}): React.JSX.Element {
  const log = useMutation('hours.log', { success: 'Hours sent for approval.' })
  const [chosen, setActivityId] = useState(initialShift)
  const [typed, setHours] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState<{ title: string; hours: number } | null>(null)
  const picked = shifts.find((s) => String(s.activityId) === chosen) ?? (shifts.length === 1 ? shifts[0] : undefined)
  const activityId = picked ? String(picked.activityId) : ''
  const hours = typed ?? (picked ? String(picked.maxHours) : '')
  const input = { activityId: Number(activityId) || 0, hours: numberValue(hours), note }
  const check = useLiveCheck(logHoursSchema, input, log.fieldErrors, {
    hours: picked && input.hours > picked.maxHours
      ? `This shift was ${picked.maxHours} hours long, so you can log at most ${picked.maxHours}.`
      : undefined
  })

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const r = await log.run(input)
    if (r) {
      if (picked) setSent({ title: picked.title, hours: input.hours })
      check.reset()
      setActivityId('')
      setHours(null)
      setNote('')
      onLogged(r.id)
    }
  }

  const receipt = sent && <p role="status" className="text-sm [overflow-wrap:anywhere]">
    Sent {fmtHours(sent.hours)} h for {sent.title}. It counts once a coordinator approves it.
  </p>

  if (shifts.length === 0) {
    return (
      <Sheet className="space-y-1 px-6 py-4">
        <h2 className="sr-only">Log hours</h2>
        {receipt}
        <p className="text-sm text-text-2">No finished shifts are waiting for hours. After a shift you were confirmed for ends, it shows up here.</p>
      </Sheet>
    )
  }

  return (
    <Sheet className="p-6">
      <form onSubmit={submit} noValidate className="min-w-0">
        <div className="mb-5 flex min-h-16 items-center gap-4">
          {picked && <span data-poster={picked.type}><DateChip stamp={picked.startAt} /></span>}
          <div>
            <h2 className="c-h2">Log hours</h2>
            <p className="mt-1 text-sm text-text-2">{shifts.length} finished {shifts.length === 1 ? 'shift' : 'shifts'} to log</p>
          </div>
        </div>
        <FieldGroup className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-start gap-x-6 gap-y-5">
          <FormField label="Shift" error={check.error('activityId')}>
            {(p) => (
              <Select value={activityId} onValueChange={(v) => {
                setActivityId(v)
                setHours(null)
                log.clearField('activityId')
              }}>
                <SelectTrigger id={p.id} aria-invalid={p['aria-invalid']} aria-describedby={p['aria-describedby']}
                  className="min-h-9 w-full py-1.5 text-left whitespace-normal data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-2">
                  <SelectValue placeholder="Pick a finished shift" />
                </SelectTrigger>
                <SelectContent>
                  {shifts.map((s) => <SelectItem key={s.activityId} value={String(s.activityId)}>{s.title}, {fmtDay(s.startAt)}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField label="Hours worked" error={check.error('hours')} hint={
            picked ? `This shift was ${picked.maxHours} hours. Use quarter hours, like 2.5.` : 'Use quarter hours, like 2.5.'
          }>
            {(p) => (
              <Input {...p} type="number" inputMode="decimal" min={0.25} max={picked?.maxHours ?? 24} step={0.25}
                className="max-w-32 tabular-nums" value={hours} onBlur={check.touch('hours')} onChange={(e) => {
                  setHours(e.target.value)
                  log.clearField('hours')
                }} />
            )}
          </FormField>
          <div className="col-span-2">
            <FormField label="Note (optional)" error={check.error('note')}>
              {(p) => <Textarea {...p} rows={2} maxLength={500} value={note}
                onChange={(e) => setNote(e.target.value)} placeholder="Anything the coordinator should know" />}
            </FormField>
          </div>
        </FieldGroup>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" pending={log.pending}>Send for approval</Button>
          {receipt}
        </div>
      </form>
    </Sheet>
  )
}

const status: Record<HourLog['status'], string> = { approved: 'Approved', pending: 'Waiting', rejected: 'Sent back' }

/** The date of a row, on its kind's paper. Put `data-poster` on a wrapper. */
export function DateChip({ stamp, className }: { stamp: string; className?: string }): React.JSX.Element {
  return (
    <div className={cn('c-paper c-block grid h-16 w-[5.75rem] place-items-center', className)}>
      <DateMark stamp={stamp} size="2.25rem" />
    </div>
  )
}

function HourLine({ h, fresh }: { h: HourLog; fresh: boolean }): React.JSX.Element {
  return (
    <li data-poster={h.activityType} className={cn('grid grid-cols-[5.75rem_minmax(0,1fr)_4.5rem_5.5rem] items-center gap-x-4 px-5 py-3.5', fresh && 'flash-wash')}>
      <DateChip stamp={h.date} />
      <div className="min-w-0">
        <p className="font-semibold [overflow-wrap:anywhere]">{h.activityTitle}</p>
        <p className="text-sm text-text-2">{h.activityType}</p>
        {h.status === 'rejected' && h.reviewNote && (
          <p className="mt-0.5 text-sm text-destructive [overflow-wrap:anywhere]">Reason: {h.reviewNote}</p>
        )}
      </div>
      <p className="text-right font-semibold tabular-nums"><span className="text-lg">{fmtHours(h.hours)}</span> <span className="text-sm text-text-2">h</span></p>
      <p className="text-right text-sm font-semibold">{status[h.status]}</p>
    </li>
  )
}

export function MyHours(): React.JSX.Element {
  const logs = useQuery('hours.mine')
  const shifts = useQuery('hours.loggable')
  const [params] = useSearchParams()
  const initialShift = params.get('shift') ?? ''
  const page = useShowMore(logs.data)
  const [fresh, setFresh] = useState<number | null>(null)
  const approved = logs.data?.reduce((total, h) => total + (h.status === 'approved' ? h.hours : 0), 0)

  return (
    <Page>
      <Masthead title="My hours" sub="Log hours after each shift. They count once a coordinator approves them." actions={
        <Button asChild variant={shifts.data?.length === 0 && approved ? 'default' : 'outline'}>
          <Link to="/certificate"><Award aria-hidden /> Get my certificate</Link>
        </Button>
      }>
        {approved === undefined ? 'My hours' : `${hoursText(approved)} approved`}
      </Masthead>
      <Loader query={shifts} skeleton="form">
        {(list) => <LogHoursForm key={initialShift} shifts={list} initialShift={initialShift} onLogged={(id) => {
          setFresh(id)
          void shifts.reload()
          void logs.reload()
        }} />}
      </Loader>
      <Section title="Hours history">
        <Loader query={logs} skeleton="table">
          {(rows) => rows.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title="No hours logged yet" description="Your logged hours and their status will appear here." />
          ) : (
            <>
              <div className="space-y-7">
                {groupBy(page.shown, (h) => h.date.slice(0, 7)).map(([month, items]) => (
                  <div key={month}>
                    <h3 className="c-title mb-3">{fmtMonthYear(month)}</h3>
                    <Sheet><ul className="divide-y">{items.map((h) => <HourLine key={h.id} h={h} fresh={h.id === fresh} />)}</ul></Sheet>
                  </div>
                ))}
              </div>
              <ShowMore page={page} noun="entries" className="mt-4" />
            </>
          )}
        </Loader>
      </Section>
    </Page>
  )
}
