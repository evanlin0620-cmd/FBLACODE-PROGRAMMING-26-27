import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, Award, CalendarDays, Check, Clock, Download, MapPin, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CertificateView } from '@/components/certificate-view'
import { FormField, numberValue } from '@/components/form'
import { WhoIsGoing } from '@/components/journey'
import { ShowMore } from '@/components/page'
import { HourPill, SignupPill } from '@/components/status'
import { UnsavedChanges } from '@/components/unsaved'
import { TYPE_STYLE, typeInk } from '@/lib/activity-style'
import { closedLabel, fmtDate, fmtDay, fmtHours, fmtRange, hoursText, initials } from '@/lib/format'
import { spotsLabel } from '../spots'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { logHoursSchema } from '@shared/schemas'
import {
  ACTIVITY_TYPES, WEEKDAYS, type Activity, type AvailabilityBlock, type Certificate, type HourLog,
  type LoggableShift, type Profile, type Skill, type VolunteerDashboard
} from '@shared/types'
import { scoreActivity } from '@shared/recommendations'
import { Match } from './shifts'
import { Columns, Desk, Empty, Gauge, Item, Mark, Row, Section } from './ui'
import './volunteer.css'

const Body = ({ children, className }: { children: React.ReactNode; className?: string }) =>
  <div className={cn('wb-scroll wb-body px-[var(--wb-pad)]', className)}>{children}</div>

function WaitNote({ a }: { a: Activity }) {
  if (a.mySignup !== 'waitlisted' || closedLabel(a)) return null
  return <p className="wb-caption mt-3">You’re #{a.myWaitlistPosition} in line. If someone cancels, you move up automatically and we’ll notify you.</p>
}

function ActivityPage() {
  const q = useQuery('activities.get', Number(useParams().id))
  const profile = useQuery('profile.get')
  const a = q.error ? undefined : q.data
  const back = <Link className="wb-btn" to="/activities"><ArrowLeft size={15}/>All activities</Link>
  if (!a) return <Desk title="Activity" actions={back}><Empty>{q.error?.message || 'Loading…'}</Empty></Desk>
  return <Desk title={a.title} actions={back} detail={<>
    <h2>{fmtDay(a.startAt)}</h2>
    <div className="wb-kicker"><Mark type={a.type}/>{a.type}</div>
    <div className="wb-facts">
      <p><Clock/>{fmtRange(a.startAt, a.endAt)}</p>
      <p><MapPin/>{a.location}</p>
      <p><Users/>{spotsLabel(a, !!closedLabel(a))}</p>
    </div>
    {a.myPlan && <p className="mb-4"><span className="wb-caption">Your plan:</span> {a.myPlan}</p>}
    <div className="wb-actions">
      {a.mySignup && <SignupPill status={a.mySignup} position={a.myWaitlistPosition}/>}
      <SignupButton key={a.id} activity={a} onChange={q.reload}/>
      {/* Only a held spot goes on the calendar; on the waitlist it would read as a reservation. */}
      {a.mySignup === 'confirmed' && <CalendarButton activityId={a.id} size="default"/>}
    </div>
    <WaitNote a={a}/>
  </>}>
    <Body>
      <Section title="About this shift"><p className="wb-copy max-w-[68ch] [overflow-wrap:anywhere]">{a.description}</p></Section>
      {!!a.skills.length && <Section title="Skills that help">
        <ul className="flex flex-wrap gap-2">{a.skills.map(s => <li key={s.id} className="wb-tag">{s.name}</li>)}</ul>
      </Section>}
      <div className="wb-section"><WhoIsGoing a={a}/></div>
      {!a.mySignup && !closedLabel(a) && profile.data && <Match match={scoreActivity(a, profile.data)}/>}
    </Body>
  </Desk>
}

