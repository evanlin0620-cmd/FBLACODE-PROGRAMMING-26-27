/** PROTOTYPE variant E: making a shift (the form beside its flyer) and running one (flyer beside the roster). */
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Check, ChevronDown, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
import { Loader } from '@/components/page'
import { UnsavedChanges } from '@/components/unsaved'
import { FormField, numberValue } from '@/components/form'
import { LEAVE } from '@/lib/unsaved'
import { useLiveCheck, useMutation, useQuery } from '@/lib/hooks'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtCount, fmtRange, nowStamp } from '@/lib/format'
import { cn } from '@/lib/utils'
import { spotsLabel } from '../spots'
import { activitySchema } from '@shared/schemas'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type RosterEntry, type Skill } from '@shared/types'
import { DateMark, Masthead, Page, Poster, Section, Sheet, TearTabs, dayWord } from './kit'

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

/** The flyer the form is making. It needs a kind and a day before it can be drawn. */
function Preview({ d }: { d: Draft }): React.JSX.Element {
  const capacity = Math.floor(Number(d.capacity))
  return (
    <aside aria-label="Preview of the flyer" className="sticky top-6">
      {d.type && d.date && d.start && d.end && capacity >= 1 ? (
        <Poster
          level="h2"
          a={{
            id: 0,
            title: d.title.trim() || 'Your activity',
            type: d.type as ActivityType,
            startAt: `${d.date}T${d.start}`,
            endAt: `${d.date}T${d.end}`,
            location: d.location,
            confirmed: 0,
            capacity
          }}
        >
          <p>{d.type}</p>
        </Poster>
      ) : (
        <p className="grid min-h-80 place-items-center rounded-2xl border-2 border-dashed border-input p-8 text-center text-base text-text-2">
          Pick a type and a date to see your flyer here.
        </p>
      )}
      <p className="mt-3 text-sm text-text-2">This is what volunteers will see.</p>
    </aside>
  )
}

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
      return void navigate(`/admin/activities/${a.id}`, { replace: true, state: { ...LEAVE, created: true } })
    setD(toDraft(a))
    setSaved(toDraft(a))
    onSaved?.()
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className={
        activity
          ? 'max-w-[640px]'
          : 'grid grid-cols-[minmax(0,1fr)_16rem] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]'
      }
    >
      <UnsavedChanges when={JSON.stringify(d) !== JSON.stringify(saved)} />
      <Sheet className="p-6">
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
          <div className="grid grid-cols-2 items-start gap-4">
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
                        <span data-poster={t} className="size-3 rounded-full bg-[var(--p)]" aria-hidden /> {t}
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
          <div className="grid grid-cols-2 items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="max-lg:col-span-2">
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
            </div>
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
              className="flex items-center gap-1.5 text-sm font-semibold transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]"
            >
              <ChevronDown
                className={cn('size-4 duration-change ease-snappy motion-safe:transition-transform', !more && '-rotate-90')}
                aria-hidden
              />
              More options
              {!more && d.skillIds.length > 0 && (
                <span className="font-normal text-text-2">({d.skillIds.length} skills picked)</span>
              )}
            </button>
            <div id="more-options" inert={!more} className={cn('overflow-clip', !more && 'h-0')}>
              <div
                className={cn(
                  'transition-[opacity,translate] duration-change ease-snappy motion-reduce:transition-none',
                  !more && 'opacity-0 motion-safe:-translate-y-1'
                )}
              >
                <div className="pt-3 pb-1">
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">Skills that help (optional)</legend>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <label
                        key={s.id}
                        className="flex h-8 cursor-pointer items-center gap-2 rounded-full border border-input px-3 text-sm hover:bg-accent has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-accent"
                      >
                        <Checkbox
                          checked={d.skillIds.includes(s.id)}
                          onCheckedChange={(c) =>
                            set(
                              'skillIds',
                              c ? [...d.skillIds, s.id].sort((x, y) => x - y) : d.skillIds.filter((x) => x !== s.id)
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
          <div className="mt-2 flex gap-2">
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
      </Sheet>
      {!activity && <Preview d={d} />}
    </form>
  )
}

