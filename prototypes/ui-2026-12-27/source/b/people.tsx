import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, Check, Mail, Phone, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { fmtDate, fmtHours, fmtRange, hoursText } from '@/lib/format'
import { ShowMore } from '@/components/page'
import { useQuery, useMutation, useShowMore, refreshNavCounts } from '@/lib/hooks'
import { WEEKDAYS, type HourLog, type HourStatus, type VolunteerSummary } from '@shared/types'
import { fold } from '@shared/fold'
import { hoursBetween } from '@shared/time'
import { Desk, Columns, Empty, Row, Item, Mark, Person, Find, Section, Gauge } from './ui'

function RecordPane({ v }: { v: VolunteerSummary }) {
  const q = useQuery('volunteers.get', v.userId)
  const p = q.data?.profile
  return <>
    <Person name={v.fullName}/>
    <h2>{v.fullName}</h2>
    <div className="wb-facts"><p><Mail/>{v.email}</p>{p?.phone && <p><Phone/>{p.phone}</p>}</div>
    <Link className="wb-btn wb-primary" to={'/admin/volunteers/' + v.userId}>Full record</Link>
    {q.error && <p role="alert">{q.error.message}</p>}
    {p && <>
      <Section title="Approved hours" extra={fmtHours(v.approvedHours) + ' of ' + p.hourGoal}><Gauge value={v.approvedHours} max={p.hourGoal}/></Section>
      <Section title="Skills"><div className="wb-line flex-wrap">{v.skills.length ? v.skills.map(s => <span key={s} className="wb-tag">{s}</span>) : 'No skills listed'}</div></Section>
      <Section title="Availability">{p.availability.length ? p.availability.map((a, i) => <p className="wb-line justify-between mb-1" key={i}>
        {WEEKDAYS[a.weekday]}<span>{fmtRange('2000-01-01T' + a.start, '2000-01-01T' + a.end)}</span>
      </p>) : 'No times listed'}</Section>
      {!!p.interests.length && <Section title="Interests">{p.interests.join(', ')}</Section>}
    </>}
  </>
}

export function Directory() {
  const [q, setQ] = useState('')
  const [skill, setSkill] = useState('')
  const [id, setId] = useState<number>()
  const [sort, setSort] = useState('Name')
  const skills = useQuery('skills.list')
  const list = useQuery('volunteers.search', { q, skillId: Number(skill) || undefined })
  const people = [...list.data || []]
  if (sort === 'Hours') people.sort((a,b) => b.approvedHours - a.approvedHours)
  if (sort === 'Shifts') people.sort((a,b) => b.upcomingShifts - a.upcomingShifts)
  const active = people.find(v => v.userId === id) || people[0]
  const page = useShowMore(people, [q, skill, sort])
  const cols = 'minmax(0, 1.3fr) minmax(0, 1fr) 74px 60px'
  return <Desk title="Volunteers" count={people.length} detail={active ? <RecordPane v={active} key={active.userId}/> : null}>
    <div className="wb-bar"><Find value={q} set={setQ} label="Name, email or skill"/>
      <select className="wb-field" aria-label="Filter by skill" value={skill} onChange={e => setSkill(e.target.value)}><option value="">All skills</option>{skills.data?.map(s => <option value={s.id} key={s.id}>{s.name}</option>)}</select>
      <select className="wb-field" aria-label="Sort by" value={sort} onChange={e => { setSort(e.target.value); setId(undefined) }}>{['Name','Hours','Shifts'].map(s => <option value={s} key={s}>By {s.toLowerCase()}</option>)}</select>
    </div>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Volunteer</span><span>Skills</span><span>Upcoming</span><span>Hours</span></Columns>
      {page.shown.map(v => <Row key={v.userId} cols={cols} active={v.userId === active?.userId} select={() => setId(v.userId)}>
        <Item title={v.fullName} sub={v.email}><Person name={v.fullName}/></Item>
        <span className="truncate wb-caption" title={v.skills.join(', ')}>{v.skills.join(', ') || '—'}</span>
        <span title="Upcoming shifts">{v.upcomingShifts}</span><strong title="Approved hours">{fmtHours(v.approvedHours)}</strong>
      </Row>)}
      <ShowMore page={page} noun="volunteers"/>
      {!people.length && <Empty>{list.error?.message || (list.loading ? 'Loading…' : 'No volunteers match these filters.')}</Empty>}
    </div>
  </Desk>
}

