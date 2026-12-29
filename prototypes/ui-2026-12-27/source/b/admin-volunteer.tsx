import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Award, KeyRound, Mail, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { FormField } from '@/components/form'
import { HourPill, SignupPill } from '@/components/status'
import { fmtDate, fmtDay, fmtHours, fmtRange } from '@/lib/format'
import { useMutation, useQuery } from '@/lib/hooks'
import { WEEKDAYS } from '@shared/types'
import { Columns, Desk, Empty, Gauge, Item, Mark, Person, Row, Section } from './ui'

function ResetPassword({ id, name }: { id: number; name: string }) {
  const reset = useMutation('volunteers.resetPassword')
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  function show(next: boolean) {
    if (reset.pending) return
    setOpen(next)
    setPassword('')
    reset.clearField('password')
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (await reset.run({ userId: id, password }) === undefined) return
    setOpen(false)
    setPassword('')
    toast.success('New password set for ' + name + '.', {
      description: 'Tell them in person. They can change it in My account.'
    })
  }
  return <Dialog open={open} onOpenChange={show}>
    <DialogTrigger asChild><button className="wb-btn"><KeyRound size={15} />Reset password</button></DialogTrigger>
    <DialogContent aria-busy={reset.pending} showCloseButton={!reset.pending}>
      <DialogHeader>
        <DialogTitle className="wrap-anywhere">Set a new password for {name}?</DialogTitle>
        <DialogDescription>Their old password stops working. Make sure you’re giving it to the right person.</DialogDescription>
      </DialogHeader>
      <form className="wb-form" onSubmit={submit} noValidate>
        <FormField label="New password" hint="At least 8 characters, with a letter and a number." error={reset.fieldErrors.password}>{p =>
          <input {...p} autoFocus className="wb-field" autoComplete="off" spellCheck={false} value={password}
            onChange={e => { setPassword(e.target.value); reset.clearField('password') }} />
        }</FormField>
        <DialogFooter className="mt-3">
          <Button type="button" variant="outline" disabled={reset.pending} onClick={() => show(false)}>Keep the old one</Button>
          <Button type="submit" pending={reset.pending}>Set password</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}

export function VolunteerRecord() {
  const id = Number(useParams().id)
  return <Record id={id} key={id} />
}

function Record({ id }: { id: number }) {
  const q = useQuery('volunteers.get', id)
  const issue = useMutation('certificates.issue')
  const navigate = useNavigate()
  const [view, setView] = useState<'shifts' | 'hours'>()
  const [pickedShift, pickShift] = useState<number>()
  const [pickedHour, pickHour] = useState<number>()
  const profile = q.data?.profile
  const approved = q.data?.approvedHours ?? 0
  const shifts = q.data?.signups ?? []
  const hours = q.data?.hours ?? []
  const tab = view ?? (shifts.length || !hours.length ? 'shifts' : 'hours')
  const shift = shifts.find(s => s.activity.id === pickedShift) ?? shifts[0]
  const hour = hours.find(h => h.id === pickedHour) ?? hours[0]
  const picked = tab === 'shifts' ? shift && { id: shift.activity.id, title: shift.activity.title }
    : hour && { id: hour.activityId, title: hour.activityTitle }
  const cols = tab === 'shifts' ? 'minmax(0,1fr) 95px 112px' : 'minmax(0,1fr) 95px 44px 112px'
  return <Desk title={profile?.fullName ?? 'Volunteer'} actions={<>
    <Link className="wb-btn" to="/admin/volunteers"><ArrowLeft size={15} />All volunteers</Link>
    {profile && <Button className="wb-btn wb-primary" pending={issue.pending} onClick={async () => {
      const cert = await issue.run(id)
      if (cert) navigate('/admin/certificates/' + cert.code, { state: { volunteerId: id } })
    }}><Award size={16} />Issue certificate</Button>}
  </>} detail={profile ? <>
    <h2 className="sr-only">{profile.fullName}</h2>
    <div className="wb-kicker"><Person name={profile.fullName} />Volunteer profile</div>
    <div className="wb-facts mt-3">
      <p><Mail />{profile.email}</p>
      <p><Phone />{profile.phone || 'No phone given'}</p>
    </div>
    <ResetPassword id={id} name={profile.fullName} />
    <Section title="Approved hours" extra={fmtHours(approved) + ' of ' + fmtHours(profile.hourGoal) + ' h'}>
      <Gauge value={approved} max={profile.hourGoal} />
    </Section>
    {picked && <Section title="Selected activity">
      <Link className="wb-link inline-flex items-center gap-2" to={'/admin/activities/' + picked.id}>
        {picked.title}
      </Link>
      {tab === 'hours' && hour && (hour.note || hour.reviewNote) && <dl className="wb-copy mt-2">
        {hour.note && <><dt className="wb-caption">Volunteer note</dt><dd>{hour.note}</dd></>}
        {hour.reviewNote && <><dt className="wb-caption">Review note</dt><dd>{hour.reviewNote}</dd></>}
      </dl>}
    </Section>}
    {profile.bio && <Section title="Bio"><p className="wb-copy">{profile.bio}</p></Section>}
    <Section title="Skills"><div className="wb-line flex-wrap">{profile.skills.length
      ? profile.skills.map(s => <span className="wb-tag" key={s.id}>{s.name}</span>) : 'None listed'}</div></Section>
    <Section title="Interests"><div className="wb-line flex-wrap">{profile.interests.length
      ? profile.interests.map(s => <span className="wb-tag" key={s}>{s}</span>) : 'None listed'}</div></Section>
    <Section title="Usually free">{profile.availability.length
      ? profile.availability.map((b, i) => <p key={i} className="wb-line flex-wrap justify-between pb-1">
        {WEEKDAYS[b.weekday]} <span>{fmtRange('2000-01-01T' + b.start, '2000-01-01T' + b.end)}</span>
      </p>) : 'Not given'}</Section>
  </> : <Empty>{q.error?.message ?? 'Loading…'}</Empty>}>
    {profile && <>
      <div className="wb-bar" aria-label="Volunteer activity">
        <button className="wb-btn" aria-pressed={tab === 'shifts'} onClick={() => setView('shifts')}>Shifts ({shifts.length})</button>
        <button className="wb-btn" aria-pressed={tab === 'hours'} onClick={() => setView('hours')}>Hour log ({hours.length})</button>
      </div>
      <div className="wb-scroll" key={tab}>
        <Columns cols={cols}><span>Activity</span><span>Date</span>{tab === 'hours' && <span>Hours</span>}<span>Status</span></Columns>
        {tab === 'shifts' ? shifts.map(({ activity, status }) => <Row key={activity.id} cols={cols}
          active={activity.id === shift?.activity.id} select={() => pickShift(activity.id)}>
          <Item title={activity.title} sub={activity.type}><Mark type={activity.type} /></Item>
          <span className="wb-caption">{fmtDay(activity.startAt)}</span>
          <span><SignupPill status={status} activity={activity} /></span>
        </Row>) : hours.map(h => <Row key={h.id} cols={cols} active={h.id === hour?.id} select={() => pickHour(h.id)}>
          <Item title={h.activityTitle} sub={h.activityType}><Mark type={h.activityType} /></Item>
          <span className="wb-caption">{fmtDate(h.date)}</span><strong>{fmtHours(h.hours)}</strong>
          <span><HourPill status={h.status} /></span>
        </Row>)}
        {tab === 'shifts' && !shifts.length && <Empty>No shifts yet.</Empty>}
        {tab === 'hours' && !hours.length && <Empty>No hours logged yet.</Empty>}
      </div>
    </>}
  </Desk>
}
