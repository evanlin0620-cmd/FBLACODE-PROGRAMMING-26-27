/** PROTOTYPE variant F: a log slip above the volunteer's monthly hours ledger. */
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CountUp } from '@/components/count-up'
import { Award, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FieldGroup } from '@/components/ui/field'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { FormField, numberValue } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtMonthYear } from '@/lib/format'
import { logHoursSchema } from '@shared/schemas'
import type { HourLog, LoggableShift } from '@shared/types'
import { Cutout, DateMark, Masthead, Page, Section, Sheet, groupBy } from './kit'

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
      <Sheet className="space-y-2 px-5 py-4">
        <h2 className="c-title">Log hours</h2>
        {receipt}
        <p className="text-sm text-text-2">No finished shifts are waiting for hours. After a shift you were confirmed for ends, it shows up here.</p>
      </Sheet>
    )
  }

  return (
    <Sheet className="grid grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)]">
      <div data-poster={picked?.type} className={picked ? 'c-paper min-w-0 p-5 lg:p-6' : 'min-w-0 p-5 lg:p-6'}>
        <h2 className="c-h2">Log hours</h2>
        <p className="mt-1 text-sm text-text-2">{shifts.length} finished {shifts.length === 1 ? 'shift' : 'shifts'} to log</p>
        {picked && (
          <>
            <DateMark stamp={picked.startAt} size="clamp(2.8rem, 4vw, 3.75rem)" className="mt-6" />
            <Cutout type={picked.type} className="mx-auto mt-5 w-full max-w-40" />
            <p className="mt-2 text-center text-sm font-semibold">{picked.type}</p>
          </>
        )}
      </div>
      <form onSubmit={submit} noValidate className="min-w-0 p-5 lg:p-6">
        <FieldGroup className="grid grid-cols-[minmax(0,1fr)_minmax(0,10rem)] items-start gap-x-4 gap-y-3">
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
          <Button type="submit" className="col-span-2 w-fit" pending={log.pending}>Send for approval</Button>
          {sent && <div className="col-span-2">{receipt}</div>}
        </FieldGroup>
      </form>
    </Sheet>
  )
}

const status: Record<HourLog['status'], string> = { approved: 'Approved', pending: 'Waiting', rejected: 'Sent back' }

function HourLine({ h, fresh }: { h: HourLog; fresh: boolean }): React.JSX.Element {
  return (
    <li data-poster={h.activityType} className={fresh ? 'flash-wash flex items-center p-3' : 'flex items-center p-3'}>
      <div className="c-paper w-24 shrink-0 rounded-xl p-2">
        <DateMark stamp={h.date} size="2rem" />
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_4rem_5.75rem] items-center gap-x-4 px-5 py-3">
        <div className="min-w-0">
          <p className="font-semibold [overflow-wrap:anywhere]">{h.activityTitle}</p>
          {h.status === 'rejected' && h.reviewNote && (
            <p className="mt-0.5 text-sm text-destructive [overflow-wrap:anywhere]">Reason: {h.reviewNote}</p>
          )}
        </div>
        <p className="text-right font-semibold tabular-nums"><span className="text-lg">{fmtHours(h.hours)}</span> <span className="text-sm text-text-2">h</span></p>
        <p className="text-right text-sm font-semibold">{status[h.status]}</p>
      </div>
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
      } />
      {approved !== undefined && (
        <div className="mb-5 flex flex-wrap items-baseline gap-x-3 rounded-2xl bg-[var(--f-nav)] px-5 py-4">
          <span className="c-num text-4xl text-primary"><CountUp value={approved} format={fmtHours} /></span>
          <span className="text-sm font-semibold">approved hours</span>
        </div>
      )}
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
              <div className="space-y-6">
                {groupBy(page.shown, (h) => h.date.slice(0, 7)).map(([month, items]) => (
                  <div key={month} className="space-y-2">
                    <h3 className="c-title">{fmtMonthYear(month)}</h3>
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
