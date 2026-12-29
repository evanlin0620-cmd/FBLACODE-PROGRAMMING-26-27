import { topReason, timeWarning } from '@shared/recommendations'
import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, Check, CircleCheck, MapPin, Plus, Send, Users } from 'lucide-react'
import { toast } from 'sonner'
import { SignupButton } from '@/components/activity'
import { Slots } from '@/components/slots'
import { ShowMore } from '@/components/page'
import { When as Until } from '@/components/journey'
import { fmtDay, fmtRange, fmtTime, nowStamp, closedLabel, today } from '@/lib/format'
import { spotsLabel } from '../spots'
import { useQuery, useMutation, useShowMore } from '@/lib/hooks'
import { useUser } from '@/lib/session'
import { ACTIVITY_TYPES, type Activity, type ActivityType, type Recommendation } from '@shared/types'
import { MIN_MATCH, scoreActivity } from '@shared/recommendations'
import { toStamp } from '@shared/time'
import { Desk, Columns, Empty, Row, Find, Mark, Item, Section } from './ui'

export function Suggestions({ id }: { id: number }) {
  const list = useQuery('volunteers.suggest', id)
  const invite = useMutation('volunteers.invite')
  return <Section title="Suggested volunteers" extra={list.data?.length}>
    {list.error && <p role="alert">{list.error.message}</p>}
    {list.data?.length === 0 && <p className="wb-caption">No other volunteers match at 50% or higher.</p>}
    {list.data?.map(v => <div key={v.userId} className="wb-suggestion">
      <div><Link className="font-medium hover:underline" to={'/admin/volunteers/' + v.userId}>{v.fullName}</Link>
        <p className="wb-caption">{v.score}% match, {v.note}</p></div>
      {v.invited ? <span className="wb-good wb-line"><Check size={14}/>Invited</span> :
        <button className="wb-btn" aria-label={'Invite ' + v.fullName} disabled={invite.pending} onClick={async () => {
          if (await invite.run({ activityId: id, userId: v.userId }) !== undefined) {
            toast.success('Invited ' + v.fullName)
            void list.reload()
          }
        }}><Send size={13}/> Invite</button>}
    </div>)}
  </Section>
}

export function Team({ id }: { id: number }) {
  const roster = useQuery('activities.roster', id)
  const confirmed = roster.data?.filter(r => r.status === 'confirmed') || []
  if (!confirmed.length) return null
  return <Section title="Confirmed volunteers" extra={confirmed.length}>
    {confirmed.slice(0, 4).map(v => <Link key={v.userId} className="wb-line wb-link mt-2" to={'/admin/volunteers/' + v.userId}>
      {v.fullName}
    </Link>)}
    {confirmed.length > 4 && <Link className="wb-link" to={'/admin/activities/' + id}>See all {confirmed.length}</Link>}
  </Section>
}

export function Match({ match }: { match: Recommendation }) {
  const a = match.activity
  const late = timeWarning(match)
  return <Section title="How it fits you">
    <p>{topReason(match)}.</p>
    {late && <p className="wb-caption mt-1">Check the time: {late.charAt(0).toLowerCase() + late.slice(1)}.</p>}
    {a.confirmed >= a.capacity && <p className="wb-warn mt-3">Full right now, so you’d join the waitlist.</p>}
  </Section>
}

export function ShiftDetail({ a, reload, match, admin = false }: {
  a: Activity; reload: () => Promise<unknown>; match?: Recommendation; admin?: boolean
}) {
  const closed = closedLabel(a)
  const full = a.confirmed >= a.capacity
  const signed = a.mySignup === 'confirmed' || a.mySignup === 'waitlisted'
  const path = (admin ? '/admin' : '') + '/activities/' + a.id
  return <>
    <h2>{a.title}</h2>
    <div className="wb-kicker"><Mark type={a.type}/>{a.type}</div>
    <div className="wb-facts">
      <p><CalendarDays/>{fmtDay(a.startAt)}, {fmtRange(a.startAt, a.endAt)}</p>
      <p><MapPin/>{a.location}</p>
      <p><Users/>{spotsLabel(a, !!closed)}</p>
      {signed && <p className="wb-good"><CircleCheck/>{a.mySignup === 'confirmed' ? 'You’re confirmed' : 'Waitlist position ' + a.myWaitlistPosition}</p>}
    </div>
    <div className="wb-actions">
      {!admin && <SignupButton key={a.id} activity={a} onChange={reload}/>}
      <Link className={'wb-btn' + (admin ? ' wb-primary' : '')} to={path}>{admin ? 'Manage activity' : 'Full details'}</Link>
    </div>
    {admin && <Section title="Roster" extra={a.confirmed + ' of ' + a.capacity + ' filled'}>
      <div className="wb-line flex-wrap justify-between"><Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)}/><span className="wb-caption">{a.waitlisted} waiting</span></div>
      {!!a.skills.length && <p className="mt-3">Skills: {a.skills.map(s => s.name).join(', ')}</p>}
    </Section>}
    {!admin && match && !signed && <Match match={match}/>}
    {admin && !closed && !full && <Suggestions key={a.id} id={a.id} />}
    {admin && <Team id={a.id}/>}
    <Section title="About the shift"><p className="wb-copy">{a.description}</p>
      {!admin && !!a.skills.length && <p className="mt-2">Skills: {a.skills.map(s => s.name).join(', ')}</p>}
    </Section>
  </>
}