function Shifts() {
  const q = useQuery('signups.mine')
  const [id, setId] = useState<number>()
  const list = q.data || []
  const active = list.find(a => a.id === id) ?? list[0]
  const more = <Link className="wb-btn" to="/activities"><Plus size={15}/>Find more</Link>
  const cols = 'minmax(0,1fr) 132px 100px'
  if (!active) return <Desk title="My shifts" actions={more}>
    <Empty>{q.error?.message || (q.loading ? 'Loading…' : <>
      <strong>You have no upcoming shifts</strong>Browse activities to find one that fits your schedule.
      <Link className="wb-btn wb-primary" to="/activities">Find activities</Link>
    </>)}</Empty>
  </Desk>
  return <Desk title="My shifts" count={list.length} actions={more} detail={<>
    <h2>{active.title}</h2>
    <div className="wb-kicker"><Mark type={active.type}/>{active.type}</div>
    <div className="wb-facts">
      <p><CalendarDays/>{fmtDay(active.startAt)}, {fmtRange(active.startAt, active.endAt)}</p>
      <p><MapPin/>{active.location}</p>
    </div>
    {active.myPlan && <p className="mb-4"><span className="wb-caption">Your plan:</span> {active.myPlan}</p>}
    <div className="wb-actions">
      <CalendarButton key={active.id} activityId={active.id} size="default"/>
      {/* All stay mounted, so a cancel's Undo survives selecting another row. */}
      {list.map(a => <span key={a.id} hidden={a.id !== active.id}><SignupButton activity={a} onChange={q.reload}/></span>)}
      <Link className="wb-btn" to={'/activities/' + active.id}>Full details</Link>
    </div>
    <WaitNote a={active}/>
    <p className="wb-caption mt-3">You can cancel any time before a shift starts.</p>
    <Section title="About the shift"><p className="wb-copy">{active.description}</p></Section>
  </>}>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Activity</span><span>Starts</span><span>Your spot</span></Columns>
      {list.map(a => <Row key={a.id} cols={cols} active={a.id === active.id} select={() => setId(a.id)}>
        <Item title={a.title} sub={a.location}><Mark type={a.type}/></Item>
        <span className="wb-when">{fmtDay(a.startAt)}<span className="wb-caption block">{fmtRange(a.startAt, a.endAt)}</span></span>
        <span><SignupPill status={a.mySignup!} position={a.myWaitlistPosition}/></span>
      </Row>)}
    </div>
  </Desk>
}

