/** The volunteer directory, hours first, and one volunteer's record. */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Award, KeyRound, Search, UserPlus, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { FormField } from '@/components/form'
import { useLiveCheck, useMutation, useQuery, useSettled, useShowMore } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import { closedLabel, fmtCount, fmtDate, fmtHours, fmtRange, initials } from '@/lib/format'
import { addVolunteerSchema } from '@shared/schemas'
import { WEEKDAYS, type Activity, type HourStatus, type SignupStatus } from '@shared/types'
import { Masthead, Page, Row, Rows, Section, Panel, nameSize } from '@/components/kit'

/** Name, skills, shifts coming up, hours: the same four columns in the header and every row. */
const COLS = 'grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_5rem_5rem] items-center gap-x-4 px-5 max-md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_4rem_4rem] max-md:gap-x-3 min-[1200px]:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_8rem_8rem] min-[1200px]:gap-x-6'

const NOBODY = { fullName: '', email: '', phone: '', password: '' }

/** For someone who can't make their own account: the coordinator makes it, then reads out how to sign in. */
function AddVolunteer({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }): React.JSX.Element {
  const add = useMutation('volunteers.add')
  const [form, setForm] = useState(NOBODY)
  /** The email they sign in with, once the account exists. */
  const [added, setAdded] = useState<string | null>(null)
  const check = useLiveCheck(addVolunteerSchema, form, add.fieldErrors)
  const settled = useSettled(added ? 'done' : 'form') // Done lands where Add volunteer was
  const field = (k: keyof typeof NOBODY): React.ComponentProps<typeof Input> => ({
    autoComplete: 'off',
    value: form[k],
    onBlur: check.touch(k),
    onChange: (e) => {
      setForm({ ...form, [k]: e.target.value })
      add.clearField(k)
    }
  })
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const user = await add.run(form)
    if (!user) return
    setAdded(user.email)
    onAdded()
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !add.pending && onClose()}>
      <DialogContent
        aria-busy={add.pending}
        showCloseButton={!add.pending}
        // A stray click outside must not drop what was typed, or the password nobody has read yet.
        onInteractOutside={(e) => Object.values(form).some(Boolean) && e.preventDefault()}
      >
        {added ? (
          <>
            <DialogHeader>
              <DialogTitle className="[overflow-wrap:anywhere]">{form.fullName.trim()} is added</DialogTitle>
              <DialogDescription>
                Tell them how to sign in on this computer. The password isn’t shown again.
              </DialogDescription>
            </DialogHeader>
            <dl className="space-y-3 text-sm [overflow-wrap:anywhere]">
              <div>
                <dt className="text-text-2">Email</dt>
                <dd className="text-lg font-semibold">{added}</dd>
              </div>
              <div>
                <dt className="text-text-2">Temporary password</dt>
                <dd className="font-mono text-lg font-semibold">{form.password}</dd>
              </div>
            </dl>
            <p className="text-sm text-text-2">
              Next, they choose their own password in My account, and add their skills and free times in My profile, so you can match them to shifts.
            </p>
            <DialogFooter {...settled}>
              <Button autoFocus onClick={onClose}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Add a volunteer</DialogTitle>
              <DialogDescription>This makes their account. You tell them the password.</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} noValidate className="space-y-4">
              <FormField label="Full name" error={check.error('fullName')}>
                {(p) => <Input {...p} autoFocus {...field('fullName')} />}
              </FormField>
              {/* Side by side, so the form with every error still fits a 640px window. */}
              <div className="grid grid-cols-2 items-start gap-3">
                <FormField label="Email" error={check.error('email')}>
                  {(p) => <Input {...p} type="email" {...field('email')} />}
                </FormField>
                <FormField label="Phone (optional)" error={check.error('phone')}>
                  {(p) => <Input {...p} type="tel" {...field('phone')} />}
                </FormField>
              </div>
              <FormField
                label="Temporary password"
                error={check.error('password')}
                hint="At least 8 characters, with a letter and a number."
              >
                {/* Shown as typed: the coordinator has to read it out. */}
                {(p) => <Input {...p} spellCheck={false} {...field('password')} />}
              </FormField>
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" disabled={add.pending} onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" pending={add.pending}>
                  Add volunteer
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function VolunteerDirectory(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('any')
  const [adding, setAdding] = useState(false)
  const [round, setRound] = useState(0) // a fresh form each time the dialog opens
  const startAdding = (): void => {
    setRound((r) => r + 1)
    setAdding(true)
  }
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
        sub="Add someone yourself, or they can choose “Create an account” on the sign-in screen."
        actions={
          <>
          <div role="search" className="flex flex-wrap gap-2">
            <div className="relative w-56 max-lg:w-44">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
              <Input
                data-page-search
                aria-label="Search volunteers"
                className="h-10 rounded-full pr-4 pl-10"
                placeholder="Name or skill"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger aria-label="Filter by skill" className="h-10! rounded-full px-4 w-40 max-lg:w-36">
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
          <Button onClick={startAdding}>
            <UserPlus aria-hidden /> Add volunteer
          </Button>
          </>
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
              description="Add each person yourself with Add volunteer. Or log out and let them choose “Create an account” on this computer’s sign-in screen. They show up here right away."
            />
          ) : rows.length === 0 ? (
            <EmptyState icon={<UserX />} title="No volunteers match" description="Try another name or skill." />
          ) : (
            <>
              <Panel>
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
                      <p className="text-right text-2xl font-bold tracking-tight max-md:text-lg tabular-nums">
                        {fmtHours(v.approvedHours)}
                        <span className="sr-only"> hours approved</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </Panel>
              <ShowMore page={page} noun="volunteers" />
            </>
          )
        }
      </Loader>
      <AddVolunteer key={round} open={adding} onClose={() => setAdding(false)} onAdded={() => void list.reload()} />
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
        className="items-center"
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
      >
        {q.data && (
          <span className="flex items-center gap-4">
            <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full bg-card font-serif text-2xl font-normal tracking-normal text-text-2 ring-1 ring-input ring-offset-4 ring-offset-background">
              {initials(q.data.profile.fullName)}
            </span>
            <span className={nameSize(q.data.profile.fullName)}>{q.data.profile.fullName}</span>
          </span>
        )}
      </Masthead>
      <Loader query={q} skeleton="form">
        {({ profile, hours, signups, approvedHours }) => (
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] max-md:grid-cols-1 items-start gap-5">
            <div className="min-w-0">
              <p className="flex items-end gap-3">
                <span className="type-figure text-[5.5rem] tabular-nums">{fmtHours(approvedHours)}</span>
                <span className="text-sm font-semibold">
                  approved {approvedHours === 1 ? 'hour' : 'hours'}
                  <br />
                  of a {fmtHours(profile.hourGoal)}-hour goal
                </span>
              </p>
              <div
                className="mt-4 h-2.5 rounded-full bg-track"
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
                  <Rows>
                    {signups.map(({ activity: a, status }) => (
                      <Row
                        key={a.id}
                        type={a.type}
                        stamp={a.startAt}
                        title={a.title}
                        to={`/admin/activities/${a.id}`}
                        meta={`${fmtDate(a.startAt)}, ${fmtRange(a.startAt, a.endAt)}`}
                      >
                        <span className="font-semibold">{signupWord(a, status)}</span>
                      </Row>
                    ))}
                  </Rows>
                )}
              </Section>
              <Section title="Hour log">
                {hours.length === 0 ? (
                  <p className="text-base text-text-2">No hours logged yet.</p>
                ) : (
                  <Rows>
                    {hours.map((h) => (
                      <Row
                        key={h.id}
                        type={h.activityType}
                        stamp={h.date}
                        title={h.activityTitle}
                        meta={`${fmtDate(h.date)}, ${fmtHours(h.hours)} ${h.hours === 1 ? 'hour' : 'hours'}`}
                      >
                        <span className="font-semibold">{HOUR_WORD[h.status]}</span>
                      </Row>
                    ))}
                  </Rows>
                )}
              </Section>
            </div>
            <Panel className="min-w-0 p-6 max-lg:p-5">
              <h2 className="type-name">Profile</h2>
              <dl className="mt-4 space-y-4 text-sm [overflow-wrap:anywhere]">
                {(
                  [
                    ['Email', profile.email],
                    ['Phone', profile.phone || 'Not given'],
                    ...(profile.bio ? [['Bio', profile.bio]] : []),
                    ['Skills', profile.skills.map((s) => s.name).join(', ') || 'None listed'],
                    ['Interests', profile.interests.join(', ') || 'None listed']
                  ] as [string, string][]
                ).map(([term, text]) => (
                  <div key={term}>
                    <dt className="text-text-2">{term}</dt>
                    <dd className="text-base whitespace-pre-line">{text}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-text-2">Usually free</dt>
                  <dd className="text-base tabular-nums">
                    {profile.availability.length
                      ? profile.availability.map((b, i) => (
                          <span key={i} className="block">
                            {WEEKDAYS[b.weekday].slice(0, 3)} {fmtRange(`2000-01-01T${b.start}`, `2000-01-01T${b.end}`)}
                          </span>
                        ))
                      : 'Not given'}
                  </dd>
                </div>
              </dl>
              <div className="mt-6">
                <ResetPassword userId={id} name={profile.fullName} />
              </div>
            </Panel>
          </div>
        )}
      </Loader>
    </Page>
  )
}
