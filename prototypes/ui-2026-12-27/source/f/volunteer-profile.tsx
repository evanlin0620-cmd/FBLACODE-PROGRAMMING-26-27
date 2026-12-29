/** PROTOTYPE variant F: a volunteer's details and weekly availability. */
import { useEffect, useState, type FormEvent } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { FormField, numberValue } from '@/components/form'
import { Loader } from '@/components/page'
import { TYPE_STYLE } from '@/lib/activity-style'
import { Meter } from '@/components/status'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { UnsavedChanges } from '@/components/unsaved'
import { fmtCount, fmtHours, fmtTime } from '@/lib/format'
import { useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { ACTIVITY_TYPES, WEEKDAYS, type ActivityType, type AvailabilityBlock, type Profile, type Skill, type VolunteerDashboard } from '@shared/types'
import { Masthead, Page, Section, Sheet, TextLink } from './kit'

function milestone(approved: number, goal: number): string {
  if (approved >= goal) return 'Hour goal reached'
  if (approved >= 25) return '25-hour volunteer'
  if (approved >= 10) return '10-hour volunteer'
  if (approved > 0) return 'First hours logged'
  return 'New volunteer'
}

function VolunteerSummary({ dash, email, name }: { dash: VolunteerDashboard; email: string; name: string }): React.JSX.Element {
  return (
    <Sheet className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-5 px-5 py-4 lg:px-6">
      <div>
        <p className="c-title [overflow-wrap:anywhere]">{name}</p>
        <p className="mt-1 text-sm font-semibold">{milestone(dash.approvedHours, dash.hourGoal)}</p>
        <p className="mt-1 text-sm text-text-2 [overflow-wrap:anywhere]">{email}</p>
      </div>
      <div>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-sm font-semibold">Toward your goal</p>
          <p className="text-sm text-text-2 tabular-nums"><strong className="text-lg text-foreground">{fmtHours(dash.approvedHours)}</strong> of {fmtHours(dash.hourGoal)} h approved</p>
        </div>
        <Meter value={Math.min(dash.approvedHours, dash.hourGoal)} max={dash.hourGoal} label="Approved hours toward your goal" />
        <p className="mt-2 text-sm text-text-2 tabular-nums">{fmtHours(dash.pendingHours)} h waiting for approval, {fmtCount(dash.upcoming.length)} upcoming</p>
      </div>
    </Sheet>
  )
}

const week = [1, 2, 3, 4, 5, 6, 0]

function FreeTimes({ blocks }: { blocks: AvailabilityBlock[] }): React.JSX.Element {
  return (
    <ul aria-label="Weekly free times" className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2 border-t">
      {week.map((day) => {
        const times = blocks.filter((b) => b.weekday === day && b.start && b.end > b.start)
          .sort((a, b) => a.start.localeCompare(b.start))
        return (
          <li key={day} className="min-w-0 pt-2">
            <p className="mb-2 font-bold"><span className="lg:hidden" aria-hidden>{WEEKDAYS[day]?.slice(0, 3)}</span><span className="max-lg:sr-only">{WEEKDAYS[day]}</span></p>
            {times.length === 0 ? <span className="text-sm text-muted-foreground"><span aria-hidden>–</span><span className="sr-only">No times set</span></span> : (
              <ul className="space-y-1.5">
                {times.map((b, i) => (
                  <li key={i} className="rounded-lg bg-muted px-2.5 py-1.5 text-sm leading-tight font-medium tabular-nums">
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

function ProfileForm({ profile, skills, dash, onSaved }: {
  profile: Profile
  skills: Skill[]
  dash: VolunteerDashboard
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
    <form onSubmit={submit} noValidate>
      <UnsavedChanges when={now !== saved} />
      <VolunteerSummary dash={dash} email={profile.email} name={profile.fullName} />

      <Section title="What you like doing" className="mt-7 mb-0 [&>div:first-child]:mb-2">
        <Sheet className="px-5 py-4">
          <p className="mb-3 text-sm text-text-2">Shifts of these types rank higher in your suggestions.</p>
          <div role="group" aria-label="Interests" className="flex flex-wrap gap-2">
            {ACTIVITY_TYPES.map((t) => {
              const on = interests.includes(t)
              const { Icon } = TYPE_STYLE[t]
              const Mark = on ? Check : Plus
              return (
                <button key={t} type="button" data-poster={t} aria-pressed={on}
                  onClick={() => setInterests(on ? interests.filter((v) => v !== t) : [...interests, t])}
                  className={cn('f-press flex min-h-9 items-center gap-2 rounded-full px-3 text-left text-sm font-semibold hover:underline', on ? 'c-paper' : 'bg-muted text-text-2')}>
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">{t}</span>
                  <Mark className="size-4 shrink-0" aria-hidden />
                </button>
              )
            })}
          </div>
        </Sheet>
      </Section>

      <Section title="Your skills" className="mt-7 [&>div:first-child]:mb-2">
        <Sheet className="px-5 py-4">
          <p className="mb-3 text-sm text-text-2">Coordinators can find you by skill. Skills also help you find relevant shifts.</p>
          <div role="group" aria-label="Skills" className="flex flex-wrap gap-2">
            {skills.map((s) => {
              const on = skillIds.includes(s.id)
              const Icon = on ? Check : Plus
              return (
                <button key={s.id} type="button" aria-pressed={on}
                  onClick={() => setSkillIds(on ? skillIds.filter((id) => id !== s.id) : [...skillIds, s.id])}
                  className={cn('f-press flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 text-left text-sm [overflow-wrap:anywhere]',
                    on ? 'c-ink border-transparent' : 'border-input hover:bg-accent')}>
                  <Icon className="size-3.5 shrink-0" aria-hidden /> {s.name}
                </button>
              )
            })}
          </div>
          {e.skillIds && <p className="mt-2 text-sm text-destructive">{e.skillIds}</p>}
        </Sheet>
      </Section>

      <Section title="When you’re free" className="mt-7 [&>div:first-child]:mb-2" aside={
        <Button type="button" variant="outline" size="sm" onClick={() =>
          setAvailability([...availability, { weekday: 6, start: '09:00', end: '12:00' }])}>
          <Plus aria-hidden /> Add time
        </Button>
      }>
        <Sheet className="px-5 py-4">
          <p className="mb-4 text-sm text-text-2">Add the weekly times you can usually volunteer to get suggestions that fit.</p>
          <FreeTimes blocks={availability} />
          {availability.length === 0 ? (
            <p className="mt-4 text-sm text-text-2">No times added yet. Add one so shifts can match your week.</p>
          ) : (
            <ul className="mt-4 divide-y border-t">
              {availability.map((b, i) => {
                const error = e[`availability.${i}.end`] ?? e[`availability.${i}.start`]
                const errorId = error ? `c-free-time-error-${i}` : undefined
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
        </Sheet>
      </Section>

      <Section title="About you" className="mt-7 [&>div:first-child]:mb-2">
        <Sheet className="px-5 py-4">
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
            <FormField label="Hour goal" error={e.hourGoal} hint="Shown on your dashboard and here.">
              {(p) => <Input {...p} type="number" min={1} max={1000} className="max-w-28 tabular-nums" value={hourGoal} onChange={(ev) => setHourGoal(ev.target.value)} />}
            </FormField>
            <div className="col-span-2">
              <FormField label="Short bio (optional)" error={e.bio}>
                {(p) => <Textarea {...p} rows={3} maxLength={500} value={bio} onChange={(ev) => setBio(ev.target.value)} />}
              </FormField>
            </div>
          </FieldGroup>
        </Sheet>
      </Section>

      <div className="sticky bottom-0 z-10 mt-5 flex items-center justify-between gap-3 border-t bg-background py-3">
        <p className="max-w-[34ch] text-sm text-text-2">Changes apply to your recommendations as soon as you save.</p>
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
      <Masthead title="My profile" sub="Manage your interests, skills and availability." />
      <Loader query={all} skeleton="form">
        {(d) => <ProfileForm key={version} {...d} onSaved={(p) => {
          if (user) setUser({ ...user, fullName: p.fullName })
          void profile.reload()
          void dash.reload()
        }} />}
      </Loader>
    </Page>
  )
}