export function LogForm({ shift, done }: { shift: LoggableShift; done: (id: number) => void }) {
  const log = useMutation('hours.log', { success: 'Hours sent for approval.' })
  const [hours, setHours] = useState(String(shift.maxHours))
  const [note, setNote] = useState('')
  const input = { activityId: shift.activityId, hours: numberValue(hours), note }
  // The backend checks the shift's length too; checking here says so while they type.
  const check = useLiveCheck(logHoursSchema, input, log.fieldErrors, {
    hours: input.hours > shift.maxHours ? `This shift was ${shift.maxHours} hours long, so you can log at most ${shift.maxHours}.` : undefined
  })
  async function submit(e: FormEvent) {
    e.preventDefault()
    check.touchAll()
    const r = await log.run(input)
    if (r) done(r.id)
  }
  return <form className="wb-form" onSubmit={submit} noValidate>
    {check.error('activityId') && <p role="alert">{check.error('activityId')}</p>}
    <FormField label="Hours worked" error={check.error('hours')} hint={`This shift was ${shift.maxHours} hours. Use quarter hours, like 2.5.`}>
      {p => <input {...p} className="wb-field !w-32" type="number" inputMode="decimal" min={0.25} max={shift.maxHours} step={0.25}
        value={hours} onBlur={check.touch('hours')} onChange={e => { setHours(e.target.value); log.clearField('hours') }}/>}
    </FormField>
    <FormField label="Note (optional)" error={check.error('note')}>
      {p => <textarea {...p} className="wb-field" rows={3} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Anything the coordinator should know"/>}
    </FormField>
    <button className="wb-btn wb-primary justify-self-start" disabled={log.pending}>Send for approval</button>
  </form>
}

function EntryDetail({ h, sent }: { h: HourLog; sent: boolean }) {
  return <>
    <h2>{h.activityTitle}</h2>
    <div className="wb-kicker"><Mark type={h.activityType}/>{h.activityType}</div>
    <div className="wb-facts">
      <p><CalendarDays/>{fmtDate(h.date)}</p>
      <p><Clock/>{hoursText(h.hours)}</p>
    </div>
    <HourPill status={h.status}/>
    {sent && <p className="wb-good mt-3" role="status">Sent {fmtHours(h.hours)} h for {h.activityTitle}. It counts once a coordinator approves it.</p>}
    {h.reviewNote && <Section title={h.status === 'rejected' ? 'Reason' : 'Review note'}><p className="wb-copy">{h.reviewNote}</p></Section>}
    <Section title="Your note"><p className="wb-copy">{h.note || 'No note added.'}</p></Section>
    <Link className="wb-line wb-link mt-6" to={'/activities/' + h.activityId}>View activity</Link>
  </>
}

function Hours() {
  const q = useQuery('hours.mine')
  const shifts = useQuery('hours.loggable')
  // "Log hours" elsewhere links here with ?shift=<id>, so that shift is already picked.
  const [params] = useSearchParams()
  const [sel, setSel] = useState(params.has('shift') ? 's' + params.get('shift') : '')
  const [fresh, setFresh] = useState<number>()
  const page = useShowMore(q.data)
  const logs = q.data || []
  const open = shifts.data || []
  const picked = logs.find(h => 'h' + h.id === sel)
  const shift = open.find(s => 's' + s.activityId === sel) ?? (picked ? undefined : open[0])
  const entry = shift ? undefined : picked ?? logs[0]
  const total = (status: HourLog['status']) => logs.filter(h => h.status === status).reduce((n, h) => n + h.hours, 0)
  const approved = total('approved')
  const cols = 'minmax(0,1fr) 100px 48px 108px'
  async function done(id: number) {
    await Promise.all([q.reload(), shifts.reload()])
    setFresh(id)
    setSel('h' + id)
  }
  return <Desk title="My hours"
    actions={<Link className={cn('wb-btn', shifts.data?.length === 0 && approved > 0 && 'wb-primary')} to="/certificate"><Award size={15}/>Get my certificate</Link>}
    detail={shift ? <div key={shift.activityId}>
      <h2>{shift.title}</h2>
      <div className="wb-kicker"><Mark type={shift.type}/>{shift.type}</div>
      <div className="wb-facts"><p><CalendarDays/>{fmtDay(shift.startAt)}</p></div>
      <Section title="Log hours"><LogForm shift={shift} done={done}/></Section>
    </div> : entry ? <EntryDetail key={entry.id} h={entry} sent={entry.id === fresh}/> : null}>
    <div className="wb-line px-[var(--wb-pad)] pb-4 items-baseline">
      <span className="wb-number">{fmtHours(approved)} <small>approved hours</small></span>
      {total('pending') > 0 && <span className="wb-warn ml-3">{fmtHours(total('pending'))} h waiting</span>}
    </div>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Activity</span><span>Date</span><span>Hours</span><span>Status</span></Columns>
      <h2 className="wb-group">Ready to log <span>{open.length}</span></h2>
      {open.map(s => <Row key={s.activityId} cols={cols} active={shift?.activityId === s.activityId} select={() => setSel('s' + s.activityId)}>
        <Item title={s.title} sub={s.type}><Mark type={s.type}/></Item>
        <span className="wb-caption">{fmtDate(s.startAt)}</span><span>{fmtHours(s.maxHours)}</span><span className="wb-warn">Log hours</span>
      </Row>)}
      {!open.length && <p className="wb-caption px-[var(--wb-pad)] py-4">{shifts.error?.message || (shifts.loading ? 'Loading…' :
        'No finished shifts are waiting for hours. After a shift you were confirmed for ends, it shows up here.')}</p>}
      <h2 className="wb-group">History <span>{logs.length}</span></h2>
      {page.shown.map(h => <Row key={h.id} cols={cols} active={entry?.id === h.id} select={() => setSel('h' + h.id)}>
        <Item title={h.activityTitle} sub={h.status === 'rejected' && h.reviewNote ? 'Reason: ' + h.reviewNote : h.activityType}><Mark type={h.activityType}/></Item>
        <span className="wb-caption">{fmtDate(h.date)}</span><strong>{fmtHours(h.hours)}</strong><span><HourPill status={h.status}/></span>
      </Row>)}
      <ShowMore page={page} noun="entries"/>
      {!logs.length && <Empty>{q.error?.message || (q.loading ? 'Loading…' : 'No hours logged yet. Your logged hours and their status will appear here.')}</Empty>}
    </div>
  </Desk>
}

function CertificatePage() {
  const issue = useMutation('certificates.issue')
  const save = useMutation('reports.savePdf')
  const logs = useQuery('hours.mine')
  const [cert, setCert] = useState<Certificate | null>(null)
  const rows = (logs.data || []).filter(h => h.status === 'approved')
  const waiting = (logs.data || []).filter(h => h.status === 'pending').reduce((n, h) => n + h.hours, 0)
  const total = cert?.totalHours ?? rows.reduce((n, h) => n + h.hours, 0)
  async function savePdf() {
    const r = await save.run({ suggestedName: `certificate-${cert!.volunteerName}-${cert!.code}` })
    if (r?.saved) toast.success('Certificate saved as a PDF.')
  }
  return <Desk title="Certificates" actions={<Link className="wb-btn" to="/hours"><ArrowLeft size={15}/>My hours</Link>} detail={<>
    <h2>{cert ? 'Your certificate is ready' : 'Create your certificate'}</h2>
    <div className="wb-kicker"><Award size={18}/>Community service certificate</div>
    <p className="wb-number">{fmtHours(total)} <small>approved hours</small></p>
    <p className="wb-copy mt-3 mb-5">{cert ? 'Save it as a PDF. Anyone can ask us to confirm its code.'
      : 'It lists every shift with approved hours, with a code we can verify. Pending hours aren’t included until they’re approved.'}</p>
    {!cert && waiting > 0 && <p className="wb-warn mb-4">{fmtHours(waiting)} h still waiting for approval.</p>}
    {cert ? <>
      <button className="wb-btn wb-primary" onClick={savePdf} disabled={save.pending}><Download size={15}/>Save as PDF</button>
      <Section title="Verification code"><p className="font-mono text-lg font-semibold tracking-widest">{cert.code}</p></Section>
    </> : <button className="wb-btn wb-primary" disabled={issue.pending} onClick={async () => {
      const c = await issue.run(undefined)
      if (c) setCert(c)
    }}>Create certificate</button>}
  </>}>
    {cert ? <Body className="wb-cert">
      {/* The certificate prints top to bottom the moment it's created. */}
      <div className="wipe animate-reveal mx-auto max-w-[760px] overflow-clip print:animate-none"><CertificateView cert={cert} className="ink"/></div>
    </Body> : <>
      <div className="wb-scroll">
        <Columns cols="minmax(0,1fr) 120px 60px"><span>What will be on it</span><span>Date</span><span>Hours</span></Columns>
        <ul>{rows.map(h => <li key={h.id} className="grid min-h-[52px] items-center gap-3.5 border-b px-[var(--wb-pad)] py-2" style={{ gridTemplateColumns: 'minmax(0,1fr) 120px 60px' }}>
          <Item title={h.activityTitle}><Mark type={h.activityType}/></Item><span className="wb-caption">{fmtDate(h.date)}</span><strong>{fmtHours(h.hours)}</strong>
        </li>)}</ul>
        {!rows.length && <Empty>{logs.error?.message || (logs.loading ? 'Loading…' : 'No approved hours yet.')}</Empty>}
      </div>
    </>}
  </Desk>
}

/** An earned title from real approved hours, never an invented one. */
function milestone(approved: number, goal: number) {
  if (approved >= goal) return 'Hour goal reached'
  if (approved >= 25) return '25-hour volunteer'
  if (approved >= 10) return '10-hour volunteer'
  return approved > 0 ? 'First hours logged' : 'New volunteer'
}

const WEEK = [1, 2, 3, 4, 5, 6, 0]
/** Where a time falls between 6 AM and 10 PM, in percent. */
const pos = (t: string) => Math.min(100, Math.max(0, (Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) - 360) / 9.6))

