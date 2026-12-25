/**
 * Volunteer profile. Left: who you are at a glance (initials, an hours milestone, your name in the serif, and the
 * numbers that matter). Right: what drives your matches, edited in place: interests as activity-type tiles, skills,
 * a week map of when you're free, and contact details. One form, one Save.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { CalendarDays, Check, Clock, Hourglass, Plus, Trash2, type LucideIcon } from 'lucide-react'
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
import { FieldGroup } from '@/components/ui/field'
import { Loader, PageBody, PageHeader, Panel } from '@/components/page'
import { FormField, numberValue } from '@/components/form'
import { TypeMark } from '@/components/activity'
import { UnsavedChanges } from '@/components/unsaved'
import { Meter } from '@/components/status'
import { CountUp } from '@/components/count-up'
import { useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtCount, fmtHours, initials } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  ACTIVITY_TYPES,
  WEEKDAYS,
  type ActivityType,
  type AvailabilityBlock,
  type Profile,
  type Skill,
  type VolunteerDashboard
} from '@shared/types'
import { step } from '@/lib/motion'

/** An earned title from real approved hours, never an invented one. */
function milestone(approved: number, goal: number): string {
  if (approved >= goal) return 'Hour goal reached'
  if (approved >= 25) return '25-hour volunteer'
  if (approved >= 10) return '10-hour volunteer'
  if (approved > 0) return 'First hours logged'
  return 'New volunteer'
}

/** One sprig of the laurel either side of the milestone; drawn, so it stays sharp and themable. */
function Sprig({ flip }: { flip?: boolean }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 12 20"
      className={cn('h-6 w-3.5 text-muted-foreground', flip && '-scale-x-100')}
      aria-hidden
    >
      <path
        d="M9 19 Q2.5 13 4.5 2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Bigger leaves on the outside of the curve, smaller ones inside, a bud at the tip: a classic laurel. */}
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
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          transform={`rotate(${r} ${x} ${y})`}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}

function StatRow({
  Icon,
  label,
  children
}: {
  Icon: LucideIcon
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-3 py-2.5 text-sm">
      <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      <span className="flex-1 text-text-2">{label}</span>
      <span className="font-medium tabular-nums">{children}</span>
    </div>
  )
}

/** Who you are at a glance: the card a coordinator would picture when they read your name on a roster. */
function IdentityCard({
  profile,
  dash
}: {
  profile: Profile
  dash: VolunteerDashboard
}): React.JSX.Element {
  return (
    <section
      className="rounded-2xl border bg-card p-6 lg:sticky lg:top-8"
      aria-label="Your volunteer summary"
    >
      {/* Beside the name on narrow windows, stacked and centred in the desktop column. */}
      <div className="flex items-center gap-6 lg:flex-col lg:gap-0 lg:text-center">
        <span
          className="grid size-[88px] shrink-0 place-items-center rounded-full bg-muted font-serif text-3xl text-text-2 ring-1 ring-border ring-offset-4 ring-offset-card"
          aria-hidden
        >
          {initials(profile.fullName)}
        </span>
        <div className="flex min-w-0 flex-col items-start lg:items-center">
          <p className="flex items-center gap-1.5 text-xs text-text-2 lg:mt-5">
            <Sprig />
            {milestone(dash.approvedHours, dash.hourGoal)}
            <Sprig flip />
          </p>
          <h2 className="mt-1.5 font-serif text-3xl">
            {profile.fullName}
          </h2>
          <p className="mt-1 max-w-full truncate text-sm text-muted-foreground">{profile.email}</p>
        </div>
      </div>

      <div className="mt-6 border-t pt-4">
        <div className="flex items-baseline justify-between">
          <p className="text-sm text-text-2">Toward your goal</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            <span className="text-xl font-medium text-foreground">
              <CountUp value={dash.approvedHours} format={fmtHours} intro />
            </span>{' '}
            of {fmtHours(dash.hourGoal)} h
          </p>
        </div>
        <div className="mt-2.5">
          <Meter
            value={dash.approvedHours}
            max={dash.hourGoal}
            label="Approved hours toward your goal"
            introDelay={step('meter')}
          />
        </div>
      </div>

      <div className="mt-3 divide-y">
        <StatRow Icon={Clock} label="Approved hours">
          {fmtHours(dash.approvedHours)}
        </StatRow>
        <StatRow Icon={Hourglass} label="Waiting for approval">
          {fmtHours(dash.pendingHours)}
        </StatRow>
        <StatRow Icon={CalendarDays} label="Upcoming shifts">
          {fmtCount(dash.upcoming.length)}
        </StatRow>
      </div>
    </section>
  )
}

