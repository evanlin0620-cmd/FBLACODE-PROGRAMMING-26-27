/** Volunteer directory (search by name or skill) and each volunteer's record. */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Award, KeyRound, Search, UserPlus, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { EmptyState, Loader, PageBody, PageHeader, Panel, ShowMore } from '@/components/page'
import { TypeMark } from '@/components/activity'
import { HourPill, Meter, Pill, SignupPill } from '@/components/status'
import { FormField } from '@/components/form'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtCount, fmtDate, fmtDay, fmtHours, fmtRange, initials } from '@/lib/format'
import { WEEKDAYS } from '@shared/types'

export function VolunteerDirectory(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('any')
  const skills = useQuery('skills.list')
  const list = useQuery('volunteers.search', {
    q: q.trim() || undefined,
    skillId: skill === 'any' ? undefined : Number(skill)
  })
  const navigate = useNavigate()
  const page = useShowMore(list.data, [q, skill])

  return (
    <>
      <PageHeader
        title="Volunteers"
        subtitle="New volunteers join with “Create an account” on the sign-in screen."
      />
      <PageBody>
        <div className="mb-4 flex flex-wrap gap-2" role="search">
          <div className="relative w-[320px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              data-page-search
              aria-label="Search volunteers"
              className="pl-9"
              placeholder="Name, email, or skill"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={skill} onValueChange={setSkill}>
            <SelectTrigger aria-label="Filter by skill" className="w-[200px]">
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
        <Loader query={list} skeleton="table">
          {(rows) =>
            rows.length === 0 && !q.trim() && skill === 'any' ? (
              <EmptyState
                icon={<UserPlus />}
                title="No volunteers yet"
                description="Volunteers make their own accounts. Log out, then have each person choose “Create an account” on this computer’s sign-in screen. They show up here right away."
              />
            ) : rows.length === 0 ? (
              <EmptyState
                icon={<UserX />}
                title="No volunteers match"
                description="Try another name or skill."
              />
            ) : (
              <div className="rounded-2xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Volunteer</TableHead>
                      <TableHead>Skills</TableHead>
                      <TableHead className="text-right whitespace-normal">Approved hours</TableHead>
                      <TableHead className="pr-4 text-right whitespace-normal">Upcoming shifts</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {page.shown.map((v) => (
                      <TableRow
                        key={v.userId}
                        className="cursor-pointer"
                        onClick={() => navigate(`/admin/volunteers/${v.userId}`)}
                      >
                        <TableCell className="max-w-72 min-w-48 pl-4 whitespace-normal">
                          <Link
                            to={`/admin/volunteers/${v.userId}`}
                            className="flex items-center gap-2.5 hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span
                              className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-medium text-accent-foreground"
                              aria-hidden
                            >
                              {initials(v.fullName)}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-medium">{v.fullName}</span>
                              <span className="block text-xs [overflow-wrap:anywhere] text-muted-foreground">
                                {v.email}
                              </span>
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="min-w-40 whitespace-normal">
                          <div className="flex flex-wrap gap-1">
                            {v.skills.length === 0 ? (
                              <span className="text-sm text-muted-foreground">None listed</span>
                            ) : (
                              v.skills.map((s) => <Pill key={s}>{s}</Pill>)
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {fmtHours(v.approvedHours)}
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          {fmtCount(v.upcomingShifts)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ShowMore page={page} noun="volunteers" className="border-t" />
              </div>
            )
          }
        </Loader>
      </PageBody>
    </>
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
              <Button
                type="button"
                variant="outline"
                disabled={reset.pending}
                onClick={() => show(false)}
              >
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

export function VolunteerRecord(): React.JSX.Element {
  const id = Number(useParams().id)
  const q = useQuery('volunteers.get', id)
  const issue = useMutation('certificates.issue')
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        title={q.data?.profile.fullName ?? 'Volunteer'}
        subtitle={q.data?.profile.email}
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
      <PageBody>
        <Loader query={q} skeleton="form">
          {({ profile, hours, signups, approvedHours }) => (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
              <div className="space-y-5">
                <Panel title="Hours">
                  <p className="flex items-baseline gap-2">
                    <span className="text-3xl leading-none font-medium tabular">
                      {fmtHours(approvedHours)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      of {fmtHours(profile.hourGoal)} hour goal
                    </span>
                  </p>
                  <div className="mt-3">
                    <Meter
                      value={approvedHours}
                      max={profile.hourGoal}
                      label="Approved hours toward goal"
                    />
                  </div>
                </Panel>
                <Panel title="Profile">
                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Phone</dt>
                      <dd>{profile.phone || 'Not given'}</dd>
                    </div>
                    {profile.bio && (
                      <div>
                        <dt className="text-muted-foreground">Bio</dt>
                        <dd>{profile.bio}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="mb-1 text-muted-foreground">Skills</dt>
                      <dd className="flex flex-wrap gap-1">
                        {profile.skills.length
                          ? profile.skills.map((s) => <Pill key={s.id}>{s.name}</Pill>)
                          : 'None listed'}
                      </dd>
                    </div>
                    <div>
                      <dt className="mb-1 text-muted-foreground">Interests</dt>
                      <dd className="flex flex-wrap gap-1">
                        {profile.interests.length
                          ? profile.interests.map((s) => (
                              <Pill key={s} tone="outline">
                                {s}
                              </Pill>
                            ))
                          : 'None listed'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Usually free</dt>
                      <dd>
                        {profile.availability.length
                          ? profile.availability.map((b, i) => (
                              <span key={i} className="block tabular">
                                {WEEKDAYS[b.weekday]}{' '}
                                {fmtRange(`2000-01-01T${b.start}`, `2000-01-01T${b.end}`)}
                              </span>
                            ))
                          : 'Not given'}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-5 border-t pt-5">
                    <ResetPassword userId={id} name={profile.fullName} />
                  </div>
                </Panel>
              </div>
              <div className="space-y-5">
                <Panel title="Shifts">
                  {signups.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No shifts yet.</p>
                  ) : (
                    <ul className="divide-y">
                      {signups.map(({ activity, status }) => (
                        <li
                          key={activity.id}
                          className="flex items-center justify-between gap-3 py-2.5 text-sm"
                        >
                          <Link
                            to={`/admin/activities/${activity.id}`}
                            className="flex min-w-0 items-center gap-3 font-medium hover:underline"
                          >
                            <TypeMark type={activity.type} />
                            <span className="min-w-0">{activity.title}</span>
                          </Link>
                          <span className="flex shrink-0 items-center gap-3 whitespace-nowrap text-muted-foreground">
                            {fmtDay(activity.startAt)}
                            {/* One width for every status, so the dates line up. */}
                            <span className="flex w-22 justify-end">
                              <SignupPill status={status} activity={activity} />
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
                <Panel title="Hour log">
                  {hours.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No hours logged yet.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Activity</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Hours</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {hours.map((h) => (
                          <TableRow key={h.id}>
                            <TableCell className="min-w-48 whitespace-normal">
                              <span className="flex items-center gap-3">
                                <TypeMark type={h.activityType} />
                                <span className="min-w-0">{h.activityTitle}</span>
                              </span>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {fmtDate(h.date)}
                            </TableCell>
                            <TableCell className="text-right">{fmtHours(h.hours)}</TableCell>
                            <TableCell>
                              <HourPill status={h.status} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Panel>
              </div>
            </div>
          )}
        </Loader>
      </PageBody>
    </>
  )
}
