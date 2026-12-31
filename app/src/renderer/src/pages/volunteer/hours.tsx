/** The approved total beside the log form, then the hours history by month. */
import { useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Award, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FieldGroup } from '@/components/ui/field'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { CountUp } from '@/components/count-up'
import { TallyMarks } from '@/components/journey'
import { FormField, numberValue } from '@/components/form'
import { useKeepFocus, useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtDay, fmtHours, fmtMonthYear, hoursText } from '@/lib/format'
import { cn, withViewTransition } from '@/lib/utils'
import { logHoursSchema } from '@shared/schemas'
import type { HourLog, LoggableShift } from '@shared/types'
import { Group, Masthead, Page, Row, Rows, Section, Panel, groupBy, hoursFigure } from '@/components/kit'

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
      ? `This shift was ${hoursText(picked.maxHours)} long, so you can log at most ${picked.maxHours}.`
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
    Sent {hoursText(sent.hours)} for {sent.title}. It counts once a coordinator approves it.
  </p>

  if (shifts.length === 0) {
    return (
      <div className={cn('max-w-[60ch] space-y-2 self-center', sent && 'animate-tick [animation-delay:var(--vt-leave)]')}>
        {receipt}
        <p className="text-text-2">No finished shifts are waiting for hours. After a shift you were confirmed for ends, it shows up here.</p>
      </div>
    )
  }

  return (
    <section aria-label="Log hours" className="slab min-w-0 rounded-flyer p-7 max-lg:p-6"
      // The last shift to log takes the form with it: it fades instead of blinking out.
      style={shifts.length === 1 ? { viewTransitionName: 'log-form' } : undefined}>
      <h2 className="type-section">Log hours</h2>
      <p className="mt-1 text-sm text-text-2">{shifts.length} finished {shifts.length === 1 ? 'shift' : 'shifts'} to log</p>
      <form onSubmit={submit} noValidate className="mt-5">
        <FieldGroup className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-start gap-4">
          <div className="col-span-2">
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
          </div>
          <FormField label="Hours worked" error={check.error('hours')} hint={
            picked ? `This shift was ${hoursText(picked.maxHours)}. Use quarter hours, like 2.5.` : 'Use quarter hours, like 2.5.'
          }>
            {(p) => (
              <Input {...p} type="number" inputMode="decimal" min={0.25} max={picked?.maxHours ?? 24} step={0.25}
                className="max-w-32 tabular-nums" value={hours} onBlur={check.touch('hours')} onChange={(e) => {
                  setHours(e.target.value)
                  log.clearField('hours')
                }} />
            )}
          </FormField>
          <FormField label="Note (optional)" error={check.error('note')}>
            {(p) => <Textarea {...p} rows={2} maxLength={500} value={note}
              onChange={(e) => setNote(e.target.value)} placeholder="Anything the coordinator should know" />}
          </FormField>
          <Button type="submit" className="col-span-2 w-fit" pending={log.pending}>Send for approval</Button>
          {sent && <div className="col-span-2 animate-tick">{receipt}</div>}
        </FieldGroup>
      </form>
    </section>
  )
}

const status: Record<HourLog['status'], string> = { approved: 'Approved', pending: 'Waiting', rejected: 'Sent back' }

export function MyHours(): React.JSX.Element {
  const logs = useQuery('hours.mine')
  const home = useQuery('dashboard.volunteer')
  const goal = home.data?.hourGoal
  const shifts = useQuery('hours.loggable')
  const [params] = useSearchParams()
  const initialShift = params.get('shift') ?? ''
  const page = useShowMore(logs.data)
  const [fresh, setFresh] = useState<number | null>(null)
  const top = useRef<HTMLDivElement>(null)
  // Sending the last shift takes the form away.
  useKeepFocus(top, shifts.loading, () => top.current?.querySelector<HTMLElement>('button[type=submit]:not(:disabled)') ?? document.querySelector<HTMLElement>('#main h1'))
  const sum = (s: HourLog['status']): number => logs.data?.reduce((total, h) => total + (h.status === s ? h.hours : 0), 0) ?? 0
  const approved = sum('approved')
  const pending = sum('pending')

  return (
    <Page>
      <Masthead title="My hours" sub="Log hours after each shift. They count once a coordinator approves them." actions={
        <Button asChild variant={shifts.data?.length === 0 && approved ? 'default' : 'outline'}>
          <Link to="/certificate"><Award aria-hidden /> Get my certificate</Link>
        </Button>
      } />
      <div ref={top} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] items-start gap-5">
        <Panel className="min-h-60 p-7 max-lg:p-6">
          {logs.data && (
            <>
              <p className="flex flex-wrap items-end gap-x-3 gap-y-2 pt-1">
                <span className={hoursFigure(approved)}><CountUp value={approved} format={fmtHours} /></span>
                <span className="pb-1 text-sm leading-tight font-semibold">{goal && approved <= goal ? `of ${fmtHours(goal)} hours` : 'hours'}<br />approved</span>
              </p>
              {goal && (
                <div className="max-w-[12.5rem] pt-6">
                  <TallyMarks approved={approved} pending={pending} goal={goal} intro={false} />
                </div>
              )}
              {pending > 0 && <p key={pending} className={cn('pt-4 text-sm text-text-2', fresh !== null && 'animate-tick')}>{hoursText(pending)} waiting for a coordinator.</p>}
            </>
          )}
        </Panel>
        <Loader query={shifts} skeleton="form">
          {(list) => <LogHoursForm key={initialShift} shifts={list} initialShift={initialShift} onLogged={(id) => {
            setFresh(id)
            // Together, so the form, the tally and the new row change in one move.
            withViewTransition(() => Promise.all([shifts.reload(), logs.reload()]))
          }} />}
        </Loader>
      </div>
      <Section title="Hours history">
        <Loader query={logs} skeleton="table">
          {(rows) => rows.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title="No hours logged yet" description="Your logged hours and their status will appear here." />
          ) : (
            <>
              {groupBy(page.shown, (h) => h.date.slice(0, 7)).map(([month, items]) => (
                <Group key={month} title={fmtMonthYear(month)}>
                  <Rows>
                    {items.map((h) => (
                      <Row key={h.id} type={h.activityType} stamp={h.date} title={h.activityTitle} name={`log-${h.id}`} fresh={h.id === fresh}
                        meta={h.status === 'rejected' && h.reviewNote && <span className="text-destructive">Reason: {h.reviewNote}</span>}
                      >
                        <p className="w-24 text-right tabular-nums"><span className="text-2xl font-semibold">{fmtHours(h.hours)}</span> <span className="text-text-2">{h.hours === 1 ? 'hour' : 'hours'}</span></p>
                        <p className="w-20 text-right font-semibold">{status[h.status]}</p>
                      </Row>
                    ))}
                  </Rows>
                </Group>
              ))}
              <ShowMore page={page} noun="entries" className="mt-4" />
            </>
          )}
        </Loader>
      </Section>
    </Page>
  )
}
