import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, CalendarDays, Check, MapPin, Plus, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { FormField, numberValue } from '@/components/form'
import { SignupPill } from '@/components/status'
import { UnsavedChanges } from '@/components/unsaved'
import { fmtCount, fmtDay, fmtRange, nowStamp } from '@/lib/format'
import { useLiveCheck, useMutation, useQuery } from '@/lib/hooks'
import { LEAVE } from '@/lib/unsaved'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type Skill } from '@shared/types'
import { activitySchema } from '@shared/schemas'
import { Columns, Desk, Empty, Item, Mark, Person, Row, Section } from './ui'
import { Fill, Suggestions } from './shifts'

function toDraft(a?: Activity): {
  title: string; type: ActivityType | ''; description: string; location: string
  date: string; start: string; end: string; capacity: string; skillIds: number[]
} {
  return {
    title: a?.title ?? '', type: a?.type ?? '', description: a?.description ?? '', location: a?.location ?? '',
    date: a?.startAt.slice(0, 10) ?? '', start: a?.startAt.slice(11) ?? '09:00', end: a?.endAt.slice(11) ?? '12:00',
    capacity: a ? String(a.capacity) : '10',
    skillIds: a?.skills.map(s => s.id).sort((x, y) => x - y) ?? []
  }
}

type Draft = ReturnType<typeof toDraft>