function WeekMap({ blocks }: { blocks: AvailabilityBlock[] }) {
  return <figure aria-hidden>
    {WEEK.map(d => <div key={d} className="wb-line py-1">
      <span className="wb-caption w-8">{WEEKDAYS[d]!.slice(0, 3)}</span>
      <div className="relative h-2.5 flex-1 rounded-full bg-track">
        {blocks.filter(b => b.weekday === d && pos(b.end) > pos(b.start)).map((b, i) =>
          <span key={i} className="absolute inset-y-0 rounded-full bg-primary" style={{ left: pos(b.start) + '%', width: pos(b.end) - pos(b.start) + '%' }}/>)}
      </div>
    </div>)}
    <div className="wb-caption ml-10 flex justify-between"><span>6 AM</span><span>2 PM</span><span>10 PM</span></div>
  </figure>
}

/** What the form holds, from a saved profile. */
const fields = (p: Profile) => ({
  fullName: p.fullName, phone: p.phone, bio: p.bio, hourGoal: String(p.hourGoal),
  interests: p.interests, skillIds: p.skills.map(s => s.id), availability: p.availability
})
const snapshot = (f: ReturnType<typeof fields>) =>
  JSON.stringify({ ...f, interests: [...f.interests].sort(), skillIds: [...f.skillIds].sort() })

