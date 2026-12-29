/* eslint-disable @typescript-eslint/explicit-function-return-type, react-hooks/set-state-in-effect -- throwaway prototype */
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { FormField, numberValue } from '@/components/form'
import { Loader } from '@/components/page'
import { UnsavedChanges } from '@/components/unsaved'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useLiveCheck, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { LEAVE } from '@/lib/unsaved'
import { activitySchema } from '@shared/schemas'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type Skill } from '@shared/types'
import { Big, Choice, Quiet, Say, Stage, Tally, useRoom } from './shared'

const toDraft = (a?: Activity) => ({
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

const questions = [
  'What will volunteers do?',
  'When is the shift?',
  'Where should volunteers go?',
  'How many spots are open?'
]
const stepFields = [
  ['title', 'type', 'description'],
  ['startAt', 'endAt'],
  ['location'],
  ['capacity', 'skillIds']
]
const inputClass = 'text-base md:text-base'

export function ActivityForm({ activity, skills, onSaved }: {
  activity?: Activity
  skills: Skill[]
  onSaved?: () => void
}): React.JSX.Element {
  const navigate = useNavigate()
  const [d, setDraft] = useState(() => toDraft(activity))
  const [saved, setSaved] = useState(d)
  const [step, setStep] = useState(0)
  const [attempted, setAttempted] = useState<number[]>([])
  const [more, setMore] = useState(() => d.skillIds.length > 0)
  const create = useMutation('activities.create')
  const update = useMutation('activities.update', {
    success: 'Changes saved. Anyone signed up sees a new time or place in Notifications.'
  })
  const mutation = activity ? update : create
  useRoom(activity ? undefined : d.type as ActivityType)
  const data = {
    title: d.title,
    type: d.type as ActivityType,
    description: d.description,
    location: d.location,
    startAt: d.date && d.start ? `${d.date}T${d.start}` : '',
    endAt: d.date && d.end ? `${d.date}T${d.end}` : '',
    capacity: numberValue(d.capacity),
    skillIds: d.skillIds
  }
  const endError = data.startAt && data.endAt && data.endAt <= data.startAt
    ? 'End time must be after the start time'
    : undefined
  const check = useLiveCheck(activitySchema, data, mutation.fieldErrors, { endAt: endError })
  const parsed = activitySchema.safeParse(data)
  const localError = (field: string): string | undefined =>
    (field === 'endAt' ? endError : undefined) ??
    (parsed.success ? undefined : parsed.error.issues.find((issue) => issue.path[0] === field)?.message)
  const error = (field: string): string | undefined =>
    check.error(field) ?? (attempted.includes(step) ? localError(field) : undefined)

  useEffect(() => {
    if (activity) return
    const failedStep = stepFields.findIndex((fields) => fields.some((f) => create.fieldErrors[f]))
    if (failedStep !== -1) setStep(failedStep)
  }, [activity, create.fieldErrors])

  const set = <K extends keyof typeof d>(key: K, value: typeof d[K], field: string = key): void => {
    setDraft({ ...d, [key]: value })
    mutation.clearField(field)
    if (key === 'date' || key === 'start') mutation.clearField('endAt')
  }

  const submit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    if (!activity) {
      if (stepFields[step]!.some(localError)) {
        setAttempted((steps) => steps.includes(step) ? steps : [...steps, step])
        const form = e.currentTarget // React clears it once the handler returns
        requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
        return
      }
      if (step < questions.length - 1) {
        setStep(step + 1)
        return
      }
    } else {
      check.touchAll()
    }
    const a = activity ? await update.run({ id: activity.id, data }) : await create.run(data)
    if (!a) return
    if (!activity) {
      navigate(`/admin/activities/${a.id}`, { replace: true, state: { ...LEAVE, created: true } })
      return
    }
    const draft = toDraft(a)
    setDraft(draft)
    setSaved(draft)
    onSaved?.()
  }

  const what = (
    <>
      <FormField label="Shift name" error={error('title')}>
        {(p) => <Input {...p} className={inputClass} value={d.title} onChange={(e) => set('title', e.target.value)} onBlur={check.touch('title')} placeholder="e.g. Saturday Food Pantry Sort" />}
      </FormField>
      <FormField label="Kind of work" error={error('type')}>
        {(p) => (
          <Select value={d.type} onValueChange={(v) => set('type', v as ActivityType)} onOpenChange={(open) => !open && check.touch('type')()}>
            <SelectTrigger {...p} className={`w-full ${inputClass}`}><SelectValue placeholder="Pick a type" /></SelectTrigger>
            <SelectContent>
              {ACTIVITY_TYPES.map((t) => <SelectItem className="text-base" key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </FormField>
      <FormField label="Description" error={error('description')}>
        {(p) => <Textarea {...p} className={inputClass} rows={3} value={d.description} onChange={(e) => set('description', e.target.value)} onBlur={check.touch('description')} placeholder="What volunteers will do and what to bring" />}
      </FormField>
    </>
  )
  const when = (
    <>
      <FormField label="Date" error={!d.date && error('startAt') ? 'Pick a date' : undefined}>
        {(p) => <Input {...p} className={inputClass} type="date" value={d.date} onChange={(e) => set('date', e.target.value, 'startAt')} onBlur={check.touch('startAt')} />}
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Start time" error={d.date ? error('startAt') : undefined}>
          {(p) => <Input {...p} className={inputClass} type="time" value={d.start} onChange={(e) => set('start', e.target.value, 'startAt')} onBlur={check.touch('startAt')} />}
        </FormField>
        <FormField label="End time" error={d.date ? error('endAt') : undefined}>
          {(p) => <Input {...p} className={inputClass} type="time" value={d.end} onChange={(e) => set('end', e.target.value, 'endAt')} onBlur={check.touch('endAt')} />}
        </FormField>
      </div>
    </>
  )
  const where = (
    <FormField label="Location" error={error('location')}>
      {(p) => <Input {...p} className={inputClass} value={d.location} onChange={(e) => set('location', e.target.value)} onBlur={check.touch('location')} placeholder="e.g. Riverside Food Pantry, 220 Mill St" />}
    </FormField>
  )
  const howMany = (
    <>
      <FormField label="Volunteer spots" error={error('capacity')} hint="When the shift is full, new sign-ups join the waitlist.">
        {(p) => <Input {...p} className={`max-w-40 tabular-nums ${inputClass}`} type="number" min={1} max={500} value={d.capacity} onChange={(e) => set('capacity', e.target.value)} onBlur={check.touch('capacity')} />}
      </FormField>
      <div>
        <Quiet type="button" className="-ml-4" aria-expanded={more} aria-controls="shift-skill-options" onClick={() => setMore(!more)}>
          {more ? 'Hide skills' : 'Add skills'}{!more && d.skillIds.length > 0 ? ` (${d.skillIds.length} picked)` : ''}
        </Quiet>
        <fieldset id="shift-skill-options" hidden={!more}>
          <legend className="mb-3 text-base">Skills that help (optional)</legend>
          {error('skillIds') && <p className="mb-2 text-sm text-destructive" role="alert">{error('skillIds')}</p>}
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => (
              <Choice key={s.id} className="h-10 px-4 text-base" on={d.skillIds.includes(s.id)} onPick={() => set(
                'skillIds',
                d.skillIds.includes(s.id) ? d.skillIds.filter((id) => id !== s.id) : [...d.skillIds, s.id].sort((a, b) => a - b)
              )}>{s.name}</Choice>
            ))}
          </div>
        </fieldset>
      </div>
    </>
  )

  const unsaved = <UnsavedChanges when={JSON.stringify(d) !== JSON.stringify(saved)} />
  if (activity) {
    return (
      <form onSubmit={submit} noValidate className="mt-5 max-w-2xl space-y-8">
        {unsaved}
        <div className="space-y-4">{what}</div>
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Time and place</h3>
          {when}
          {where}
        </div>
        <div className="space-y-4">
          <h3 className="text-lg font-medium">Volunteers</h3>
          {howMany}
        </div>
        <Big type="submit" pending={update.pending}>Save changes</Big>
      </form>
    )
  }

  const spots = Number(d.capacity)
  return (
    <Stage top={
      <>
        <Quiet asChild className="-ml-4"><Link to="/admin/activities"><ArrowLeft aria-hidden /> All shifts</Link></Quiet>
        <p className="flex items-center gap-3 text-base"><Tally filled={step} total={questions.length} next small label="" className="h-5" />{step + 1} of {questions.length}</p>
      </>
    }>
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        {unsaved}
        <Say key={step}
          title={questions[step]}
          lead={step === 3 ? 'Volunteers can sign up as soon as you create the shift.' : step !== 0 ? d.title.trim() : undefined}
          art={step === 3 && !more && spots >= 1 && spots <= 500 ? <Tally filled={0} total={spots} max={20} label="" /> : undefined}
          actions={
            <>
              <Big type="submit" pending={create.pending}>{step === 3 ? 'Create shift' : 'Next'}</Big>
              {step > 0 && <Quiet type="button" disabled={create.pending} onClick={() => setStep(step - 1)}>Back</Quiet>}
            </>
          }
        >
          <div className="max-w-xl space-y-4">{[what, when, where, howMany][step]}</div>
        </Say>
      </form>
    </Stage>
  )
}

export function NewActivity(): React.JSX.Element {
  usePageTitle('Add a shift')
  const skills = useQuery('skills.list')
  if (skills.data) return <ActivityForm skills={skills.data} />
  return <Stage><Loader query={skills} skeleton="form">{() => null}</Loader></Stage>
}