const labels = { pending: 'Waiting', approved: 'Approved', rejected: 'Sent back' }
export function Review({ entry, reload }: { entry: HourLog; reload: () => Promise<void> }) {
  const review = useMutation('hours.review')
  const reopen = useMutation('hours.reopen')
  const [reason, setReason] = useState(false)
  const [note, setNote] = useState('')
  const pending = entry.status === 'pending'
  const { data: shift } = useQuery('activities.get', entry.activityId)
  const scheduled = shift && hoursBetween(shift.startAt, shift.endAt)
  async function decide(approve: boolean) {
    const result = pending ? await review.run({ ids: [entry.id], decision: approve ? 'approved' : 'rejected', note })
      : await reopen.run({ id: entry.id, note })
    if (result === undefined) return
    if (result && !result.updated) {
      toast.error('This entry has already been reviewed.')
      await reload()
      return
    }
    toast.success(approve ? 'Hours approved.' : pending ? 'Hours sent back.' : 'Returned to waiting.')
    refreshNavCounts()
    await reload()
    // The next entry's row takes focus, so A, A, A works down the queue.
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.wb-row[aria-pressed=true]')?.focus())
  }
  // A approves and S sends back, only while a row or this pane has focus.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => {
    keys.current = e => {
      const t = e.target as HTMLElement
      if (!pending || reason || review.pending || e.repeat || e.ctrlKey || e.metaKey || e.altKey || t.closest('input,textarea,select,dialog') || !t.closest('.wb-row,.wb-detail')) return
      if (e.key === 'a') { e.preventDefault(); void decide(true) }
      if (e.key === 's') { e.preventDefault(); setReason(true) }
    }
  })
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  return <>
    <h2>{hoursText(entry.hours)} logged</h2>
    <div className="wb-kicker"><Person name={entry.volunteerName}/>{entry.volunteerName}</div>
    <div className="wb-facts">
      <p><CalendarDays/>{fmtDate(entry.date)}{shift && ', ' + fmtRange(shift.startAt, shift.endAt)}</p>
      <Link className="wb-line wb-link" to={'/admin/activities/' + entry.activityId}>{entry.activityTitle}</Link>
    </div>
    {entry.status !== 'rejected' && <>
      {reason ? <form className="wb-form" onSubmit={e => { e.preventDefault(); void decide(false) }}>
        <label>Reason for {pending ? 'sending back' : 'reopening'}<textarea autoFocus rows={3} className="wb-field" maxLength={500} required minLength={5} value={note} onChange={e => setNote(e.target.value)}/></label>
        <p className="wb-caption">The volunteer will see your reason. Use at least 5 characters.{!pending && ' A certificate already made still lists these hours.'}</p>
        {Object.values({ ...review.fieldErrors, ...reopen.fieldErrors }).map(x => <p key={x} role="alert">{x}</p>)}
        <div className="wb-line"><button className="wb-btn wb-primary" disabled={review.pending || reopen.pending}>{pending ? 'Send back' : 'Reopen'}</button>
          <button type="button" className="wb-btn" onClick={() => { setReason(false); setNote('') }}>Cancel</button></div>
      </form> : <div className="wb-line">
        {pending && <button className="wb-btn wb-primary" disabled={review.pending} onClick={() => void decide(true)}><Check size={15}/>Approve <kbd>A</kbd></button>}
        <button className="wb-btn" onClick={() => setReason(true)}><RotateCcw size={15}/>{pending ? 'Send back' : 'Reopen'}{pending && <kbd>S</kbd>}</button>
      </div>}
    </>}
    {scheduled != null && <Section title="Shift length" extra={hoursText(scheduled)}>
      <Gauge value={entry.hours} max={scheduled}/>
      <p className="wb-caption mt-2">{fmtHours(entry.hours)} of {hoursText(scheduled)} logged</p>
    </Section>}
    <Section title="Volunteer note"><p className="wb-copy">{entry.note || 'No note added.'}</p></Section>
    {entry.reviewNote && <Section title="Review note">{entry.reviewNote}</Section>}
    <Link className="wb-line wb-link mt-6" to={'/admin/volunteers/' + entry.userId}>Volunteer record</Link>
  </>
}