function ProfileForm({ profile, skills, dash, onSaved }: {
  profile: Profile; skills: Skill[]; dash: VolunteerDashboard; onSaved: (p: Profile) => void
}) {
  const save = useMutation('profile.update', { success: 'Profile saved.' })
  const [f, setF] = useState(() => fields(profile))
  const [saved, setSaved] = useState(() => snapshot(fields(profile)))
  const set = (patch: Partial<typeof f>) => setF(v => ({ ...v, ...patch }))
  const setBlocks = (availability: AvailabilityBlock[]) => { set({ availability }); save.clearField('availability') }
  const setBlock = (i: number, patch: Partial<AvailabilityBlock>) => setBlocks(f.availability.map((b, j) => j === i ? { ...b, ...patch } : b))
  const toggle = <T,>(list: T[], v: T) => list.includes(v) ? list.filter(x => x !== v) : [...list, v]
  const e = save.fieldErrors
  async function submit(ev: FormEvent) {
    ev.preventDefault()
    const p = await save.run({ ...f, hourGoal: numberValue(f.hourGoal) })
    if (!p) return
    setF(fields(p))
    setSaved(snapshot(fields(p)))
    onSaved(p)
  }
  return <Desk title="My profile" actions={<button form="wb-profile" className="wb-btn wb-primary" disabled={save.pending}>Save profile</button>} detail={<>
    <span aria-hidden className="wb-avatar">{initials(profile.fullName)}</span>
    <h2>{f.fullName || profile.fullName}</h2>
    <div className="wb-facts"><p><Award/>{milestone(dash.approvedHours, dash.hourGoal)}</p></div>
    <p className="wb-caption">Changes apply to your recommendations as soon as you save.</p>
    <Section title="Toward your goal" extra={fmtHours(dash.approvedHours) + ' of ' + dash.hourGoal}>
      <Gauge value={dash.approvedHours} max={dash.hourGoal} pending={dash.pendingHours}/>
      <p className="wb-caption mt-2">{dash.pendingHours > 0 && fmtHours(dash.pendingHours) + ' h waiting for approval, '}{dash.upcoming.length} upcoming {dash.upcoming.length === 1 ? 'shift' : 'shifts'}</p>
    </Section>
    <Section title="Your week"><WeekMap blocks={f.availability}/></Section>
  </>}>
    <Body>
      <form id="wb-profile" onSubmit={submit} noValidate className="pb-6">
        <UnsavedChanges when={snapshot(f) !== saved}/>
        <Section title="What you like doing">
          <p className="wb-caption mb-3">Shifts of these types rank higher in your suggestions.</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2" role="group" aria-label="Interests">
            {ACTIVITY_TYPES.map(t => {
              const on = f.interests.includes(t), { Icon } = TYPE_STYLE[t]
              return <button key={t} type="button" className="wb-btn !justify-start" aria-pressed={on} onClick={() => set({ interests: toggle(f.interests, t) })}>
                <Icon size={16} style={{ color: typeInk(t) }}/>{t}{on && <Check size={15} className="ml-auto"/>}
              </button>
            })}
          </div>
        </Section>
        <Section title="Your skills">
          <p className="wb-caption mb-3">Coordinators search by these, and shifts that need them score higher.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Skills">
            {skills.map(s => {
              const on = f.skillIds.includes(s.id), Icon = on ? Check : Plus
              return <button key={s.id} type="button" className="wb-btn" aria-pressed={on} onClick={() => set({ skillIds: toggle(f.skillIds, s.id) })}><Icon size={14}/>{s.name}</button>
            })}
          </div>
          {e.skillIds && <p role="alert" className="mt-2 text-destructive">{e.skillIds}</p>}
        </Section>
        <Section title="When you’re free" extra={<button type="button" className="wb-btn" onClick={() => setBlocks([...f.availability, { weekday: 6, start: '09:00', end: '12:00' }])}><Plus size={14}/>Add time</button>}>
          <p className="wb-caption mb-3">The weekly times you can usually volunteer. Shifts inside them score up to 30 points.</p>
          {!f.availability.length && <p className="wb-caption">No times added yet. Add one so shifts can match your week.</p>}
          <ul className="grid gap-2">
            {f.availability.map((b, i) => {
              const error = e[`availability.${i}.end`] ?? e[`availability.${i}.start`]
              return <li key={i}>
                <div className="wb-line flex-wrap">
                  <select className="wb-field w-36" aria-label={`Day for time ${i + 1}`} value={b.weekday} onChange={ev => setBlock(i, { weekday: Number(ev.target.value) })}>
                    {WEEKDAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
                  </select>
                  <input type="time" className="wb-field" aria-label={`Start time ${i + 1}`} aria-invalid={!!error} value={b.start} onChange={ev => setBlock(i, { start: ev.target.value })}/>
                  <span className="wb-caption">to</span>
                  <input type="time" className="wb-field" aria-label={`End time ${i + 1}`} aria-invalid={!!error} value={b.end} onChange={ev => setBlock(i, { end: ev.target.value })}/>
                  <button type="button" className="wb-btn" aria-label={`Remove time ${i + 1}`} onClick={() => setBlocks(f.availability.filter((_, j) => j !== i))}><Trash2 size={15}/></button>
                </div>
                {error && <p role="alert" className="mt-1 text-destructive">{error}</p>}
              </li>
            })}
          </ul>
          {e.availability && <p role="alert" className="mt-2 text-destructive">{e.availability}</p>}
        </Section>
        <Section title="About you">
          <div className="wb-form !grid-cols-2">
            <FormField label="Full name" error={e.fullName}>
              {p => <input {...p} className="wb-field" autoComplete="name" value={f.fullName} onChange={ev => set({ fullName: ev.target.value })}/>}
            </FormField>
            <FormField label="Email" hint={<>Change it in <Link to="/account" className="underline underline-offset-4">My account</Link>.</>}>
              {p => <input {...p} className="wb-field opacity-70" readOnly disabled value={profile.email}/>}
            </FormField>
            <FormField label="Phone (optional)" error={e.phone}>
              {p => <input {...p} type="tel" className="wb-field" autoComplete="tel" placeholder="(555) 123-4567" value={f.phone} onChange={ev => set({ phone: ev.target.value })}/>}
            </FormField>
            <FormField label="Hour goal" error={e.hourGoal} hint="Shown on your dashboard and here.">
              {p => <input {...p} type="number" min={1} max={1000} className="wb-field !w-28" value={f.hourGoal} onChange={ev => set({ hourGoal: ev.target.value })}/>}
            </FormField>
            <div className="col-span-2">
              <FormField label="Short bio (optional)" error={e.bio}>
                {p => <textarea {...p} className="wb-field" rows={3} maxLength={500} value={f.bio} onChange={ev => set({ bio: ev.target.value })}/>}
              </FormField>
            </div>
          </div>
        </Section>
      </form>
    </Body>
  </Desk>
}

function ProfilePage() {
  const profile = useQuery('profile.get')
  const skills = useQuery('skills.list')
  const dash = useQuery('dashboard.volunteer')
  const { user, setUser } = useSession()
  if (!profile.data || !skills.data || !dash.data) {
    const error = profile.error ?? skills.error ?? dash.error
    return <Desk title="My profile"><Empty>{error?.message || 'Loading…'}</Empty></Desk>
  }
  return <ProfileForm profile={profile.data} skills={skills.data} dash={dash.data} onSaved={p => {
    if (user) setUser({ ...user, fullName: p.fullName }) // the top bar shows the new name at once
    dash.reload()
  }}/>
}

export const pages = {
  '/activities/:id': ActivityPage, '/shifts': Shifts, '/hours': Hours,
  '/certificate': CertificatePage, '/profile': ProfilePage
}
