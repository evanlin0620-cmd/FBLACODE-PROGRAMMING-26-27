import { topReason } from '@shared/recommendations'
import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, CircleCheck, Clock3, FileChartColumn, Search } from 'lucide-react'
import { useQuery } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { fmtDay, fmtHours, fmtMonth, fmtTime } from '@/lib/format'
import type { LoggableShift, ShiftNeed } from '@shared/types'
import { Desk, Row, Item, Mark, Person, Empty, Section, Gauge } from './ui'
import { Review } from './people'
import { LogForm } from './volunteer'
import { Fill, ShiftDetail, Suggestions, Team, When } from './shifts'

function Log({ shift, reload }: { shift: LoggableShift; reload: () => Promise<void> }) {
  return <>
    <h2>{shift.title}</h2>
    <div className="wb-kicker"><Mark type={shift.type}/>{shift.type}</div>
    <div className="wb-facts"><p><CalendarDays/>{fmtDay(shift.startAt)}, {fmtTime(shift.startAt)}</p></div>
    <Section title="Log hours"><LogForm shift={shift} done={() => void reload()}/></Section>
  </>
}

export function Home() {
  const q = useQuery('dashboard.volunteer')
  const user = useUser()
  const [id, setId] = useState<number>()
  const d = q.data
  if (!d) return <Empty>{q.error?.message || 'Loading…'}</Empty>
  const selected = [ ...d.toLog.map(a => a.activityId), ...d.upcoming.map(a => a.id), ...d.recommendations.map(r => r.activity.id) ]
  const active = id && selected.includes(id) ? id : selected[0]
  const log = d.toLog.find(a => a.activityId === active)
  const match = d.recommendations.find(r => r.activity.id === active)
  const shift = match?.activity || d.upcoming.find(a => a.id === active)
  const cols = 'minmax(0,1fr) 140px 108px'
  return <Desk title={'Hi, ' + user.fullName.split(' ')[0]} sub={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} actions={<Link className="wb-btn" to="/activities"><Search size={15}/>Find activities</Link>}
    detail={log ? <Log key={log.activityId} shift={log} reload={q.reload}/> : shift ? <ShiftDetail key={shift.id} a={shift} match={match} reload={q.reload}/> : null}>
    <div className="wb-progress">
      <div><span className="wb-caption">Approved hours</span><div className="wb-number">{fmtHours(d.approvedHours)} <small>of {d.hourGoal}</small></div></div>
      <div className="flex-1 min-w-0"><Gauge value={d.approvedHours} max={d.hourGoal} pending={d.pendingHours}/>
        <div className="wb-line wb-caption justify-between mt-2"><span>{d.pendingHours > 0 ? fmtHours(d.pendingHours) + ' h waiting for approval' : 'Each block is one approved hour'}</span>
          {d.hourGoal > d.approvedHours ? <span>{fmtHours(d.hourGoal - d.approvedHours)} h to goal</span> : <Link to="/certificate">Get certificate</Link>}</div>
      </div>
    </div>
    <div className="wb-scroll">
      {d.toLog.length > 0 && <><div className="wb-group">Hours to log <span>{d.toLog.length}</span></div>
        {d.toLog.map(a => <Row key={a.activityId} cols={cols} active={active === a.activityId} select={() => setId(a.activityId)}>
          <Item title={a.title} sub={a.type}><Mark type={a.type}/></Item><When stamp={a.startAt}/><span className="wb-line wb-warn"><Clock3 size={15}/>Log hours</span>
        </Row>)}</>}
      <div className="wb-group">My next shifts <span>{d.upcoming.length}</span></div>
      {!d.upcoming.length && <p className="p-4 wb-caption">No upcoming shifts yet. Pick one from Find activities.</p>}
      {d.upcoming.map(a => <Row key={a.id} cols={cols} active={active === a.id} select={() => setId(a.id)}>
        <Item title={a.title} sub={a.location}><Mark type={a.type}/></Item><When stamp={a.startAt} until/>
        {a.mySignup === 'confirmed' ? <span className="wb-line wb-good"><CircleCheck size={15}/>Confirmed</span> : <span className="wb-warn">Waitlist #{a.myWaitlistPosition}</span>}
      </Row>)}
      {!!d.recommendations.length && <div className="wb-group">Suggested for me <span>{d.recommendations.length}</span></div>}
      {d.recommendations.map(r => { const a = r.activity; return <Row key={a.id} cols={cols} active={active === a.id} select={() => setId(a.id)}>
        <Item title={a.title} sub={topReason(r)}><Mark type={a.type}/></Item><When stamp={a.startAt}/><span className="wb-score">Suggested</span>
      </Row> })}
    </div>
  </Desk>
}

function Staffing({ a }: { a: ShiftNeed }) {
  return <>
    <h2>{a.title}</h2>
    <div className="wb-kicker"><Mark type={a.type}/>{a.type}</div>
    <div className="wb-facts"><p><CalendarDays/>{fmtDay(a.startAt)}, {fmtTime(a.startAt)}</p></div>
    <Section title="Staffing" extra={a.confirmed + ' of ' + a.capacity + ' filled'}>
      <Gauge value={a.confirmed} max={a.capacity}/>
      <p className="mt-2">{a.missingSkills.length ? 'Still needed: ' + a.missingSkills.join(', ') : 'Less than half of the spots are filled.'}</p>
      <Link to={'/admin/activities/' + a.id} className="wb-btn wb-primary mt-4">Manage activity</Link>
    </Section>
    <Suggestions id={a.id}/>
    <Team id={a.id}/>
  </>
}

export function Impact() {
  const q = useQuery('dashboard.impact')
  const queue = useQuery('hours.forReview', 'pending')
  const { org } = useSession()
  const [id, setId] = useState<string>()
  const d = q.data
  if (!d) return <Empty>{q.error?.message || 'Loading…'}</Empty>
  const review = queue.data ?? []
  const entry = review.find(h => 'h' + h.id === id) ?? (id ? undefined : review[0])
  const active = entry ? undefined : d.needsPeople.find(a => 'a' + a.id === id) ?? d.needsPeople[0]
  // Deciding one opens the next waiting entry, or moves on to staffing when the queue is empty.
  const advance = async () => {
    const at = review.findIndex(h => h.id === entry?.id), next = review[at + 1] ?? review[at - 1]
    await Promise.all([queue.reload(), q.reload()])
    setId(next && 'h' + next.id)
  }
  const cols = 'minmax(0,1fr) 115px 100px'
  const top = Math.max(1, ...d.topActivities.map(t => t.hours))
  const high = Math.max(1, ...d.hoursByMonth.map(m => m.hours))
  return <Desk title="Impact" sub={org} actions={<Link className="wb-btn" to="/admin/reports"><FileChartColumn size={15}/>Reports</Link>}
    detail={entry ? <Review entry={entry} reload={advance} key={entry.id}/> : active ? <Staffing a={active} key={active.id}/> : <Empty>No shifts need volunteers right now.</Empty>}>
    <div className="wb-stats">
      <Link to="/admin/reports"><span>Approved hours</span><strong>{fmtHours(d.totalApprovedHours)}</strong></Link>
      <Link to="/admin/volunteers"><span>Volunteers</span><strong>{d.volunteerCount}</strong></Link>
      <Link to="/admin/activities"><span>Open spots</span><strong>{d.openSpots}</strong></Link>
      <Link to="/admin/approvals"><span>To review</span><strong>{d.pendingApprovals}</strong></Link>
    </div>
    <div className="wb-scroll">
      <div className="wb-group">Approved hours by month <span className="ml-auto">The pale bar is this month so far</span></div>
      <div className="wb-chart">{d.hoursByMonth.map(m => <div key={m.month}><strong>{fmtHours(m.hours)}</strong><div style={{ height: (m.hours / high * 60) + 'px' }}/><span>{fmtMonth(m.month)}</span></div>)}</div>
      {!!review.length && <div className="wb-group">Hours to review <span>{review.length}</span></div>}
      {review.slice(0, 5).map(h => <Row cols={cols} key={'h' + h.id} active={entry?.id === h.id} select={() => setId('h' + h.id)}>
        <Item title={h.volunteerName} sub={h.activityTitle}><Person name={h.volunteerName}/></Item><span className="wb-when">{fmtDay(h.date)}</span><strong>{fmtHours(h.hours)} h</strong>
      </Row>)}
      {review.length > 5 && <p className="px-[var(--wb-pad)] py-3"><Link className="wb-link" to="/admin/approvals">All {review.length} in Approvals</Link></p>}
      <div className="wb-group">Shifts that need people <span>{d.needsPeople.length}</span></div>
      {d.needsPeople.map(a => <Row cols={cols} key={a.id} active={active?.id === a.id} select={() => setId('a' + a.id)}>
        <Item title={a.title} sub={a.missingSkills.length ? 'Needs ' + a.missingSkills.join(', ') : a.type}><Mark type={a.type}/></Item>
        <When stamp={a.startAt}/><Fill {...a}/>
      </Row>)}
      {!d.needsPeople.length && <Empty>No shifts are short of people or skills.</Empty>}
      {!!d.topActivities.length && <><div className="wb-group">Most hours <span>approved, all time</span></div>
        <ul className="grid gap-2.5 px-[var(--wb-pad)] py-4">{d.topActivities.map(t => <li key={t.title} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_52px] items-center gap-4">
          <Item title={t.title} sub={t.type}><Mark type={t.type}/></Item><div className="h-2.5 rounded-full bg-track"><div className="h-full rounded-full bg-primary" style={{ width: t.hours / top * 100 + '%' }}/></div><strong className="text-right">{fmtHours(t.hours)} h</strong>
        </li>)}</ul></>}
    </div>
  </Desk>
}
