// PROTOTYPE variant D: /profile. Four questions, then who you are; one Save.
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Plus, Trash2 } from 'lucide-react'
import { FormField, numberValue } from '@/components/form'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { UnsavedChanges } from '@/components/unsaved'
import { fmtHours } from '@/lib/format'
import { useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { ACTIVITY_TYPES, WEEKDAYS, type ActivityType, type AvailabilityBlock, type Profile as ProfileData, type Skill, type VolunteerDashboard } from '@shared/types'
import { Choice, Page, room } from './shared'

const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

/** An earned title from real approved hours, as on the current page. */
function milestone(approved: number, goal: number): string {
  if (approved >= goal) return 'Hour goal reached'
  if (approved >= 25) return '25-hour volunteer'
  if (approved >= 10) return '10-hour volunteer'
  if (approved > 0) return 'First hours logged'
  return 'New volunteer'
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className="mt-14">
      <h2 className="text-2xl font-medium">{title}</h2>
      {hint && <p className="mt-1 text-base text-text-2">{hint}</p>}
      <div className="mt-5 max-w-3xl">{children}</div>
    </section>
  )
}

const Wrong = ({ children }: { children?: string }): ReactNode =>
  children && (
    <p role="alert" className="mt-2 text-base text-destructive">
      {children}
    </p>
  )