function ActivityEditor({ activity, skills, onChange, onSaved }: {
  activity?: Activity; skills: Skill[]; onChange?: (draft: Draft) => void; onSaved?: () => void
}) {
  const navigate = useNavigate()
  const [d, setDraft] = useState(() => toDraft(activity))
  const [saved, setSaved] = useState(d)
  const create = useMutation('activities.create')
  const update = useMutation('activities.update', {
    success: 'Changes saved. Anyone signed up sees a new time or place in Notifications.'
  })
  const m = activity ? update : create
  const data = {
    title: d.title, type: d.type as ActivityType, description: d.description, location: d.location,
    startAt: d.date ? d.date + 'T' + d.start : '', endAt: d.date ? d.date + 'T' + d.end : '',
    capacity: numberValue(d.capacity), skillIds: d.skillIds
  }
  const check = useLiveCheck(activitySchema, data, m.fieldErrors, {
    endAt: data.startAt && data.endAt && data.endAt <= data.startAt ? 'End time must be after the start time' : undefined
  })

  function set<K extends keyof Draft>(key: K, value: Draft[K], field: string = key) {
    const next = { ...d, [key]: value }
    setDraft(next)
    onChange?.(next)
    m.clearField(field)
    if (key === 'date' || key === 'start') m.clearField('endAt')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    check.touchAll()
    const a = activity ? await update.run({ id: activity.id, data }) : await create.run(data)
    if (!a) return
    if (!activity) {
      navigate('/admin/activities/' + a.id, { replace: true, state: { ...LEAVE, created: true } })
      return
    }
    const next = toDraft(a)
    setDraft(next)
    setSaved(next)
    onSaved?.()
  }

  return <form className="wb-form max-w-[680px] pb-10" onSubmit={submit} noValidate>
    <UnsavedChanges when={JSON.stringify(d) !== JSON.stringify(saved)} />
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,.52fr)] gap-3">
      <FormField label="Activity name" error={check.error('title')}>{p =>
        <input {...p} className="wb-field" value={d.title} onChange={e => set('title', e.target.value)}
          onBlur={check.touch('title')} placeholder="e.g. Saturday Food Pantry Sort" />
      }</FormField>
      <FormField label="Type" error={check.error('type')}>{p =>
        <select {...p} className="wb-field" value={d.type} onChange={e => set('type', e.target.value as Draft['type'])} onBlur={check.touch('type')}>
          <option value="">Pick a type</option>
          {ACTIVITY_TYPES.map(type => <option key={type}>{type}</option>)}
        </select>
      }</FormField>
    </div>
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,.36fr)] gap-3">
      <FormField label="Location" error={check.error('location')}>{p =>
        <input {...p} className="wb-field" value={d.location} onChange={e => set('location', e.target.value)}
          onBlur={check.touch('location')} placeholder="e.g. Riverside Food Pantry, 220 Mill St" />
      }</FormField>
      <FormField label="Volunteer slots" error={check.error('capacity')}>{p =>
        <input {...p} className="wb-field tabular-nums" type="number" min={1} max={500} value={d.capacity}
          onChange={e => set('capacity', e.target.value)} onBlur={check.touch('capacity')} />
      }</FormField>
    </div>
    <div className="grid grid-cols-3 gap-3">
      <FormField label="Date" error={!d.date && check.error('startAt') ? 'Pick a date' : undefined}>{p =>
        <input {...p} className="wb-field min-w-0" type="date" value={d.date}
          onChange={e => set('date', e.target.value, 'startAt')} onBlur={check.touch('startAt')} />
      }</FormField>
      <FormField label="Start time" error={d.date ? check.error('startAt') : undefined}>{p =>
        <input {...p} className="wb-field min-w-0" type="time" value={d.start}
          onChange={e => set('start', e.target.value, 'startAt')} onBlur={check.touch('startAt')} />
      }</FormField>
      <FormField label="End time" error={d.date ? check.error('endAt') : undefined}>{p =>
        <input {...p} className="wb-field min-w-0" type="time" value={d.end}
          onChange={e => set('end', e.target.value, 'endAt')} onBlur={check.touch('endAt')} />
      }</FormField>
    </div>
    <FormField label="Description" error={check.error('description')}>{p =>
      <textarea {...p} className="wb-field" rows={3} value={d.description} onChange={e => set('description', e.target.value)}
        onBlur={check.touch('description')} placeholder="What volunteers will do and what to bring" />
    }</FormField>
    <details className="border-y py-2">
      <summary className="cursor-pointer font-medium">Skills that help <span className="wb-caption">{d.skillIds.length ? d.skillIds.length + ' selected' : 'Optional'}</span></summary>
      <fieldset className="flex flex-wrap gap-2 py-2" aria-label="Skills that help">
        {skills.map(s => <label className="wb-tag !flex cursor-pointer items-center" key={s.id}>
          <input type="checkbox" className="accent-primary" checked={d.skillIds.includes(s.id)} onChange={e => set('skillIds',
            e.target.checked ? [...d.skillIds, s.id].sort((a, b) => a - b) : d.skillIds.filter(id => id !== s.id)
          )} />{s.name}
        </label>)}
      </fieldset>
      {check.error('skillIds') && <p role="alert">{check.error('skillIds')}</p>}
    </details>
    <div className="wb-actions">
      <Button type="submit" className="wb-btn wb-primary" pending={m.pending}>
        {activity ? <Check size={15} /> : <Plus size={15} />}{activity ? 'Save changes' : 'Create activity'}
      </Button>
      {!activity && <Link className="wb-btn" to="/admin/activities">Cancel</Link>}
    </div>
  </form>
}

const back = <Link className="wb-btn" to="/admin/activities"><ArrowLeft size={15} />All activities</Link>

