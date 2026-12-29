// PROTOTYPE variant D: the volunteer list and one person's record.
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Search } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { Loader, ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { fmtCount, fmtDate, fmtHours, fmtRange, hoursText } from '@/lib/format'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { WEEKDAYS, type HourStatus } from '@shared/types'
import { standing } from './admin-activities'
import { Blank, Page, Quiet, Tally } from './shared'

export function VolunteerDirectory(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('any')
  const skills = useQuery('skills.list')
  const filter = { q: q.trim() || undefined, skillId: skill === 'any' ? undefined : Number(skill) }
  const list = useQuery('volunteers.search', filter)
  const page = useShowMore(list.data, filter)
  const narrowed = q.trim() !== '' || skill !== 'any'
  return (
    <Page title="Volunteers" lead="New volunteers join with “Create an account” on the sign-in screen.">
      <div role="search" className="-mt-2 flex max-w-3xl flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <p className="d-lead text-[1.55rem]! leading-[1.75]!">
          Show me people with <Blank label="Skill" value={skill} onChange={setSkill} options={[['any', 'any skill'], ...(skills.data ?? []).map((s): [string, string] => [String(s.id), s.name])]} />
        </p>
        <div className="relative w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2" aria-hidden />
          <Input data-page-search aria-label="Search volunteers by name, email or skill" placeholder="Name, email or skill" className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <p className="mt-6 mb-3 text-base text-text-2" aria-live="polite">
        {list.data && `${fmtCount(page.total)} ${page.total === 1 ? 'person' : 'people'}`}
      </p>
      <Loader query={list} skeleton="table">
        {() =>
          page.total === 0 ? (
            <div className="max-w-xl py-10">
              <p className="text-2xl font-medium">{narrowed ? 'Nobody matches that.' : 'No volunteers yet.'}</p>
              <p className="d-lead mt-2">
                {narrowed ? 'Try another name or skill.' : 'Sign out, then have each person choose “Create an account” on this computer. They show up here right away.'}
              </p>
            </div>
          ) : (
            <div className="max-w-3xl">
              <ul className="divide-y border-y">
                {page.shown.map((v) => (
                  <li key={v.userId}>
                    <Link to={`/admin/volunteers/${v.userId}`} className="group flex items-center gap-5 py-3.5 focus-visible:-outline-offset-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-medium group-hover:underline">{v.fullName}</span>
                        <span className="block text-base [overflow-wrap:anywhere] text-text-2">
                          {v.email}
                          {v.skills.length > 0 && `. ${v.skills.join(', ')}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-base">
                        <span className="block tabular-nums">{hoursText(v.approvedHours)} approved</span>
                        <span className="block text-text-2">
                          {v.upcomingShifts === 0 ? 'No shifts coming up' : `${fmtCount(v.upcomingShifts)} ${v.upcomingShifts === 1 ? 'shift' : 'shifts'} coming up`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ShowMore page={page} noun="volunteers" />
            </div>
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
    toast.success(`New password set for ${name}.`, { description: 'Tell them in person. They can change it in My account.' })
  }
  return (
    <>
      <Quiet className="-ml-4" onClick={() => show(true)}>
        Reset password
      </Quiet>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent aria-busy={reset.pending} showCloseButton={!reset.pending}>
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">Set a new password for {name}?</DialogTitle>
            <DialogDescription>Their old password stops working. Make sure you’re giving it to the right person.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate>
            <FormField label="New password" error={reset.fieldErrors.password} hint="At least 8 characters, with a letter and a number.">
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

const HOUR_WORDS: Record<HourStatus, string> = { approved: 'Approved', rejected: 'Sent back', pending: 'Waiting' }

export function VolunteerRecord(): React.JSX.Element {
  const id = Number(useParams().id)
  const q = useQuery('volunteers.get', id)
  const issue = useMutation('certificates.issue')
  const navigate = useNavigate()
  return (
    <Page
      title={q.data?.profile.fullName ?? 'Volunteer'}
      lead={q.data?.profile.email}
      action={
        <div className="flex items-center gap-2">
          <Quiet asChild>
            <Link to="/admin/volunteers">
              <ArrowLeft aria-hidden /> All volunteers
            </Link>
          </Quiet>
          <Button
            size="lg"
            disabled={!q.data}
            pending={issue.pending}
            onClick={async () => {
              const c = await issue.run(id)
              if (c) navigate(`/admin/certificates/${c.code}`, { state: { volunteerId: id } })
            }}
          >
            Issue certificate
          </Button>
        </div>
      }
    >
      <Loader query={q} skeleton="form">
        {({ profile, hours, signups, approvedHours }) => (
          <div className="max-w-3xl">
            <section>
              <h2 className="mb-4 text-2xl font-medium">
                {fmtHours(approvedHours)} of {hoursText(profile.hourGoal)} approved
              </h2>
              <Tally filled={approvedHours} total={profile.hourGoal} label="" small className="h-12 max-w-full" />
            </section>

            <section className="mt-14">
              <h2 className="mb-3 text-2xl font-medium">Shifts</h2>
              {signups.length === 0 ? (
                <p className="text-base">No shifts yet.</p>
              ) : (
                <ul className="divide-y border-y">
                  {signups.map(({ activity, status }) => (
                    <li key={activity.id} className="flex items-center gap-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <Link to={`/admin/activities/${activity.id}`} className="text-lg font-medium hover:underline">
                          {activity.title}
                        </Link>
                        <p className="text-base text-text-2">{fmtDate(activity.startAt)}</p>
                      </div>
                      <span className="shrink-0 text-base">{standing(status, activity)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-14">
              <h2 className="mb-3 text-2xl font-medium">Logged hours</h2>
              {hours.length === 0 ? (
                <p className="text-base">No hours logged yet.</p>
              ) : (
                <ul className="divide-y border-y">
                  {hours.map((h) => (
                    <li key={h.id} className="flex items-center gap-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-medium">{h.activityTitle}</p>
                        <p className="text-base text-text-2">{fmtDate(h.date)}</p>
                      </div>
                      <span className="shrink-0 text-right text-base">
                        <span className="block tabular-nums">{hoursText(h.hours)}</span>
                        <span className="block text-text-2">{HOUR_WORDS[h.status]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-14">
              <h2 className="mb-3 text-2xl font-medium">About {profile.fullName}</h2>
              <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-y-2 text-base">
                <dt className="text-text-2">Phone</dt>
                <dd>{profile.phone || 'Not given'}</dd>
                {profile.bio && (
                  <>
                    <dt className="text-text-2">Bio</dt>
                    <dd className="[overflow-wrap:anywhere]">{profile.bio}</dd>
                  </>
                )}
                <dt className="text-text-2">Skills</dt>
                <dd>{profile.skills.map((s) => s.name).join(', ') || 'None listed'}</dd>
                <dt className="text-text-2">Likes</dt>
                <dd>{profile.interests.join(', ') || 'None listed'}</dd>
                <dt className="text-text-2">Usually free</dt>
                <dd>
                  {profile.availability.length
                    ? profile.availability.map((b, i) => (
                        <span key={i} className="block tabular-nums">
                          {WEEKDAYS[b.weekday]} {fmtRange(`2000-01-01T${b.start}`, `2000-01-01T${b.end}`)}
                        </span>
                      ))
                    : 'Not given'}
                </dd>
              </dl>
              <div className="mt-6">
                <ResetPassword userId={id} name={profile.fullName} />
              </div>
            </section>
          </div>
        )}
      </Loader>
    </Page>
  )
}
