/** PROTOTYPE variant G: the volunteer directory and one volunteer's record. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Award, KeyRound, Search, UserPlus, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { FormField } from '@/components/form'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { closedLabel, fmtCount, fmtDate, fmtHours, fmtRange } from '@/lib/format'
import { WEEKDAYS, type Activity, type ActivityType, type HourStatus, type SignupStatus } from '@shared/types'
import { DateChip } from './core/admin-activities'
import { Masthead, Page, Section, Sheet } from './kit'

const COLS = 'grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_5rem_5rem] items-center gap-x-4 px-5 min-[1200px]:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_8rem_8rem] min-[1200px]:gap-x-6'

export function Volunteers(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('any')
  const skills = useQuery('skills.list')
  const list = useQuery('volunteers.search', {
    q: q.trim() || undefined,
    skillId: skill === 'any' ? undefined : Number(skill)
  })
  const page = useShowMore(list.data, [q, skill])
  const filtered = q.trim() !== '' || skill !== 'any'
  const n = list.data?.length ?? 0

  return (
    <Page>
      <Masthead
        title="Volunteers"
        sub="New volunteers join with “Create an account” on the sign-in screen."
        actions={
          <div role="search" className="flex flex-wrap gap-2">
            <div className="relative w-72 max-[1099px]:w-52">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
              <Input
                data-page-search
                aria-label="Search volunteers"
                className="h-10 pl-9"
                placeholder="Name, email, or skill"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger aria-label="Filter by skill" className="h-10! w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any skill</SelectItem>
                {skills.data?.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {list.data && !filtered && n > 0 ? `${fmtCount(n)} ${n === 1 ? 'volunteer' : 'volunteers'}` : 'Volunteers'}
      </Masthead>
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 && !filtered ? (
            <EmptyState
              icon={<UserPlus />}
              title="No volunteers yet"
              description="Volunteers make their own accounts. Log out, then have each person choose “Create an account” on this computer’s sign-in screen. They show up here right away."
            />
          ) : rows.length === 0 ? (
            <EmptyState icon={<UserX />} title="No volunteers match" description="Try another name or skill." />
          ) : (
            <>
              <Sheet>
                <div aria-hidden className={cn(COLS, 'border-b py-3 text-sm font-semibold')}>
                  <span>Volunteer</span>
                  <span>Skills</span>
                  <span>Shifts coming up</span>
                  <span className="text-right">Hours approved</span>
                </div>
                <ul className="divide-y">
                  {page.shown.map((v) => (
                    <li key={v.userId} className={cn(COLS, 'relative py-3.5 hover:bg-accent')}>
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold [overflow-wrap:anywhere]">
                          <Link to={`/admin/volunteers/${v.userId}`} className="after:absolute after:inset-0">
                            {v.fullName}
                          </Link>
                        </h2>
                        <p className="truncate text-sm text-text-2" title={v.email}>{v.email}</p>
                      </div>
                      <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
                        {v.skills.length ? v.skills.join(', ') : <span className="text-text-2">No skills listed</span>}
                      </p>
                      <p className="text-sm tabular-nums">
                        {v.upcomingShifts === 0 ? (
                          <span className="text-text-2">None</span>
                        ) : (
                          fmtCount(v.upcomingShifts)
                        )}
                        <span className="sr-only">{v.upcomingShifts === 1 ? ' shift' : ' shifts'} coming up</span>
                      </p>
                      <p className="text-right text-2xl font-bold tracking-tight tabular-nums">
                        {fmtHours(v.approvedHours)}
                        <span className="sr-only"> hours approved</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </Sheet>
              <ShowMore page={page} noun="volunteers" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}

/** For someone who forgot theirs: the coordinator picks a new password and tells them in person. */
function ResetPassword({ userId, name }: { userId: number; name: string }): React.JSX.Element {
  const reset = useMutation('volunteers.resetPassword')
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const show = (next: boolean): void => {
    if (reset.pending) return
    setOpen(next)
    setPassword('')
    reset.clearField('password')
  }
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if ((await reset.run({ userId, password })) === undefined) return
    setOpen(false)
    toast.success(`New password set for ${name}.`, {
      description: 'Tell them in person. They can change it in My account.'
    })
  }
  return (
    <>
      <Button variant="outline" onClick={() => show(true)}>
        <KeyRound aria-hidden /> Reset password
      </Button>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent aria-busy={reset.pending} showCloseButton={!reset.pending}>
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">Set a new password for {name}?</DialogTitle>
            <DialogDescription>
              Their old password stops working. Make sure you’re giving it to the right person.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate>
            <FormField
              label="New password"
              error={reset.fieldErrors.password}
              hint="At least 8 characters, with a letter and a number."
            >
              {(p) => (
                // Shown as typed: the coordinator has to read it out.
                <Input
                  {...p}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    reset.clearField('password')
                  }}
                />
              )}
            </FormField>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" disabled={reset.pending} onClick={() => show(false)}>
                Keep the old one
              </Button>
              <Button type="submit" pending={reset.pending}>
                Set password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** A date row: the kind's colour with the day, what it was, and where it stands. */
