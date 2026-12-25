/** Admin activity list, plus the create/edit page with roster, cancel, and delete. */
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronDown,
  Plus,
  Search,
  SearchX,
  Send
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { EmptyState, Loader, PageBody, PageHeader, Panel, ShowMore } from '@/components/page'
import { TypeMark } from '@/components/activity'
import { CapacityBar, Pill, SignupPill } from '@/components/status'
import { UnsavedChanges } from '@/components/unsaved'
import { LEAVE } from '@/lib/unsaved'
import { FormField, numberValue } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { activitySchema } from '@shared/schemas'
import { cn } from '@/lib/utils'
import { fmtCount, fmtDay, fmtRange, nowStamp } from '@/lib/format'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type Skill } from '@shared/types'

export function AdminActivities(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [includePast, setIncludePast] = useState(false)
  const list = useQuery('activities.list', { q: q.trim() || undefined, includePast })
  const page = useShowMore(list.data, [q, includePast])
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        title="Activities"
        subtitle="Create, edit, and cancel service activities. Click a row to manage it."
        actions={
          <Button asChild>
            <Link to="/admin/activities/new">
              <Plus aria-hidden /> New activity
            </Link>
          </Button>
        }
      />
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-3" role="search">
          <div className="relative w-[320px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              data-page-search
              aria-label="Search activities"
              className="pl-9"
              placeholder="Search by name or place"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={includePast} onCheckedChange={(c) => setIncludePast(!!c)} /> Show
            past activities
          </label>
        </div>
        <Loader query={list} skeleton="table">
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={q ? <SearchX /> : <CalendarPlus />}
                title={q ? 'No activities match' : 'No upcoming activities'}
                description={
                  q ? 'Try a different search.' : 'Create the first one so volunteers can sign up.'
                }
                action={
                  !q && (
                    <Button asChild>
                      <Link to="/admin/activities/new">New activity</Link>
                    </Button>
                  )
                }
              />
            ) : (
              <div className="rounded-2xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Activity</TableHead>
                      <TableHead>When</TableHead>
                      <TableHead>Spots</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {page.shown.map((a) => (
                      <TableRow
                        key={a.id}
                        className="cursor-pointer"
                        onClick={() => navigate(`/admin/activities/${a.id}`)}
                      >
                        <TableCell className="min-w-44 pl-4 whitespace-normal">
                          <div className="flex items-center gap-3">
                            <TypeMark type={a.type} size={36} />
                            <div className="min-w-0">
                              <Link
                                to={`/admin/activities/${a.id}`}
                                className="font-medium hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {a.title}
                              </Link>
                              <p className="text-xs text-muted-foreground">{a.type}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {fmtDay(a.startAt)}
                          <br />
                          {fmtRange(a.startAt, a.endAt)}
                        </TableCell>
                        <TableCell>
                          <CapacityBar activity={a} />
                        </TableCell>
                        <TableCell>
                          {a.status === 'cancelled' ? (
                            <Pill tone="red">Cancelled</Pill>
                          ) : a.endAt < nowStamp() ? (
                            <Pill>Finished</Pill>
                          ) : (
                            <Pill tone="green">Active</Pill>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ShowMore page={page} noun="activities" className="border-t" />
              </div>
            )
          }
        </Loader>
      </PageBody>
    </>
  )
}

interface Draft {
  title: string
  type: string
  description: string
  location: string
  date: string
  start: string
  end: string
  capacity: string
  skillIds: number[]
}

const toDraft = (a?: Activity): Draft => ({
  title: a?.title ?? '',
  type: a?.type ?? '',
  description: a?.description ?? '',
  location: a?.location ?? '',
  date: a?.startAt.slice(0, 10) ?? '',
  start: a?.startAt.slice(11) ?? '09:00',
  end: a?.endAt.slice(11) ?? '12:00',
  capacity: a ? String(a.capacity) : '10',
  skillIds: a?.skills.map((s) => s.id).sort((x, y) => x - y) ?? []
})

function ActivityForm({
  activity,
  skills,
  onSaved
}: {
  activity?: Activity
  skills: Skill[]
  onSaved?: () => void
}): React.JSX.Element {
  const navigate = useNavigate()
  const [d, setD] = useState<Draft>(() => toDraft(activity))
  const [saved, setSaved] = useState(d) // as last saved, or as opened
  const create = useMutation('activities.create')
  const update = useMutation('activities.update', {
    success: 'Changes saved. Anyone signed up sees a new time or place in Notifications.'
  })
  const m = activity ? update : create
  // Skills are optional and most shifts need none, so they sit behind "More options" unless this activity uses some.
  const [more, setMore] = useState(() => d.skillIds.length > 0)
  const data = {
    title: d.title,
    type: d.type as ActivityType,
    description: d.description,
    location: d.location,
    startAt: d.date ? `${d.date}T${d.start}` : '',
    endAt: d.date ? `${d.date}T${d.end}` : '',
    capacity: numberValue(d.capacity),
    skillIds: d.skillIds
  }
  const check = useLiveCheck(activitySchema, data, m.fieldErrors, {
    endAt:
      data.startAt && data.endAt && data.endAt <= data.startAt
        ? 'End time must be after the start time'
        : undefined
  })
  const set = <K extends keyof Draft>(k: K, v: Draft[K], field: string = k): void => {
    setD({ ...d, [k]: v })
    m.clearField(field)
    if (k === 'date' || k === 'start') m.clearField('endAt')
  }

  const submit = async (ev: FormEvent): Promise<void> => {
    ev.preventDefault()
    check.touchAll()
    const a = activity ? await update.run({ id: activity.id, data }) : await create.run(data)
    if (!a) return
    if (!activity)
      return void navigate(`/admin/activities/${a.id}`, {
        replace: true,
        state: { ...LEAVE, created: true }
      })
    setD(toDraft(a))
    setSaved(toDraft(a))
    onSaved?.()
  }

  return (
    <form onSubmit={submit} noValidate>
      <UnsavedChanges when={JSON.stringify(d) !== JSON.stringify(saved)} />
      <FieldGroup className="gap-4">
        <FormField label="Activity name" error={check.error('title')}>
          {(p) => (
            <Input
              {...p}
              value={d.title}
              onChange={(ev) => set('title', ev.target.value)}
              onBlur={check.touch('title')}
              placeholder="e.g. Saturday Food Pantry Sort"
            />
          )}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Type" error={check.error('type')}>
            {(p) => (
              <Select
                value={d.type}
                onValueChange={(v) => set('type', v)}
                onOpenChange={(open) => !open && check.touch('type')()}
              >
                <SelectTrigger
                  id={p.id}
                  aria-invalid={p['aria-invalid']}
                  aria-describedby={p['aria-describedby']}
                  className="w-full"
                >
                  <SelectValue placeholder="Pick a type" />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
          <FormField
            label="Volunteer slots"
            error={check.error('capacity')}
            hint="When it’s full, new sign-ups join a waitlist."
          >
            {(p) => (
              <Input
                {...p}
                type="number"
                min={1}
                max={500}
                className="tabular"
                value={d.capacity}
                onChange={(ev) => set('capacity', ev.target.value)}
                onBlur={check.touch('capacity')}
              />
            )}
          </FormField>
        </div>
        <FormField label="Location" error={check.error('location')}>
          {(p) => (
            <Input
              {...p}
              value={d.location}
              onChange={(ev) => set('location', ev.target.value)}
              onBlur={check.touch('location')}
              placeholder="e.g. Riverside Food Pantry, 220 Mill St"
            />
          )}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Date" error={!d.date && check.error('startAt') ? 'Pick a date' : undefined}>
            {(p) => (
              <Input
                {...p}
                type="date"
                value={d.date}
                onChange={(ev) => set('date', ev.target.value, 'startAt')}
                onBlur={check.touch('startAt')}
              />
            )}
          </FormField>
          <FormField label="Start time" error={d.date ? check.error('startAt') : undefined}>
            {(p) => (
              <Input
                {...p}
                type="time"
                value={d.start}
                onChange={(ev) => set('start', ev.target.value, 'startAt')}
                onBlur={check.touch('startAt')}
              />
            )}
          </FormField>
          <FormField label="End time" error={d.date ? check.error('endAt') : undefined}>
            {(p) => (
              <Input
                {...p}
                type="time"
                value={d.end}
                onChange={(ev) => set('end', ev.target.value, 'endAt')}
                onBlur={check.touch('endAt')}
              />
            )}
          </FormField>
        </div>
        <FormField label="Description" error={check.error('description')}>
          {(p) => (
            <Textarea
              {...p}
              rows={4}
              value={d.description}
              onChange={(ev) => set('description', ev.target.value)}
              onBlur={check.touch('description')}
              placeholder="What volunteers will do and what to bring"
            />
          )}
        </FormField>
        <div>
          <button
            type="button"
            onClick={() => setMore(!more)}
            aria-expanded={more}
            aria-controls="more-options"
            className="flex items-center gap-1.5 text-sm text-text-2 transition-transform duration-feedback ease-snappy hover:text-foreground motion-safe:not-focus-visible:active:scale-[0.97]"
          >
            <ChevronDown
              className={cn(
                'size-4 motion-safe:transition-transform duration-change ease-snappy',
                !more && '-rotate-90'
              )}
              strokeWidth={1.5}
              aria-hidden
            />
            More options
            {!more && d.skillIds.length > 0 && (
              <span className="text-muted-foreground"> · {d.skillIds.length} skills picked</span>
            )}
          </button>
          <div
            id="more-options"
            inert={!more}
            className={cn(
              'overflow-clip',
              !more && 'h-0'
            )}
          >
            <div className={cn(
              'transition-[opacity,translate] duration-change ease-snappy motion-reduce:transition-none',
              !more && 'opacity-0 motion-safe:-translate-y-1'
            )}>
              <div className="pt-3">
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">Skills that help (optional)</legend>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <label
                        key={s.id}
                        className="flex h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 text-sm hover:border-ring has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent"
                      >
                        <Checkbox
                          checked={d.skillIds.includes(s.id)}
                          onCheckedChange={(c) =>
                            set(
                              'skillIds',
                              c
                                ? [...d.skillIds, s.id].sort((x, y) => x - y)
                                : d.skillIds.filter((x) => x !== s.id)
                            )
                          }
                        />
                        {s.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="submit" pending={m.pending}>
            {activity ? 'Save changes' : 'Create activity'}
          </Button>
          {!activity && (
            <Button type="button" variant="ghost" onClick={() => navigate('/admin/activities')}>
              Cancel
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  )
}

export function NewActivity(): React.JSX.Element {
  const skills = useQuery('skills.list')
  return (
    <>
      <PageHeader
        title="New activity"
        subtitle="Volunteers can sign up as soon as you create it."
      />
      <PageBody className="mx-0 max-w-[760px]">
        <Loader query={skills} skeleton="form">
          {(s) => (
            <Panel>
              <ActivityForm skills={s} />
            </Panel>
          )}
        </Loader>
      </PageBody>
    </>
  )
}

function DangerZone({
  activity,
  onChanged
}: {
  activity: Activity
  onChanged: () => void
}): React.JSX.Element {
  const cancel = useMutation('activities.cancel', {
    success: 'Activity cancelled. Everyone signed up was notified.'
  })
  const del = useMutation('activities.delete', { success: 'Activity deleted.' })
  const navigate = useNavigate()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <Panel
      title="Cancel or delete"
      description="Cancelling keeps the history. Deleting removes it completely and isn’t allowed once hours are logged."
    >
      <div className="flex flex-wrap gap-2">
        <AlertDialog open={confirmCancel} onOpenChange={(open) => !cancel.pending && setConfirmCancel(open)}>
          <AlertDialogTrigger asChild>
            <Button variant="outline" disabled={activity.status === 'cancelled'}>
              {activity.status === 'cancelled' ? 'Already cancelled' : 'Cancel activity'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent aria-busy={cancel.pending}>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel {activity.title}?</AlertDialogTitle>
              <AlertDialogDescription>
                {activity.confirmed + activity.waitlisted === 0
                  ? 'Nobody has signed up yet.'
                  : `${fmtCount(activity.confirmed + activity.waitlisted)} signed up. They’ll see it’s cancelled when they next sign in, so call anyone who needs to know sooner.`}{' '}
                The activity stays in your records.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancel.pending}>Keep it</AlertDialogCancel>
              <AlertDialogAction
                pending={cancel.pending}
                onClick={async (e) => {
                  e.preventDefault() // stay open with the spinner while every sign-up is notified
                  if ((await cancel.run(activity.id)) === undefined) return
                  setConfirmCancel(false)
                  onChanged()
                }}
              >
                Cancel activity
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog open={confirmDelete} onOpenChange={(open) => !del.pending && setConfirmDelete(open)}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent aria-busy={del.pending}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {activity.title}?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes the activity and its sign-ups for good. It can’t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={del.pending}>Keep it</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
                pending={del.pending}
                onClick={async (e) => {
                  e.preventDefault()
                  if ((await del.run(activity.id)) !== undefined)
                    navigate('/admin/activities', { state: LEAVE })
                }}
              >
                Delete for good
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Panel>
  )
}

/**
 * Fill-a-shift assist: while a shift has open spots, the best-matched volunteers who haven't signed up, each with
 * their match and the main reason, and a one-click invite (sent to their notifications and the outbox).
 */
function SuggestedVolunteers({ activityId }: { activityId: number }): React.JSX.Element {
  const q = useQuery('volunteers.suggest', activityId)
  const invite = useMutation('volunteers.invite')
  const [inviting, setInviting] = useState<number | null>(null)
  return (
    <Panel
      title="Suggested volunteers"
      description="Strong matches who haven’t signed up yet, scored on skills, free times and interests."
    >
      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nobody else is a 50% match or better right now.
            </p>
          ) : (
            <ol className="divide-y">
              {list.map((v) => (
                <li key={v.userId} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/volunteers/${v.userId}`}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {v.fullName}
                    </Link>
                    <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      <span className="whitespace-nowrap text-text-2 tabular-nums">{v.score}% match</span> · {v.note}
                    </p>
                  </div>
                  {v.invited ? (
                    <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                      <Check className="size-3.5" aria-hidden /> Invited
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={invite.pending}
                      className="shrink-0"
                      pending={inviting === v.userId}
                      aria-label={`Invite ${v.fullName}`}
                      onClick={async () => {
                        setInviting(v.userId)
                        const result = await invite.run({ activityId, userId: v.userId })
                        setInviting(null)
                        if (result === undefined) return
                        toast.success(`Invite sent to ${v.fullName}.`, {
                          description: 'They’ll see it in Notifications when they next sign in.'
                        })
                        q.reload()
                      }}
                    >
                      <Send aria-hidden /> Invite
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          )
        }
      </Loader>
    </Panel>
  )
}

export function ManageActivity(): React.JSX.Element {
  const id = Number(useParams().id)
  const activity = useQuery('activities.get', id)
  const roster = useQuery('activities.roster', id)
  const skills = useQuery('skills.list')
  const both = {
    data: activity.data && skills.data ? { a: activity.data, s: skills.data } : undefined,
    error: activity.error ?? skills.error,
    loading: activity.loading,
    reload: activity.reload
  }
  const reloadAll = (): void => {
    activity.reload()
    roster.reload()
  }
  const created = (useLocation().state as { created?: boolean } | null)?.created
  const past = activity.data ? activity.data.endAt < nowStamp() : false

  return (
    <>
      <PageHeader
        title={activity.data?.title ?? 'Activity'}
        subtitle={
          activity.data
            ? `${fmtDay(activity.data.startAt)} · ${fmtRange(activity.data.startAt, activity.data.endAt)}`
            : undefined
        }
        actions={
          <Button variant="outline" asChild>
            <Link to="/admin/activities">
              <ArrowLeft aria-hidden /> All activities
            </Link>
          </Button>
        }
      />
      <PageBody>
        {created && (
          <p
            role="status"
            className="mb-5 flex flex-wrap items-center gap-x-2 rounded-xl bg-success-bg px-4 py-3 text-sm text-success-fg"
          >
            <Check className="size-4 shrink-0" aria-hidden />
            Activity created. Volunteers can sign up now.
            <Link to="/admin/activities/new" className="font-medium underline underline-offset-4">
              Create another
            </Link>
          </p>
        )}
        <Loader query={both} skeleton="form">
          {({ a, s }) => (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-5">
                <Panel
                  title="Details"
                  description={
                    past ? 'This activity already happened, so it can’t be edited.' : undefined
                  }
                >
                  {past || a.status === 'cancelled' ? (
                    <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-2 text-sm">
                      <dt className="text-muted-foreground">Type</dt>
                      <dd>{a.type}</dd>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd>{a.location}</dd>
                      <dt className="text-muted-foreground">Description</dt>
                      <dd>{a.description}</dd>
                    </dl>
                  ) : (
                    <ActivityForm
                      key={a.id + a.startAt + a.capacity}
                      activity={a}
                      skills={s}
                      onSaved={reloadAll}
                    />
                  )}
                </Panel>
                {!past && <DangerZone activity={a} onChanged={reloadAll} />}
              </div>
              <div className="space-y-5">
                <Panel title="Roster">
                  <CapacityBar activity={a} className="mb-4" />
                  <Loader query={roster} skeleton="table">
                    {(r) =>
                      r.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nobody has signed up yet.</p>
                      ) : (
                        <ol className="divide-y">
                          {r.map((p) => (
                            <li
                              key={p.userId}
                              className="flex items-center justify-between gap-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <Link
                                  to={`/admin/volunteers/${p.userId}`}
                                  className="block truncate text-sm font-medium hover:underline"
                                >
                                  {p.fullName}
                                </Link>
                                <p className="truncate text-xs text-muted-foreground" title={p.email}>{p.email}</p>
                                {p.plan && (
                                  <p className="text-xs text-muted-foreground">Plan: {p.plan}</p>
                                )}
                              </div>
                              <SignupPill status={p.status} position={p.position} activity={a} />
                            </li>
                          ))}
                        </ol>
                      )
                    }
                  </Loader>
                </Panel>
                {a.status === 'open' && a.startAt > nowStamp() && a.confirmed < a.capacity && (
                  <SuggestedVolunteers activityId={a.id} />
                )}
              </div>
            </div>
          )}
        </Loader>
      </PageBody>
    </>
  )
}