export function NewActivity() {
  const skills = useQuery('skills.list')
  const [draft, setDraft] = useState(() => toDraft())
  const capacity = Number(draft.capacity)
  return <Desk title="New activity" actions={back} detail={<>
    <h2>{draft.title.trim() || 'Untitled activity'}</h2>
    <div className="wb-kicker">{draft.type && <Mark type={draft.type} />}Volunteer preview</div>
    <div className="wb-facts">
      {draft.type && <p>{draft.type}</p>}
      <p><CalendarDays />{draft.date && draft.start && draft.end
        ? fmtDay(draft.date) + ', ' + fmtRange(draft.date + 'T' + draft.start, draft.date + 'T' + draft.end)
        : 'Date and time'}</p>
      <p><MapPin />{draft.location.trim() || 'Location'}</p>
      {capacity > 0 && <p><Users />{fmtCount(capacity)} volunteer {capacity === 1 ? 'slot' : 'slots'}</p>}
    </div>
    {draft.description.trim() && <p className="wb-copy">{draft.description}</p>}
    {!!draft.skillIds.length && <Section title="Skills">{skills.data?.filter(s => draft.skillIds.includes(s.id)).map(s => s.name).join(', ')}</Section>}
    <Section title="Sign-ups"><p className="wb-copy">Volunteers can sign up as soon as you create the activity. Once it fills, new sign-ups join the waitlist.</p></Section>
  </>}>
    <div className="wb-scroll px-[var(--wb-pad)]">
      {skills.data ? <ActivityEditor skills={skills.data} onChange={setDraft} /> : <Empty>{skills.error?.message ?? 'Loading…'}</Empty>}
    </div>
  </Desk>
}