/** Several ticked entries, decided together. */
function Bulk({ entries, clear, reload }: { entries: HourLog[]; clear: () => void; reload: () => Promise<void> }) {
  const review = useMutation('hours.review')
  const [reason, setReason] = useState(false)
  const [note, setNote] = useState('')
  const total = entries.reduce((n, h) => n + h.hours, 0)
  async function decide(decision: 'approved' | 'rejected') {
    const r = await review.run({ ids: entries.map(h => h.id), decision, note })
    if (!r) return
    toast.success(`${r.updated} ${r.updated === 1 ? 'entry' : 'entries'} ${decision === 'approved' ? 'approved' : 'sent back'}.`)
    clear()
    refreshNavCounts()
    await reload()
  }
  return <>
    <h2>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}, {hoursText(total)}</h2>
    {reason ? <form className="wb-form" onSubmit={e => { e.preventDefault(); void decide('rejected') }}>
      <label>Reason for sending back<textarea autoFocus rows={3} className="wb-field" maxLength={500} required minLength={5} value={note} onChange={e => setNote(e.target.value)}/></label>
      <p className="wb-caption">Each volunteer will see this reason. Use at least 5 characters.</p>
      {Object.values(review.fieldErrors).map(x => <p key={x} role="alert">{x}</p>)}
      <div className="wb-line"><button className="wb-btn wb-primary" disabled={review.pending}>Send back {entries.length}</button>
        <button type="button" className="wb-btn" onClick={() => { setReason(false); setNote('') }}>Keep reviewing</button></div>
    </form> : <div className="wb-actions">
      <button className="wb-btn wb-primary" disabled={review.pending} onClick={() => void decide('approved')}><Check size={15}/>Approve {entries.length}</button>
      <button className="wb-btn" disabled={review.pending} onClick={() => setReason(true)}><RotateCcw size={15}/>Send back</button>
      <button className="wb-link px-1" onClick={clear}>Clear</button>
    </div>}
    <Section title="What you selected">{entries.map(h => <div key={h.id} className="wb-line justify-between py-1.5">
      <span className="min-w-0"><span className="block font-medium">{h.volunteerName}</span><span className="wb-caption block">{h.activityTitle}{h.note && ', “' + h.note + '”'}</span></span>
      <span className="shrink-0">{fmtHours(h.hours)} h</span></div>)}</Section>
  </>
}

export function Approvals() {
  const [status, setStatus] = useState<HourStatus>('pending')
  const [q, setQ] = useState('')
  const [id, setId] = useState<number>()
  const [ticked, setTicked] = useState<number[]>([])
  const list = useQuery('hours.forReview', status)
  const logs = (list.data || []).filter(h => h.status === status && fold(h.volunteerName + ' ' + h.activityTitle).includes(fold(q.trim())))
  const page = useShowMore(logs, [status, q])
  const active = logs.find(h => h.id === id) ?? logs[0]
  const pending = status === 'pending'
  // Only rows on screen count: a tick hidden by a later search is never approved unseen.
  const picked = pending ? page.shown.filter(h => ticked.includes(h.id)) : []
  const tick = (h: number) => setTicked(t => t.includes(h) ? t.filter(x => x !== h) : [...t, h])
  const cols = 'minmax(0, 1fr) minmax(0, 1.15fr) 96px 48px'
  // After a decision the next entry opens, so a queue can be worked straight down.
  const advance = async () => {
    const at = logs.findIndex(h => h.id === active?.id)
    const next = (logs[at + 1] ?? logs[at - 1])?.id
    await list.reload()
    setId(next)
  }
  return <Desk title="Hour approvals" count={logs.length} detail={picked.length ? <Bulk entries={picked} clear={() => setTicked([])} reload={list.reload}/>
    : active ? <Review entry={active} reload={advance} key={active.id}/> : null}>
    <div className="wb-bar"><div className="wb-line">{(Object.keys(labels) as HourStatus[]).map(s => <button key={s} className="wb-btn" aria-pressed={s === status} onClick={() => { setStatus(s); setId(undefined); setTicked([]) }}>{labels[s]}</button>)}</div>
      <Find value={q} set={setQ} label="Name or activity"/>
    </div>
    <div className={'wb-scroll' + (pending ? ' wb-ticks' : '')} onKeyDown={e => {
      if (e.key === 'x' && pending && active && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); tick(active.id) }
    }}>
      <div className="wb-tickrow sticky top-0 z-[2]">
        {pending && !!logs.length && <input type="checkbox" aria-label="Select all" checked={picked.length === page.shown.length}
          ref={el => { if (el) el.indeterminate = picked.length > 0 && picked.length < page.shown.length }}
          onChange={e => setTicked(e.target.checked ? page.shown.map(h => h.id) : [])}/>}
        <Columns cols={cols}><span>Volunteer</span><span>Activity</span><span>Shift date</span><span>Hours</span></Columns>
      </div>
      {page.shown.map(h => <div className="wb-tickrow" key={h.id}>
        {pending && <input type="checkbox" aria-label={'Select ' + h.volunteerName + ', ' + h.activityTitle} checked={ticked.includes(h.id)} onChange={() => tick(h.id)}/>}
        <Row cols={cols} active={active?.id === h.id} select={() => setId(h.id)}>
          <Item title={h.volunteerName}><Person name={h.volunteerName}/></Item>
          <Item title={h.activityTitle} sub={status === 'rejected' && h.reviewNote ? 'Reason: ' + h.reviewNote : h.note ? '“' + h.note + '”' : h.activityType}><Mark type={h.activityType}/></Item>
          <span className="wb-caption">{fmtDate(h.date)}</span><strong>{fmtHours(h.hours)}</strong>
        </Row></div>)}
      <ShowMore page={page} noun="entries"/>
      {!logs.length && <Empty>{list.error?.message || (list.loading ? 'Loading…' : q.trim() ? 'No matching entries.' : pending ? 'All caught up. New hours show up here for review.' : 'No entries here yet.')}</Empty>}
    </div>
  </Desk>
}
