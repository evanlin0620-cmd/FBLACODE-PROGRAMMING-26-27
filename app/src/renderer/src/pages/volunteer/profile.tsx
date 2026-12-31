/** A volunteer's profile: their card first, then what they share (interests, skills, free times, contact). */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { FormField, numberValue } from '@/components/form'
import { Loader } from '@/components/page'
import { CountUp } from '@/components/count-up'
import { TYPE_STYLE } from '@/lib/activity-style'
import { Meter } from '@/components/meter'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { UnsavedChanges } from '@/components/unsaved'
import { fmtCount, fmtHours, fmtTime, hoursText, initials } from '@/lib/format'
import { useKeepFocus, useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { ACTIVITY_TYPES, WEEKDAYS, type ActivityType, type AvailabilityBlock, type Profile, type Skill, type VolunteerDashboard } from '@shared/types'
import { Masthead, Page, Panel, TextLink, nameSize } from '@/components/kit'

/** An earned title from real approved hours, never an invented one. */
function milestone(approved: number, goal: number): string {
  if (approved >= goal) return 'Hour goal reached'
  if (approved >= 25) return '25-hour volunteer'
  if (approved >= 10) return '10-hour volunteer'
  if (approved > 0) return 'First hours logged'
  return 'New volunteer'
}

/** One sprig of the laurel either side of the milestone. */
function Sprig({ flip }: { flip?: boolean }): React.JSX.Element {
  return (
    <svg viewBox="0 0 12 20" className={cn('h-9 w-5.5 shrink-0 text-[var(--mark)]', flip && '-scale-x-100')} aria-hidden>
      <path d="M9 19 Q2.5 13 4.5 2" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      {/* Bigger leaves on the outside of the curve, smaller ones inside, a bud at the tip. */}
      {[
        [5.5, 16.5, -55, 2.3, 1.1],
        [3.5, 12.8, -45, 2.3, 1.1],
        [2.5, 9, -30, 2.2, 1.05],
        [2.4, 5.2, -18, 2, 1],
        [7.6, 14.6, 45, 1.9, 0.95],
        [6.1, 10.8, 35, 1.8, 0.9],
        [5.6, 7.1, 25, 1.6, 0.85],
        [4.5, 1.9, -5, 0.9, 1.6]
      ].map(([x, y, r, rx, ry]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${r} ${x} ${y})`} fill="currentColor" />
      ))}
    </svg>
  )
}

/** Who you are at a glance: the card a coordinator would picture when they read your name on a list. */
function VolunteerCard({ profile, dash }: { profile: Profile; dash: VolunteerDashboard }): React.JSX.Element {
  const earned = dash.approvedHours > 0
  return (
    <section aria-label="Your volunteer summary" className="mb-5">
      <Panel className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] max-md:grid-cols-1 items-center gap-8 p-7 max-lg:gap-6 max-lg:p-6">
        <div className="flex min-w-0 items-center gap-7 max-lg:gap-5">
          <span className="grid size-26 shrink-0 place-items-center rounded-full bg-background font-serif text-4xl text-text-2 ring-1 ring-input ring-offset-4 ring-offset-card max-lg:size-20 max-lg:text-3xl" aria-hidden>
            {initials(profile.fullName)}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {earned && <Sprig />}
              {milestone(dash.approvedHours, dash.hourGoal)}
              {earned && <Sprig flip />}
            </p>
            <h2 className={cn(nameSize(profile.fullName), 'mt-1')}>{profile.fullName}</h2>
            <p className="mt-1.5 text-sm text-text-2 [overflow-wrap:anywhere]">{profile.email}</p>
          </div>
        </div>
        <div>
          <p className="mb-3 flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl leading-none font-extrabold tabular-nums"><CountUp value={dash.approvedHours} format={fmtHours} /></span>
            <span className="text-sm font-semibold">of {hoursText(dash.hourGoal)} approved</span>
          </p>
          <Meter value={Math.min(dash.approvedHours, dash.hourGoal)} max={dash.hourGoal} label="Approved hours toward your goal" />
          <p className="mt-3 text-sm text-text-2 tabular-nums">{hoursText(dash.pendingHours)} waiting for approval, {fmtCount(dash.upcoming.length)} upcoming</p>
        </div>
      </Panel>
    </section>
  )
}

/** A chosen chip's tick: the plus and the tick share one spot, so choosing swaps the ink and moves nothing. */
function Mark({ on, className }: { on: boolean; className: string }): React.JSX.Element {
  const swap = 'absolute inset-0 size-full transition-[opacity,scale] duration-feedback ease-snappy'
  return (
    <span className={cn('relative shrink-0', className)} aria-hidden>
      <Plus className={cn(swap, on && 'scale-75 opacity-0')} />
      <Check className={cn(swap, !on && 'scale-75 opacity-0')} />
    </span>
  )
}

const press = 'transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]'

const week = [1, 2, 3, 4, 5, 6, 0]

function FreeTimes({ blocks }: { blocks: AvailabilityBlock[] }): React.JSX.Element {
  return (
    <ul aria-label="Weekly free times" className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2 max-md:grid-cols-4">
      {week.map((day) => {
        const times = blocks.filter((b) => b.weekday === day && b.start && b.end > b.start)
          .sort((a, b) => a.start.localeCompare(b.start))
        return (
          <li key={day} className="min-w-0">
            <p className="mb-2 font-bold"><span className="lg:hidden" aria-hidden>{WEEKDAYS[day]?.slice(0, 3)}</span><span className="max-lg:sr-only">{WEEKDAYS[day]}</span></p>
            {times.length === 0 ? <span className="text-sm text-muted-foreground"><span aria-hidden>–</span><span className="sr-only">No times set</span></span> : (
              <ul className="space-y-1.5">
                {times.map((b, i) => (
                  <li key={i} className="rounded-lg bg-background px-2 py-1.5 text-sm leading-tight font-medium tabular-nums">
                    {fmtTime(`2000-01-01T${b.start}`)}<span className="block text-text-2">to {fmtTime(`2000-01-01T${b.end}`)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function ProfileForm({ profile, skills, onSaved }: {
  profile: Profile
  skills: Skill[]
  onSaved: (profile: Profile) => void
}): React.JSX.Element {
  const save = useMutation('profile.update', { success: 'Profile saved.' })
  const [fullName, setFullName] = useState(profile.fullName)
  const [phone, setPhone] = useState(profile.phone)
  const [bio, setBio] = useState(profile.bio)
  const [hourGoal, setHourGoal] = useState(String(profile.hourGoal))
  const [interests, setInterests] = useState<ActivityType[]>(profile.interests)
  const [skillIds, setSkillIds] = useState(profile.skills.map((s) => s.id))
  const [availability, setAvailability] = useState(profile.availability)
  const e = save.fieldErrors
  const now = JSON.stringify([fullName, phone, bio, hourGoal, [...interests].sort(), [...skillIds].sort(), availability])
  const [saved, setSaved] = useState(now)

  const setBlock = (i: number, patch: Partial<AvailabilityBlock>): void => {
    setAvailability(availability.map((b, j) => j === i ? { ...b, ...patch } : b))
    save.clearField('availability')
  }
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    const p = await save.run({ fullName, phone, bio, hourGoal: numberValue(hourGoal), interests, skillIds, availability })
    if (!p) return
    setSaved(now)
    onSaved(p)
  }

  return (
    // -mb-28 hands the page's bottom space to the save bar, so it rests on the window's edge.
    <form onSubmit={submit} noValidate className="-mb-28 [&_:is(input,textarea,button)]:scroll-mb-24">
      <UnsavedChanges when={now !== saved} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="type-section mb-1">What you like doing</h2>
          <p className="mb-3 text-sm text-text-2">Shifts of these types rank higher in your suggestions.</p>
          <div role="group" aria-label="Interests" className="grid grid-cols-2 gap-2">
            {ACTIVITY_TYPES.map((t) => {
              const on = interests.includes(t)
              const { Icon } = TYPE_STYLE[t]
              return (
                <button key={t} type="button" data-activity={t} aria-pressed={on}
                  onClick={() => setInterests(on ? interests.filter((v) => v !== t) : [...interests, t])}
                  className={cn(press, 'flex min-h-11 min-w-0 items-center gap-2 rounded-full px-3.5 text-left text-sm font-semibold hover:underline', on ? 'paper' : 'bg-background text-text-2')}>
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{t}</span>
                  <Mark on={on} className="size-4" />
                </button>
              )
            })}
          </div>
        </Panel>
        <Panel className="p-6">
          <h2 className="type-section mb-1">Your skills</h2>
          <p className="mb-3 text-sm text-text-2">Coordinators search by these, and shifts that need them rank higher in your suggestions.</p>
          <div role="group" aria-label="Skills" className="flex flex-wrap gap-2">
            {skills.map((s) => {
              const on = skillIds.includes(s.id)
              return (
                <button key={s.id} type="button" aria-pressed={on}
                  onClick={() => setSkillIds(on ? skillIds.filter((id) => id !== s.id) : [...skillIds, s.id])}
                  className={cn(press, 'flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-left text-sm [overflow-wrap:anywhere]',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'border-input hover:bg-accent')}>
                  <Mark on={on} className="size-3.5" /> {s.name}
                </button>
              )
            })}
          </div>
          {e.skillIds && <p className="mt-2 text-sm text-destructive">{e.skillIds}</p>}
        </Panel>
        <Panel className="p-6 lg:col-span-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
            <h2 className="type-section">When you’re free</h2>
            <Button type="button" variant="outline" size="sm" onClick={() =>
              setAvailability([...availability, { weekday: 6, start: '09:00', end: '12:00' }])}>
              <Plus aria-hidden /> Add time
            </Button>
          </div>
          <p className="mb-4 text-sm text-text-2">The weekly times you can usually volunteer. Shifts inside them rank higher in your suggestions.</p>
          <FreeTimes blocks={availability} />
          {availability.length === 0 ? (
            <p className="mt-4 text-sm text-text-2">No times added yet. Add one so shifts can match your week.</p>
          ) : (
            <ul className="mt-4 divide-y border-t">
              {availability.map((b, i) => {
                const error = e[`availability.${i}.end`] ?? e[`availability.${i}.start`]
                const errorId = error ? `free-time-error-${i}` : undefined
                return (
                  <li key={i} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Select value={String(b.weekday)} onValueChange={(v) => setBlock(i, { weekday: Number(v) })}>
                        <SelectTrigger className="w-[140px]" aria-label={`Day for time ${i + 1}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{WEEKDAYS.map((d, n) => <SelectItem key={d} value={String(n)}>{d}</SelectItem>)}</SelectContent>
                      </Select>
                      <Input type="time" className="w-[136px] tabular-nums" aria-label={`Start time ${i + 1}`}
                        aria-describedby={errorId} value={b.start} onChange={(ev) => setBlock(i, { start: ev.target.value })} />
                      <span className="text-sm text-text-2">to</span>
                      <Input type="time" className="w-[136px] tabular-nums" aria-label={`End time ${i + 1}`}
                        aria-describedby={errorId} value={b.end} onChange={(ev) => setBlock(i, { end: ev.target.value })} />
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove time ${i + 1}`} onClick={() =>
                        setAvailability(availability.filter((_, j) => j !== i))}>
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                    {error && <p id={errorId} className="mt-1 text-sm text-destructive">{error}</p>}
                  </li>
                )
              })}
            </ul>
          )}
          {e.availability && <p className="mt-2 text-sm text-destructive">{e.availability}</p>}
        </Panel>
        <Panel className="p-6 lg:col-span-2">
          <h2 className="type-section mb-4">About you</h2>
          <FieldGroup className="grid max-w-3xl grid-cols-[repeat(2,minmax(0,1fr))] gap-4">
            <FormField label="Full name" error={e.fullName}>
              {(p) => <Input {...p} value={fullName} onChange={(ev) => setFullName(ev.target.value)} autoComplete="name" />}
            </FormField>
            <FormField label="Email" hint={<>Change it in <TextLink to="/account">My account</TextLink>.</>}>
              {(p) => <Input {...p} value={profile.email} readOnly disabled />}
            </FormField>
            <FormField label="Phone (optional)" error={e.phone}>
              {(p) => <Input {...p} type="tel" value={phone} onChange={(ev) => setPhone(ev.target.value)} placeholder="(555) 123-4567" autoComplete="tel" />}
            </FormField>
            <FormField label="Hour goal" error={e.hourGoal} hint="Shown on your home page.">
              {(p) => <Input {...p} type="number" min={1} max={1000} className="max-w-28 tabular-nums" value={hourGoal} onChange={(ev) => setHourGoal(ev.target.value)} />}
            </FormField>
            <div className="col-span-2">
              <FormField label="Short bio (optional)" error={e.bio}>
                {(p) => <Textarea {...p} rows={3} maxLength={500} value={bio} onChange={(ev) => setBio(ev.target.value)} />}
              </FormField>
            </div>
          </FieldGroup>
        </Panel>
      </div>

      <div className="sticky bottom-0 z-10 mt-5 flex items-center justify-between gap-4 border-t bg-background py-4">
        <p className="text-sm text-text-2">Changes apply to your recommendations as soon as you save.</p>
        <Button type="submit" pending={save.pending}>Save profile</Button>
      </div>
    </form>
  )
}

export function ProfilePage(): React.JSX.Element {
  const profile = useQuery('profile.get')
  const skills = useQuery('skills.list')
  const dash = useQuery('dashboard.volunteer')
  const { user, setUser } = useSession()
  const [version, setVersion] = useState(0)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- remount the form with the refreshed profile
  useEffect(() => setVersion((v) => v + 1), [profile.data])
  // The remount takes the pressed Save button with it.
  const box = useRef<HTMLDivElement>(null)
  useKeepFocus(box, profile.loading, () => box.current?.querySelector<HTMLElement>('button[type=submit]'))
  const all = {
    data: profile.data && skills.data && dash.data ? { profile: profile.data, skills: skills.data, dash: dash.data } : undefined,
    error: profile.error ?? skills.error ?? dash.error,
    loading: profile.loading || skills.loading || dash.loading,
    reload: () => {
      void profile.reload()
      void skills.reload()
      void dash.reload()
    }
  }
  return (
    <Page>
      <Masthead title="My profile" sub="What you share here decides which shifts are suggested to you." />
      <Loader query={all} skeleton="form">
        {(d) => (
          <div ref={box}>
            {/* Outside the form's key, so a new goal slides the meter instead of redrawing it. */}
            <VolunteerCard profile={d.profile} dash={d.dash} />
            <ProfileForm key={version} profile={d.profile} skills={d.skills} onSaved={(p) => {
              if (user) setUser({ ...user, fullName: p.fullName })
              void profile.reload()
              void dash.reload()
            }} />
          </div>
        )}
      </Loader>
    </Page>
  )
}
