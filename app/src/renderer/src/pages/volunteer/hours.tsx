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
import { HourPill } from '@/components/status'
import { FormField, numberValue } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { logHoursSchema } from '@shared/schemas'
import { fmtDate, fmtDay, fmtHours } from '@/lib/format'
import { withViewTransition } from '@/lib/utils'

function LogHoursForm({ onLogged }: { onLogged: (id: number) => void }): React.JSX.Element {
  const shifts = useQuery('hours.loggable')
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
            Sent {fmtHours(sent.hours)} h for {sent.title}. It counts once an admin approves it.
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
                className="w-full"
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
              className="w-32 tabular"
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
  const [fresh, setFresh] = useState<number | null>(null)
  const page = useShowMore(q.data)
  const approved =
    q.data?.filter((h) => h.status === 'approved').reduce((s, h) => s + h.hours, 0) ?? 0

  return (
    <>
      <PageHeader
        title="My hours"
        subtitle="Log hours after each shift. They count once an admin approves them."
        actions={
          <Button asChild variant={approved > 0 ? 'default' : 'outline'}>
            <Link to="/certificate">
              <Award aria-hidden /> Get my certificate
            </Link>
          </Button>
        }
      />
      <PageBody>
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <Panel title="Log hours" description="For shifts you were confirmed for.">
            <LogHoursForm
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
                    <Table className="table-fixed">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Activity</TableHead>
                          <TableHead className="w-32">Date</TableHead>
                          <TableHead className="w-16 text-right">Hours</TableHead>
                          <TableHead className="w-32">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {page.shown.map((h) => (
                          // The row just logged holds a faint wash for a moment, so the eye finds what changed.
                          <TableRow
                            key={h.id}
                            className={h.id === fresh ? 'animate-flash' : undefined}
                            style={{ viewTransitionName: `log-${h.id}` }}
                          >
                            <TableCell className="whitespace-normal">
                              <p className="font-medium">{h.activityTitle}</p>
                              {h.status === 'rejected' && h.reviewNote && (
                                <p className="mt-0.5 text-sm text-destructive">
                                  Reason: {h.reviewNote}
                                </p>
                              )}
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