/** Interests as the activity types' own tiles: on shows the type's colour, off fades it. */
function InterestTiles({
  selected,
  onChange
}: {
  selected: ActivityType[]
  onChange: (next: ActivityType[]) => void
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Interests">
      {ACTIVITY_TYPES.map((t) => {
        const on = selected.includes(t)
        return (
          <button
            key={t}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((v) => v !== t) : [...selected, t])}
            className={cn(
              'group relative flex flex-col items-start gap-3 rounded-xl border p-3 text-left text-sm transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]',
              on
                ? 'border-foreground/25 bg-foreground/[0.04] text-foreground hover:border-foreground/40'
                : 'text-muted-foreground hover:border-foreground/30 hover:text-text-2'
            )}
          >
            <span
              className={cn(
                'transition-opacity duration-feedback',
                !on && 'opacity-45 grayscale sepia-[.4]'
              )}
            >
              <TypeMark type={t} size={30} />
            </span>
            {t}
            <Check
              className={cn(
                'absolute top-3 right-3 size-4 transition-opacity duration-feedback',
                on ? 'opacity-100' : 'opacity-0'
              )}
              aria-hidden
            />
          </button>
        )
      })}
    </div>
  )
}

function SkillToggles({
  skills,
  selected,
  onChange
}: {
  skills: Skill[]
  selected: number[]
  onChange: (next: number[]) => void
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Skills">
      {skills.map((s) => {
        const on = selected.includes(s.id)
        const Icon = on ? Check : Plus
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((v) => v !== s.id) : [...selected, s.id])}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]',
              on
                ? 'border-foreground/25 bg-foreground/[0.06] text-foreground hover:border-foreground/40'
                : 'text-text-2 hover:border-foreground/30'
            )}
          >
            {/* Two icons of one size, so toggling never pushes the chips beside it. */}
            <Icon className={cn('-ml-0.5 size-3.5', !on && 'text-muted-foreground')} aria-hidden />
            {s.name}
          </button>
        )
      })}
    </div>
  )
}

const MAP_START = 6 * 60
const MAP_END = 22 * 60
const mins = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const pos = (m: number): number =>
  ((Math.min(MAP_END, Math.max(MAP_START, m)) - MAP_START) / (MAP_END - MAP_START)) * 100
const WEEK = [1, 2, 3, 4, 5, 6, 0] // Monday first, the way a volunteer plans a week