function DayRow({
  type,
  stamp,
  title,
  to,
  status,
  children
}: {
  type: ActivityType
  stamp: string
  title: string
  to?: string
  status: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <li data-poster={type} className="flex items-center gap-4 px-4 py-3">
      <DateChip type={type} stamp={stamp} />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]">
          {to ? (
            <Link to={to} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {children}
      </div>
      <span className="shrink-0 pr-1 text-sm font-semibold">{status}</span>
    </li>
  )
}

function signupWord(a: Activity, status: SignupStatus): string {
  const closed = closedLabel(a)
  if (closed === 'Cancelled' || status === 'cancelled') return 'Cancelled'
  if (closed === 'Finished') return status === 'confirmed' ? 'Finished' : 'Waitlisted'
  return status === 'confirmed' ? 'Confirmed' : 'Waitlisted'
}

const HOUR_WORD: Record<HourStatus, string> = { approved: 'Approved', pending: 'Waiting', rejected: 'Sent back' }

export function VolunteerRecord(): React.JSX.Element {
  const id = Number(useParams().id)
  const q = useQuery('volunteers.get', id)
  const issue = useMutation('certificates.issue')
  const navigate = useNavigate()

  return (
    <Page>
      <Masthead
        title={q.data?.profile.fullName ?? 'Volunteer'}
        sub={q.data?.profile.email}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/admin/volunteers">
                <ArrowLeft aria-hidden /> All volunteers
              </Link>
            </Button>
            <Button
              pending={issue.pending}
              onClick={async () => {
                const c = await issue.run(id)
                if (c) navigate(`/admin/certificates/${c.code}`, { state: { volunteerId: id } })
              }}
            >
              <Award aria-hidden /> Issue certificate
            </Button>
          </>
        }
      />
      <Loader query={q} skeleton="form">
        {({ profile, hours, signups, approvedHours }) => (
          <div className="grid grid-cols-[minmax(0,1fr)_15rem] items-start gap-8 min-[1200px]:grid-cols-[minmax(0,1fr)_20rem] min-[1200px]:gap-10">
            <div className="min-w-0">
              <p className="flex items-end gap-3">
                <span className="c-num text-[5rem]">{fmtHours(approvedHours)}</span>
                <span className="text-sm font-semibold">
                  approved hours
                  <br />
                  of a {fmtHours(profile.hourGoal)} hour goal
                </span>
              </p>
              <div
                className="mt-4 h-3 rounded-full bg-track"
                role="meter"
                aria-label="Approved hours toward goal"
                aria-valuemin={0}
                aria-valuemax={profile.hourGoal}
                aria-valuenow={approvedHours}
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, (approvedHours / (profile.hourGoal || 1)) * 100)}%` }}
                />
              </div>
              <Section title="Shifts">
                {signups.length === 0 ? (
                  <p className="text-base text-text-2">No shifts yet.</p>
                ) : (
                  <Sheet>
                    <ul className="divide-y">
                      {signups.map(({ activity: a, status }) => (
                        <DayRow
                          key={a.id}
                          type={a.type}
                          stamp={a.startAt}
                          title={a.title}
                          to={`/admin/activities/${a.id}`}
                          status={signupWord(a, status)}
                        >
                          <p className="text-sm text-text-2 tabular-nums">
                            {fmtDate(a.startAt)}, {fmtRange(a.startAt, a.endAt)}
                          </p>
                        </DayRow>
                      ))}
                    </ul>
                  </Sheet>
                )}
              </Section>
              <Section title="Hour log">
                {hours.length === 0 ? (
                  <p className="text-base text-text-2">No hours logged yet.</p>
                ) : (
                  <Sheet>
                    <ul className="divide-y">
                      {hours.map((h) => (
                        <DayRow
                          key={h.id}
                          type={h.activityType}
                          stamp={h.date}
                          title={h.activityTitle}
                          status={HOUR_WORD[h.status]}
                        >
                          <p className="text-sm text-text-2 tabular-nums">
                            {fmtDate(h.date)}, {fmtHours(h.hours)} {h.hours === 1 ? 'hour' : 'hours'}
                          </p>
                        </DayRow>
                      ))}
                    </ul>
                  </Sheet>
                )}
              </Section>
            </div>
            <Sheet className="p-6">
              <h2 className="c-title">Profile</h2>
              <dl className="mt-4 space-y-4 text-sm [overflow-wrap:anywhere]">
                {(
                  [
                    ['Phone', profile.phone || 'Not given'],
                    ...(profile.bio ? [['Bio', profile.bio]] : []),
                    ['Skills', profile.skills.map((s) => s.name).join(', ') || 'None listed'],
                    ['Interests', profile.interests.join(', ') || 'None listed']
                  ] as [string, string][]
                ).map(([term, text]) => (
                  <div key={term}>
                    <dt className="text-text-2">{term}</dt>
                    <dd className="text-base">{text}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-text-2">Usually free</dt>
                  <dd className="text-base tabular-nums">
                    {profile.availability.length
                      ? profile.availability.map((b, i) => (
                          <span key={i} className="block">
                            {WEEKDAYS[b.weekday]}{' '}
                            <span className="whitespace-nowrap">{fmtRange(`2000-01-01T${b.start}`, `2000-01-01T${b.end}`)}</span>
                          </span>
                        ))
                      : 'Not given'}
                  </dd>
                </div>
              </dl>
              <div className="mt-5 border-t pt-5">
                <ResetPassword userId={id} name={profile.fullName} />
              </div>
            </Sheet>
          </div>
        )}
      </Loader>
    </Page>
  )
}