function CancelOrDelete({ activity, onChanged }: { activity: Activity; onChanged: () => void }) {
  const cancel = useMutation('activities.cancel', { success: 'Activity cancelled. Everyone signed up was notified.' })
  const del = useMutation('activities.delete', { success: 'Activity deleted.' })
  const navigate = useNavigate()
  const [intent, setIntent] = useState<'cancel' | 'delete' | null>(null)
  const deleting = intent === 'delete'
  const pending = cancel.pending || del.pending
  const signedUp = activity.confirmed + activity.waitlisted
  return <Section title="Cancel or delete">
    <p className="wb-caption mb-3">Cancelling keeps the history. Deleting is permanent and requires an activity with no logged hours.</p>
    <div className="wb-actions">
      <button className="wb-btn disabled:opacity-55" disabled={activity.status === 'cancelled'} onClick={() => setIntent('cancel')}>
        {activity.status === 'cancelled' ? 'Already cancelled' : 'Cancel activity'}
      </button>
      <button className="wb-btn !text-destructive" onClick={() => setIntent('delete')}>Delete</button>
    </div>
    <AlertDialog open={intent !== null} onOpenChange={open => !open && !pending && setIntent(null)}>
      <AlertDialogContent aria-busy={pending}>
        <AlertDialogHeader>
          <AlertDialogTitle>{deleting ? 'Delete' : 'Cancel'} {activity.title}?</AlertDialogTitle>
          <AlertDialogDescription>{deleting
            ? 'This removes the activity and its sign-ups for good. It can’t be undone.'
            : (signedUp ? fmtCount(signedUp) + ' signed up. They’ll see the cancellation when they sign in. Call anyone who needs to know sooner.' : 'Nobody has signed up yet.') + ' The activity stays in your records.'
          }</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <AlertDialogAction className={deleting ? 'bg-destructive text-white hover:bg-destructive/90' : undefined} pending={pending}
            onClick={async e => {
              e.preventDefault()
              if (deleting) {
                if (await del.run(activity.id) !== undefined) navigate('/admin/activities', { state: LEAVE })
              } else if (await cancel.run(activity.id) !== undefined) {
                setIntent(null)
                onChanged()
              }
            }}>{deleting ? 'Delete for good' : 'Cancel activity'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Section>
}

export function ManageActivity() {
  const { id } = useParams()
  return <ActivityRecord key={id} id={Number(id)} />
}

function ActivityRecord({ id }: { id: number }) {
  const activity = useQuery('activities.get', id)
  const roster = useQuery('activities.roster', id)
  const skills = useQuery('skills.list')
  const [view, setView] = useState<'roster' | 'details'>('roster')
  const [selected, setSelected] = useState<number>()
  const created = (useLocation().state as { created?: boolean } | null)?.created
  const a = activity.data
  const rows = roster.data ?? []
  const person = rows.find(p => p.userId === selected) ?? rows[0]
  const past = !!a && a.endAt < nowStamp()
  const editable = !!a && !past && a.status !== 'cancelled'
  const suggest = !!a && a.status === 'open' && a.startAt > nowStamp() && a.confirmed < a.capacity
  const cols = 'minmax(0,1fr) minmax(0,.8fr) 116px'
  const reload = () => { void activity.reload(); void roster.reload() }

  return <Desk title={a?.title ?? 'Activity'} actions={back} detail={a ? <>
    <h2>Shift details</h2>
    <div className="wb-kicker"><Mark type={a.type} />{a.type}</div>
    <div className="wb-facts">
      <p><CalendarDays />{fmtDay(a.startAt)}, {fmtRange(a.startAt, a.endAt)}</p>
      <p><MapPin />{a.location}</p>
      <p><Users />{a.status === 'cancelled' ? 'Cancelled' : past ? 'Past shift' : a.confirmed >= a.capacity ? 'Full' : 'Open for sign-ups'}</p>
    </div>
    <div className="wb-line flex-wrap justify-between">
      <Fill confirmed={a.confirmed} capacity={a.capacity} /><span className="wb-caption">{a.waitlisted} waitlisted</span>
    </div>
    {view === 'roster' && person && <Section title="Selected volunteer">
      <Link className="wb-line wb-link" to={'/admin/volunteers/' + person.userId}>{person.fullName}</Link>
      <p className="wb-caption">{person.email}</p>
      {person.plan && <p className="wb-copy mt-2">Plan: {person.plan}</p>}
    </Section>}
    {suggest && <Suggestions id={id} />}
  </> : <Empty>{activity.error?.message ?? 'Loading…'}</Empty>}>
    {created && <div className="wb-bar wb-good" role="status"><Check size={15} />Activity created. Volunteers can sign up now.
      <Link className="wb-link" to="/admin/activities/new">Create another</Link>
    </div>}
    {a && <>
      <div className="wb-bar" aria-label="Activity view">
        <button className="wb-btn" aria-pressed={view === 'roster'} onClick={() => setView('roster')}>Roster ({rows.length})</button>
        <button className="wb-btn" aria-pressed={view === 'details'} onClick={() => setView('details')}>{editable ? 'Edit details' : 'Details'}</button>
      </div>
      {view === 'roster' && <>
        <div className="wb-scroll">
          <Columns cols={cols}><span>Volunteer</span><span>Plan</span><span>Status</span></Columns>
          {rows.map(p => <Row cols={cols} key={p.userId} active={p.userId === person?.userId} select={() => setSelected(p.userId)}>
            <Item title={p.fullName} sub={p.email}><Person name={p.fullName} /></Item>
            <span className="truncate wb-caption" title={p.plan}>{p.plan || '—'}</span>
            <span><SignupPill status={p.status} position={p.position} activity={a} /></span>
          </Row>)}
          {!rows.length && <Empty>{roster.error?.message ?? (roster.loading ? 'Loading…' : 'Nobody has signed up yet.')}</Empty>}
        </div>
      </>}
      <div className={view === 'details' ? 'wb-scroll px-[var(--wb-pad)] pb-12' : 'hidden'}>
        {editable ? skills.data
          ? <ActivityEditor activity={a} skills={skills.data} onSaved={reload} />
          : <Empty>{skills.error?.message ?? 'Loading…'}</Empty>
          : <>
            <p className="wb-caption">{past ? 'This activity already happened.' : 'This activity was cancelled.'}</p>
            <Section title="Description"><p className="wb-copy wrap-anywhere">{a.description}</p></Section>
            {!!a.skills.length && <Section title="Skills">{a.skills.map(s => s.name).join(', ')}</Section>}
          </>}
        {!past && <CancelOrDelete activity={a} onChanged={reload} />}
      </div>
    </>}
  </Desk>
}