/** Your free times drawn across the week, 6 AM to 10 PM; it redraws as you edit the rows below. */
function WeekMap({ blocks }: { blocks: AvailabilityBlock[] }): React.JSX.Element {
  return (
    <figure className="rounded-xl border p-4" aria-hidden>
      {WEEK.map((d) => (
        <div key={d} className="flex items-center gap-3 py-1">
          <span className="w-8 text-xs text-muted-foreground">
            {WEEKDAYS[d]!.slice(0, 3)}
          </span>
          <div className="relative h-3 flex-1 rounded-full bg-track">
            {blocks
              .filter((b) => b.weekday === d && mins(b.end) > mins(b.start))
              .map((b, i) => (
                <span
                  key={i}
                  className="absolute inset-y-0 rounded-full bg-primary/80"
                  style={{
                    left: `${pos(mins(b.start))}%`,
                    width: `${pos(mins(b.end)) - pos(mins(b.start))}%`
                  }}
                />
              ))}
          </div>
        </div>
      ))}
      <div className="mt-1 ml-11 flex justify-between text-xs text-muted-foreground tabular-nums">
        {['6 AM', '10 AM', '2 PM', '6 PM', '10 PM'].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </figure>
  )
}

function ProfileForm({
  profile,
  skills,
  dash,
  onSaved
}: {
  profile: Profile
  skills: Skill[]
  dash: VolunteerDashboard
  onSaved: (p: Profile) => void
}): React.JSX.Element {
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

  const setBlock = (i: number, patch: Partial<AvailabilityBlock>): void => {
    setAvailability(availability.map((b, j) => (j === i ? { ...b, ...patch } : b)))
    save.clearField('availability')
  }

  const submit = async (ev: FormEvent): Promise<void> => {
    ev.preventDefault()
    const p = await save.run({
      fullName,
      phone,
      bio,
      hourGoal: numberValue(hourGoal),
      interests,
      skillIds,
      availability
    })
    if (!p) return
    setSaved(now)
    onSaved(p)
  }

  // Errors for one availability row arrive as "availability.0.end"
  const blockError = (i: number): string | undefined =>
    e[`availability.${i}.end`] ?? e[`availability.${i}.start`]

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]"
    >
      <UnsavedChanges when={now !== saved} />
      <IdentityCard profile={profile} dash={dash} />

      <div className="min-w-0 space-y-5">
        <Panel
          title="What you like doing"
          description="Shifts of these types rank higher in your suggestions."
        >
          <InterestTiles selected={interests} onChange={setInterests} />
        </Panel>

        <Panel
          title="Your skills"
          description="Coordinators search by these, and shifts that need them score higher."
        >
          <SkillToggles skills={skills} selected={skillIds} onChange={setSkillIds} />
          {e.skillIds && <p className="mt-2 text-sm text-destructive">{e.skillIds}</p>}
        </Panel>

        <Panel
          title="When you’re free"
          description="The weekly times you can usually volunteer. Shifts inside them score up to 30 points."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setAvailability([...availability, { weekday: 6, start: '09:00', end: '12:00' }])
              }
            >
              <Plus aria-hidden /> Add time
            </Button>
          }
        >
          <WeekMap blocks={availability} />
          {availability.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No times added yet. Add one so shifts can match your week.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {availability.map((b, i) => (
                <li key={i}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={String(b.weekday)}
                      onValueChange={(v) => setBlock(i, { weekday: Number(v) })}
                    >
                      <SelectTrigger className="w-[140px]" aria-label={`Day for time ${i + 1}`}>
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
                    <Input
                      type="time"
                      className="w-[136px] tabular-nums"
                      aria-label={`Start time ${i + 1}`}
                      value={b.start}
                      onChange={(ev) => setBlock(i, { start: ev.target.value })}
                    />
                    <span className="text-sm text-muted-foreground">to</span>
                    <Input
                      type="time"
                      className="w-[136px] tabular-nums"
                      aria-label={`End time ${i + 1}`}
                      value={b.end}
                      onChange={(ev) => setBlock(i, { end: ev.target.value })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove time ${i + 1}`}
                      onClick={() => setAvailability(availability.filter((_, j) => j !== i))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                  {blockError(i) && (
                    <p className="mt-1 text-sm text-destructive">{blockError(i)}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {e.availability && <p className="mt-2 text-sm text-destructive">{e.availability}</p>}
        </Panel>

        <Panel title="About you">
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" error={e.fullName}>
              {(p) => (
                <Input
                  {...p}
                  value={fullName}
                  onChange={(ev) => setFullName(ev.target.value)}
                  autoComplete="name"
                />
              )}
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
              {(p) => (
                <Input
                  {...p}
                  type="tel"
                  value={phone}
                  onChange={(ev) => setPhone(ev.target.value)}
                  placeholder="(555) 123-4567"
                  autoComplete="tel"
                />
              )}
            </FormField>
            <FormField
              label="Hour goal"
              error={e.hourGoal}
              hint="Shown on your dashboard and here."
            >
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  min={1}
                  max={1000}
                  className="max-w-28 tabular-nums"
                  value={hourGoal}
                  onChange={(ev) => setHourGoal(ev.target.value)}
                />
              )}
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Short bio (optional)" error={e.bio}>
                {(p) => (
                  <Textarea
                    {...p}
                    rows={3}
                    maxLength={500}
                    value={bio}
                    onChange={(ev) => setBio(ev.target.value)}
                  />
                )}
              </FormField>
            </div>
          </FieldGroup>
        </Panel>

        {/* Stays in view while the form scrolls, so saving never means hunting for the button. */}
        <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 border-t bg-background px-1 py-3">
          <p className="mr-auto text-xs text-muted-foreground">
            Changes apply to your recommendations as soon as you save.
          </p>
          <Button type="submit" pending={save.pending}>
            Save profile
          </Button>
        </div>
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
  // eslint-disable-next-line react-hooks/set-state-in-effect -- remounts the form on the saved profile
  useEffect(() => setVersion((v) => v + 1), [profile.data])
  const all = {
    data:
      profile.data && skills.data && dash.data
        ? { profile: profile.data, skills: skills.data, dash: dash.data }
        : undefined,
    error: profile.error ?? skills.error ?? dash.error,
    loading: profile.loading || skills.loading || dash.loading,
    reload: () => {
      profile.reload()
      skills.reload()
      dash.reload()
    }
  }
  return (
    <>
      <PageHeader
        title="My profile"
        subtitle="What you share here decides which shifts are suggested to you."
      />
      <PageBody>
        <Loader query={all} skeleton="form">
          {(d) => (
            <ProfileForm
              key={version}
              profile={d.profile}
              skills={d.skills}
              dash={d.dash}
              onSaved={(p) => {
                if (user) setUser({ ...user, fullName: p.fullName }) // the menu and sidebar show the new name at once
                profile.reload()
                dash.reload()
              }}
            />
          )}
        </Loader>
      </PageBody>
    </>
  )
}