export function When({ stamp, until = false }: { stamp: string; until?: boolean }) {
  return <span className="wb-when">{fmtDay(stamp)}<span className="wb-caption block">{fmtTime(stamp)}{until && <>, <Until stamp={stamp}/></>}</span></span>
}

export function Fill({ confirmed, capacity }: { confirmed: number; capacity: number }) {
  return <span className="wb-fill"><span>{confirmed} / {capacity}{confirmed >= capacity && <span className="wb-caption"> Full</span>}</span>
    <Slots filled={confirmed} total={capacity} label={confirmed + ' of ' + capacity + ' filled'}/></span>
}

export function Activities() {
  return useUser().role === 'admin' ? <Catalog admin/> : <VolunteerCatalog/>
}
function VolunteerCatalog() {
  const profile = useQuery('profile.get')
  return <Catalog admin={false} profile={profile.data}/>
}
function Catalog({ admin, profile }: { admin: boolean; profile?: import('@shared/types').Profile }) {
  const [q, setQ] = useState('')
  const [type, setType] = useState<ActivityType | ''>('')
  const [filter, setFilter] = useState(admin ? '' : 'best')
  const [days, setDays] = useState('')
  const [skill, setSkill] = useState('')
  const [id, setId] = useState<number>()
  const skills = useQuery('skills.list')
  const list = useQuery('activities.list', {
    q, type: type || undefined, includePast: filter === 'past', skillId: Number(skill) || undefined,
    ...(days && filter !== 'past' && { from: today(), to: toStamp(new Date(Date.now() + Number(days) * 86_400_000)).slice(0, 10) })
  })
  const narrowed = !!(q || type || days || skill)
  const clear = () => { setQ(''); setType(''); setDays(''); setSkill('') }
  const data = (list.data || []).filter(a => {
    if (filter === 'past') return a.endAt < nowStamp()
    if (filter === 'open') return !closedLabel(a) && a.confirmed < a.capacity
    if (filter === 'full') return !closedLabel(a) && a.confirmed >= a.capacity
    return true
  }).map(a => ({ a, match: !admin && profile ? scoreActivity(a, profile) : undefined }))
  if (filter === 'best') data.sort((l, r) => Number(!!l.a.mySignup) - Number(!!r.a.mySignup) || (r.match?.score || 0) - (l.match?.score || 0))
  if (filter === 'spots') data.sort((l, r) => (r.a.capacity - r.a.confirmed) - (l.a.capacity - l.a.confirmed))
  const page = useShowMore(data, [q, type, days, skill, filter])
  const selected = data.find(x => x.a.id === id) ?? data[0]
  const cols = 'minmax(0, 1fr) 108px 100px 84px'
  return <Desk title={admin ? 'Activities' : 'Find activities'} count={data.length}
    actions={admin && <Link to="/admin/activities/new" className="wb-btn wb-primary"><Plus size={15}/>New activity</Link>}
    detail={selected ? <ShiftDetail key={selected.a.id} a={selected.a} match={selected.match} admin={admin} reload={list.reload}/> : null}>
    <div className="wb-bar wb-filters">
      <Find value={q} set={setQ} label="Search activities or places"/>
      <select className="wb-field" aria-label="Activity type" value={type} onChange={e => setType(e.target.value as ActivityType | '')}><option value="">All types</option>{ACTIVITY_TYPES.map(t => <option key={t}>{t}</option>)}</select>
      <select className="wb-field" aria-label="Date" value={days} disabled={filter === 'past'} onChange={e => setDays(e.target.value)}><option value="">Any date</option><option value="7">Next 7 days</option><option value="30">Next 30 days</option></select>
      <select className="wb-field" aria-label="Skill" value={skill} onChange={e => setSkill(e.target.value)}><option value="">Any skill</option>{skills.data?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <select className="wb-field" aria-label="View" value={filter} onChange={e => { setId(undefined); setFilter(e.target.value) }}>
        {!admin && <option value="best">Suggested first</option>}<option value="">Soonest first</option><option value="spots">Most spots left</option><option value="open">Only with spots</option><option value="full">Only full</option>{admin && <option value="past">Past shifts</option>}
      </select>
    </div>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Activity</span><span>Starts</span><span>Filled</span><span>{admin ? 'Status' : 'For you'}</span></Columns>
      {page.shown.map(({ a, match }) => <Row cols={cols} key={a.id} active={selected?.a.id === a.id} select={() => setId(a.id)}>
        <Item title={a.title} sub={a.location}><Mark type={a.type}/></Item><When stamp={a.startAt}/><Fill {...a}/>
        {admin ? <span className={closedLabel(a) || a.confirmed >= a.capacity ? 'wb-caption' : 'wb-good'}>{closedLabel(a) || (a.confirmed >= a.capacity ? a.waitlisted + ' waiting' : 'Open')}</span> :
          a.mySignup ? <span className="wb-good text-xs">{a.mySignup === 'confirmed' ? 'Confirmed' : 'Waitlisted'}</span> :
          <span className={match && match.score >= MIN_MATCH ? 'wb-score' : 'wb-caption'}>{match && match.score >= MIN_MATCH ? 'Suggested' : '—'}</span>}
      </Row>)}
      <ShowMore page={page} noun="shifts"/>
      {!data.length && <Empty>{list.error?.message || (list.loading ? 'Loading…' : narrowed ? 'No activities match these filters.' : 'No activities here right now.')}
        {narrowed && !list.loading && <button type="button" className="wb-btn" onClick={clear}>Clear filters</button>}</Empty>}
    </div>
  </Desk>
}
