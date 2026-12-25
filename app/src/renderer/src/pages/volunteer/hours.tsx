/** My hours: log hours for finished shifts, see each entry's status, and get a certificate. */
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Award, ClipboardList } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { FieldGroup } from '@/components/ui/field'
import { EmptyState, Loader, PageBody, PageHeader, Panel, ShowMore } from '@/components/page'
import { TypeMark } from '@/components/activity'
import { HourPill } from '@/components/status'
import { FormField, numberValue } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useShowMore, type Query } from '@/lib/hooks'
import { logHoursSchema } from '@shared/schemas'
import type { ApiMap } from '@shared/api'
import { fmtDate, fmtDay, fmtHours } from '@/lib/format'
import { withViewTransition } from '@/lib/utils'

function LogHoursForm({
  shifts,
  onLogged
}: {
  shifts: Query<ApiMap['hours.loggable']['out']>
  onLogged: (id: number) => void
}): React.JSX.Element {
  const log = useMutation('hours.log', { success: 'Hours sent for approval.' })
  // "Log hours" on the volunteer home links here with ?shift=<id>, so that shift is already picked.
  const [params] = useSearchParams()
  const [chosen, setActivityId] = useState(params.get('shift') ?? '')
  const [typed, setHours] = useState<string | null>(null) // null until they type: follow the shift's length
  const [note, setNote] = useState('')
  const [sent, setSent] = useState<{ title: string; hours: number } | null>(null) // said back once the form empties
  // Fill in what the app already knows: the only finished shift, and that shift's full length (still editable).
  const activityId = chosen || (shifts.data?.length === 1 ? String(shifts.data[0].activityId) : '')
  const picked = shifts.data?.find((s) => String(s.activityId) === activityId)
  const hours = typed ?? (picked ? String(picked.maxHours) : '')
  const input = { activityId: Number(activityId) || 0, hours: numberValue(hours), note }
  // The shift's length is a meaning rule the backend checks too; checking it here says so while they type.
  const check = useLiveCheck(logHoursSchema, input, log.fieldErrors, {
    hours:
      picked && input.hours > picked.maxHours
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
      shifts.reload()
      onLogged(r.id)
    }
  }

  if (shifts.data && shifts.data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {sent && (
          <span className="mb-2 block text-foreground">
            Sent {fmtHours(sent.hours)} h for {sent.title}. It counts once a coordinator approves it.
          </span>
        )}
        No finished shifts are waiting for hours. After a shift you were confirmed for ends, it
        shows up here.
      </p>
    )
  }

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-4">
        <FormField label="Shift" error={check.error('activityId')}>
          {(p) => (
            <Select
              value={activityId}
              onValueChange={(v) => {
                setActivityId(v)
                setHours(null)
                log.clearField('activityId')
              }}
            >
              <SelectTrigger
                id={p.id}
                aria-invalid={p['aria-invalid']}
                aria-describedby={p['aria-describedby']}
                // Two lines at most: the date is what tells two shifts of one activity apart.
                className="min-h-9 w-full py-1.5 text-left whitespace-normal data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-2"
              >
                <SelectValue placeholder="Pick a finished shift" />
              </SelectTrigger>
              <SelectContent>
                {shifts.data?.map((s) => (
                  <SelectItem key={s.activityId} value={String(s.activityId)}>
                    {s.title} · {fmtDay(s.startAt)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
        <FormField
          label="Hours worked"
          error={check.error('hours')}
          hint={
            picked
              ? `This shift was ${picked.maxHours} hours. Use quarter hours, like 2.5.`
              : 'Use quarter hours, like 2.5.'
          }
        >
          {(p) => (
            <Input
              {...p}
              type="number"
              inputMode="decimal"
              min={0.25}
              max={picked?.maxHours ?? 24}
              step={0.25}
              className="max-w-32 tabular"
              value={hours}
              onBlur={check.touch('hours')}
              onChange={(e) => {
                setHours(e.target.value)
                log.clearField('hours')
              }}
            />
          )}
        </FormField>
        <FormField label="Note (optional)" error={check.error('note')}>
          {(p) => (
            <Textarea
              {...p}
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything the coordinator should know"
            />
          )}
        </FormField>
        <Button type="submit" className="w-fit" pending={log.pending}>
          Send for approval
        </Button>
      </FieldGroup>
    </form>
  )
}

export function MyHours(): React.JSX.Element {
  const q = useQuery('hours.mine')
  // Read here as well as in the form: while a shift still needs hours, sending them is the page's one filled button.
  const shifts = useQuery('hours.loggable')
  const [fresh, setFresh] = useState<number | null>(null)
  const page = useShowMore(q.data)
  const approved =
    q.data?.filter((h) => h.status === 'approved').reduce((s, h) => s + h.hours, 0) ?? 0

  return (
    <>
      <PageHeader
        title="My hours"
        subtitle="Log hours after each shift. They count once a coordinator approves them."
        actions={
          <Button asChild variant={shifts.data?.length === 0 && approved > 0 ? 'default' : 'outline'}>
            <Link to="/certificate">
              <Award aria-hidden /> Get my certificate
            </Link>
          </Button>
        }
      />
      <PageBody>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <Panel title="Log hours" description="For shifts you were confirmed for.">
            <LogHoursForm
              shifts={shifts}
              onLogged={(id) => {
                setFresh(id)
                withViewTransition(q.reload)
              }}
            />
          </Panel>
          <Panel
            title="History"
            description={q.data ? `${fmtHours(approved)} approved hours in total` : undefined}
          >
            <Loader query={q} skeleton="table">
              {(rows) =>
                rows.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardList />}
                    title="No hours logged yet"
                    description="Your logged hours and their status will appear here."
                  />
                ) : (
                  <>
                    {/* Fixed columns: a newly logged row can't re-flow the others, so rows slide without their text jumping. */}
                    {/* Pulled out by the cell padding: text lines up with the heading, the row hover sticks out past it. */}
                    <div className="-mx-2">
                      <Table className="min-w-[30rem] table-fixed">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Activity</TableHead>
                            <TableHead className="w-28">Date</TableHead>
                            <TableHead className="w-14 text-right">Hours</TableHead>
                            <TableHead className="w-28">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {page.shown.map((h) => (
                            // The row just logged holds a faint wash for a moment, so the eye finds what changed.
                            // On each cell: a row can't hold a positioned layer.
                            <TableRow
                              key={h.id}
                              className={h.id === fresh ? '[&>td]:flash-wash' : undefined}
                              style={{ viewTransitionName: `log-${h.id}` }}
                            >
                              <TableCell className="whitespace-normal">
                                <div className="flex items-center gap-2.5">
                                  <TypeMark type={h.activityType} />
                                  <div className="min-w-0">
                                    <p className="font-medium">{h.activityTitle}</p>
                                    {h.status === 'rejected' && h.reviewNote && (
                                      <p className="mt-0.5 text-sm text-destructive">
                                        Reason: {h.reviewNote}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground">
                                {fmtDate(h.date)}
                              </TableCell>
                              <TableCell className="text-right">{fmtHours(h.hours)}</TableCell>
                              <TableCell>
                                <HourPill status={h.status} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    <ShowMore page={page} noun="entries" />
                  </>
                )
              }
            </Loader>
          </Panel>
        </div>
      </PageBody>
    </>
  )
}