export function NewActivity(): React.JSX.Element {
  const skills = useQuery('skills.list')
  return (
    <Page>
      <Masthead title="New activity" sub="Volunteers can sign up as soon as you create it." />
      <Loader query={skills} skeleton="form">
        {(s) => <ActivityForm skills={s} />}
      </Loader>
    </Page>
  )
}

function DangerZone({ activity, onChanged }: { activity: Activity; onChanged: () => void }): React.JSX.Element {
  const cancel = useMutation('activities.cancel', {
    success: 'Activity cancelled. Everyone signed up was notified.'
  })
  const del = useMutation('activities.delete', { success: 'Activity deleted.' })
  const navigate = useNavigate()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <section aria-label="Cancel or delete" className="mt-14">
      <p className="mb-3 max-w-[62ch] text-sm text-text-2">
        Cancelling keeps the history. Deleting removes it completely and isn’t allowed once hours are logged.
      </p>
      <div className="flex flex-wrap gap-2">
        <AlertDialog open={confirmCancel} onOpenChange={(open) => !cancel.pending && setConfirmCancel(open)}>
          <AlertDialogTrigger asChild>
            <Button data-slot="button" variant="outline" disabled={activity.status === 'cancelled'}>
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
            <Button data-slot="button" variant="ghost" className="text-destructive">
              Delete
            </Button>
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
                  if ((await del.run(activity.id)) !== undefined) navigate('/admin/activities', { state: LEAVE })
                }}
              >
                Delete for good
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  )
}