function Form({ profile, skills, dash, onSaved }: { profile: ProfileData; skills: Skill[]; dash: VolunteerDashboard; onSaved: (p: ProfileData) => void }): React.JSX.Element {
  const save = useMutation('profile.update', { success: 'Profile saved.' })
  const [fullName, setFullName] = useState(profile.fullName)
  const [phone, setPhone] = useState(profile.phone)
  const [bio, setBio] = useState(profile.bio)
  const [hourGoal, setHourGoal] = useState(String(profile.hourGoal))
  const [interests, setInterests] = useState<ActivityType[]>(profile.interests)
  const [skillIds, setSkillIds] = useState<number[]>(profile.skills.map((s) => s.id))
  const [availability, setAvailability] = useState<AvailabilityBlock[]>(profile.availability)
  const e = save.fieldErrors
  const now = JSON.stringify([fullName, phone, bio, hourGoal, [...interests].sort(), [...skillIds].sort(), availability])
  const [saved, setSaved] = useState(now)
  const upcoming = dash.upcoming.length

  const setTimes = (next: AvailabilityBlock[]): void => {
    setAvailability(next)
    save.clearField('availability')
  }
  const setBlock = (i: number, patch: Partial<AvailabilityBlock>): void => setTimes(availability.map((b, j) => (j === i ? { ...b, ...patch } : b)))
  // Errors for one availability row arrive as "availability.0.end"
  const blockError = (i: number): string | undefined => e[`availability.${i}.end`] ?? e[`availability.${i}.start`]

  const submit = async (ev: FormEvent): Promise<void> => {
    ev.preventDefault()
    const p = await save.run({ fullName, phone, bio, hourGoal: numberValue(hourGoal), interests, skillIds, availability })
    if (!p) return
    setSaved(now)
    onSaved(p)
  }

  return (
    <form onSubmit={submit} noValidate>
      <UnsavedChanges when={now !== saved} />
      <p className="text-base text-text-2">
        <span className="font-medium text-foreground">{milestone(dash.approvedHours, dash.hourGoal)}.</span> {fmtHours(dash.approvedHours)} of {fmtHours(dash.hourGoal)} hours approved,{' '}
        {fmtHours(dash.pendingHours)} waiting, {upcoming} {upcoming === 1 ? 'shift' : 'shifts'} coming up.
      </p>

      <Question title="What can you do?" hint="Coordinators search by these, and shifts that need them score higher.">
        <fieldset className="flex flex-wrap gap-3">
          <legend className="sr-only">Your skills</legend>
          {skills.map((s) => (
            <Choice key={s.id} on={skillIds.includes(s.id)} onPick={() => setSkillIds(flip(skillIds, s.id))} className="h-12 px-5 text-base">
              {s.name}
            </Choice>
          ))}
        </fieldset>
        <Wrong>{e.skillIds}</Wrong>
      </Question>

      <Question title="When are you free?" hint="The times you can usually help each week. Shifts inside them score up to 30 points.">
        {availability.length === 0 && <p className="mb-4 text-base">No times added yet. Add one so shifts can match your week.</p>}
        <ul className="space-y-3">
          {availability.map((b, i) => (
            <li key={i}>
              <div className="flex flex-wrap items-center gap-3">
                <Select value={String(b.weekday)} onValueChange={(v) => setBlock(i, { weekday: Number(v) })}>
                  <SelectTrigger className="w-44" aria-label={`Day for time ${i + 1}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEKDAYS.map((d, n) => (
                      <SelectItem key={d} value={String(n)}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input type="time" className="w-36 tabular-nums" aria-label={`Start time ${i + 1}`} value={b.start} onChange={(ev) => setBlock(i, { start: ev.target.value })} />
                <span className="text-base text-text-2">to</span>
                <Input
                  type="time"
                  className="w-36 tabular-nums"
                  aria-label={`End time ${i + 1}`}
                  aria-invalid={!!blockError(i)}
                  value={b.end}
                  onChange={(ev) => setBlock(i, { end: ev.target.value })}
                />
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove time ${i + 1}`} onClick={() => setTimes(availability.filter((_, j) => j !== i))}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <Wrong>{blockError(i)}</Wrong>
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" size="lg" className="mt-4" onClick={() => setTimes([...availability, { weekday: 6, start: '09:00', end: '12:00' }])}>
          <Plus aria-hidden /> Add a time
        </Button>
        <Wrong>{e.availability}</Wrong>
      </Question>

      <Question title="What do you like?" hint="Shifts of these kinds rank higher in your suggestions.">
        <fieldset className="flex flex-wrap gap-3">
          <legend className="sr-only">Kinds of work</legend>
          {ACTIVITY_TYPES.map((t) => (
            <Choice key={t} on={interests.includes(t)} onPick={() => setInterests(flip(interests, t))} style={room(t)} className="d-room h-12 px-5 text-base">
              {t}
            </Choice>
          ))}
        </fieldset>
      </Question>

      <Question title="What’s your goal?">
        <div className="max-w-56">
          <FormField label="Hours to give" error={e.hourGoal}>
            {(p) => <Input {...p} type="number" min={1} max={1000} className="tabular-nums" value={hourGoal} onChange={(ev) => setHourGoal(ev.target.value)} />}
          </FormField>
        </div>
      </Question>

      <Question title="About you">
        <div className="grid grid-cols-2 gap-5">
          <FormField label="Full name" error={e.fullName}>
            {(p) => <Input {...p} autoComplete="name" value={fullName} onChange={(ev) => setFullName(ev.target.value)} />}
          </FormField>
          <FormField
            label="Email"
            hint={
              <>
                Change it in{' '}
                <Link to="/account" className="underline underline-offset-4">
                  My account
                </Link>
                .
              </>
            }
          >
            {(p) => <Input {...p} value={profile.email} readOnly disabled />}
          </FormField>
          <FormField label="Phone (optional)" error={e.phone}>
            {(p) => <Input {...p} type="tel" autoComplete="tel" placeholder="(555) 123-4567" value={phone} onChange={(ev) => setPhone(ev.target.value)} />}
          </FormField>
          <div className="col-span-2">
            <FormField label="Short bio (optional)" error={e.bio}>
              {(p) => <Textarea {...p} rows={3} maxLength={500} value={bio} onChange={(ev) => setBio(ev.target.value)} />}
            </FormField>
          </div>
        </div>
      </Question>

      {/* Sticks to the bottom left, clear of the switcher, so saving never means hunting for the button. */}
      <div className="sticky bottom-0 mt-10 bg-background py-3">
        <Button type="submit" size="lg" pending={save.pending}>
          Save my profile
        </Button>
      </div>
    </form>
  )
}

export function Profile(): React.JSX.Element {
  const profile = useQuery('profile.get')
  const skills = useQuery('skills.list')
  const dash = useQuery('dashboard.volunteer')
  const { user, setUser } = useSession()
  const all = {
    data: profile.data && skills.data && dash.data ? { profile: profile.data, skills: skills.data, dash: dash.data } : undefined,
    error: profile.error ?? skills.error ?? dash.error,
    loading: profile.loading || skills.loading || dash.loading,
    reload: () => {
      profile.reload()
      skills.reload()
      dash.reload()
    }
  }
  return (
    <Page title="My profile" lead="What you share here decides which shifts are suggested to you.">
      <Loader query={all} skeleton="form">
        {(d) => (
          <Form
            // Starts over from what was saved, so trimmed values show.
            key={JSON.stringify(d.profile)}
            profile={d.profile}
            skills={d.skills}
            dash={d.dash}
            onSaved={(p) => {
              if (user) setUser({ ...user, fullName: p.fullName }) // the menu shows the new name at once
              void profile.reload()
              void dash.reload()
            }}
          />
        )}
      </Loader>
    </Page>
  )
}