/** While a shift has open spots: the best-matched volunteers who haven't signed up, with a one-click invite. */
function SuggestedVolunteers({ activityId }: { activityId: number }): React.JSX.Element {
  const q = useQuery('volunteers.suggest', activityId)
  const invite = useMutation('volunteers.invite')
  const [inviting, setInviting] = useState<number | null>(null)
  return (
    <Section title="Suggested volunteers" aside="Scored on skills, free times and interests">
      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <p className="text-base text-text-2">Nobody else is a 50% match or better right now.</p>
          ) : (
            <Sheet>
              <ol className="divide-y">
                {list.map((v) => (
                  <li key={v.userId} className="flex items-center gap-5 px-5 py-4">
                    <p className="w-20 shrink-0 text-3xl leading-none font-bold tracking-tight tabular-nums">
                      {v.score}
                      <span className="text-sm font-semibold tracking-normal">%</span>
                      <span className="sr-only"> match</span>
                    </p>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/admin/volunteers/${v.userId}`}
                        className="font-semibold [overflow-wrap:anywhere] hover:underline"
                      >
                        {v.fullName}
                      </Link>
                      <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{v.note}</p>
                    </div>
                    {v.invited ? (
                      <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold">
                        <Check className="size-4" aria-hidden /> Invited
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
            </Sheet>
          )
        }
      </Loader>
    </Section>
  )
}

function headline(a: Activity): string {
  const closed = closedLabel(a)
  if (closed === 'Cancelled') return 'This shift was cancelled'
  if (closed === 'Finished') return 'This shift is finished'
  if (closed) return 'This shift has started'
  const open = a.capacity - a.confirmed
  if (open <= 0) return a.waitlisted ? `Full, with ${fmtCount(a.waitlisted)} waiting` : 'Every spot is taken'
  return `${fmtCount(open)} ${open === 1 ? 'spot' : 'spots'} to fill for ${dayWord(a.startAt)}`
}

/** The shift as a narrow flyer. Its own, not `Poster`: a finished or cancelled one must not offer spots. */
function Flyer({ a }: { a: Activity }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const closed = closedLabel(a)
  return (
    <article data-poster={a.type} className="c-poster min-w-0">
      <div className="c-paper p-6 max-lg:p-5">
        <div className="flex items-start justify-between gap-2">
          <DateMark stamp={a.startAt} size="clamp(4.5rem, 8vw, 6rem)" className="pt-1" />
          <Icon className="size-14 shrink-0 max-lg:size-10" strokeWidth={1.25} aria-hidden />
        </div>
        <h2 className="c-title mt-8 [overflow-wrap:anywhere]">{a.title}</h2>
        <p className="mt-2 text-sm tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
        <p className="text-sm [overflow-wrap:anywhere]">{a.location}</p>
        <p className="text-sm">{a.type}</p>
        <p className="mt-6 text-sm font-semibold tabular-nums">
          {closed === 'Cancelled' ? 'Cancelled' : spotsLabel(a, closed !== null)}
        </p>
      </div>
      {!closed && <TearTabs confirmed={a.confirmed} capacity={a.capacity} height={40} />}
    </article>
  )
}

function seat(a: Activity, p: RosterEntry): string {
  const closed = closedLabel(a)
  if (closed === 'Cancelled') return 'Cancelled'
  if (closed === 'Finished') return p.status === 'confirmed' ? 'Finished' : 'Waitlisted'
  return p.status === 'confirmed' ? 'Confirmed' : `Waitlisted${p.position ? ` #${p.position}` : ''}`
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
    void activity.reload()
    void roster.reload()
  }
  const created = (useLocation().state as { created?: boolean } | null)?.created
  const past = activity.data ? activity.data.endAt < nowStamp() : false

  return (
    <Page>
      <Masthead
        title={activity.data?.title ?? 'Activity'}
        actions={
          <Button variant="outline" asChild>
            <Link to="/admin/activities">
              <ArrowLeft aria-hidden /> All activities
            </Link>
          </Button>
        }
      >
        {activity.data ? headline(activity.data) : 'Activity'}
      </Masthead>
      {created && (
        <p role="status" className="mb-5 flex flex-wrap items-center gap-x-2 rounded-2xl bg-success-bg px-5 py-3 text-sm text-success-fg">
          <Check className="size-4 shrink-0" aria-hidden />
          Activity created. Volunteers can sign up now.
          <Link to="/admin/activities/new" className="font-semibold underline underline-offset-4">
            Create another
          </Link>
        </p>
      )}
      <Loader query={both} skeleton="form">
        {({ a, s }) => (
          <>
            <div className="grid grid-cols-[15rem_minmax(0,1fr)] items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
              <Flyer a={a} />
              <Sheet>
                <h2 className="c-h2 border-b px-5 py-4">Roster</h2>
                <Loader query={roster} skeleton="table">
                  {(r) =>
                    r.length === 0 ? (
                      <p className="px-5 py-6 text-base text-text-2">Nobody has signed up yet.</p>
                    ) : (
                      <ol className="divide-y">
                        {r.map((p) => (
                          <li key={p.userId} className="flex items-center justify-between gap-4 px-5 py-4">
                            <div className="min-w-0">
                              <Link
                                to={`/admin/volunteers/${p.userId}`}
                                className="font-semibold [overflow-wrap:anywhere] hover:underline"
                              >
                                {p.fullName}
                              </Link>
                              <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{p.email}</p>
                              {p.plan && <p className="text-sm text-text-2">Plan: {p.plan}</p>}
                            </div>
                            <span className="shrink-0 text-sm font-semibold">{seat(a, p)}</span>
                          </li>
                        ))}
                      </ol>
                    )
                  }
                </Loader>
              </Sheet>
            </div>
            {a.status === 'open' && a.startAt > nowStamp() && a.confirmed < a.capacity && (
              <SuggestedVolunteers activityId={a.id} />
            )}
            {past || a.status === 'cancelled' ? (
              <Section title="Details">
                {past && <p className="mb-4 text-base text-text-2">This activity already happened, so it can’t be edited.</p>}
                <Sheet className="max-w-[640px] p-6">
                  <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-y-2 text-base [overflow-wrap:anywhere]">
                    <dt className="text-text-2">Type</dt>
                    <dd>{a.type}</dd>
                    <dt className="text-text-2">Location</dt>
                    <dd>{a.location}</dd>
                    <dt className="text-text-2">Description</dt>
                    <dd>{a.description}</dd>
                  </dl>
                </Sheet>
              </Section>
            ) : (
              <Section title="Edit details">
                <ActivityForm key={a.id + a.startAt + a.capacity} activity={a} skills={s} onSaved={reloadAll} />
              </Section>
            )}
            {!past && <DangerZone activity={a} onChanged={reloadAll} />}
          </>
        )}
      </Loader>
    </Page>
  )
}
