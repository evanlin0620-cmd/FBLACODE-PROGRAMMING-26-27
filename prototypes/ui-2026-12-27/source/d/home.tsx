// PROTOTYPE variant D: the volunteer's home. A short queue; each thing is done right here.
import { useState } from 'react'
import { Link } from 'react-router'
import { Minus, Plus } from 'lucide-react'
import { CalendarButton } from '@/components/activity'
import { When } from '@/components/journey'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { fmtHours, fmtRange, hoursText, tallyUnit } from '@/lib/format'
import { refreshNavCounts, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { timeWarning, topReason } from '@shared/recommendations'
import type { Activity, HourLog, LoggableShift, Recommendation, VolunteerDashboard } from '@shared/types'
import { Big, longDay, Queue, Quiet, Say, Tally, type Step } from './shared'

type Next = (said?: string) => void

/** Also for /hours?shift=ID: put it in a <Stage>. */
export function LogStep({ shift, back, next }: { shift: LoggableShift; back?: HourLog; next: Next }): React.JSX.Element {
  const limit = Math.floor(shift.maxHours * 4) / 4
  const [hours, setHours] = useState(limit)
  const [note, setNote] = useState<string | null>(null)
  const log = useMutation('hours.log')
  const bump = (by: number): void => {
    setHours((h) => Math.min(limit, Math.max(0.25, Math.round((h || 0) * 4) / 4 + by)))
    log.clearField('hours')
  }
  const send = async (): Promise<void> => {
    if (!(await log.run({ activityId: shift.activityId, hours, note: note ?? '' }))) return
    refreshNavCounts()
    next(`Sent ${hoursText(hours)} for approval.`)
  }
  const wrong = hours > limit ? `You can log up to ${hoursText(limit)} for this shift.`
    : !(hours > 0) || !Number.isInteger(hours * 4) ? 'Use quarter hours, like 1.25 or 2.5.'
    : log.fieldErrors.hours ?? log.fieldErrors.note
  return (
    <Say
      title={<>How long were you at {shift.title}?</>}
      lead={
        back ? (
          <>Your coordinator sent this back: “{back.reviewNote}” The shift on {longDay(shift.startAt)} was {hoursText(shift.maxHours)}.</>
        ) : (
          <>{longDay(shift.startAt)}. The shift was {hoursText(shift.maxHours)} long.</>
        )
      }
      art={<Tally filled={hours || 0} total={Math.ceil(shift.maxHours)} label="" />}
      actions={
        <>
          <Big pending={log.pending} disabled={!!wrong} onClick={() => void send()}>
            Send {!wrong ? hoursText(hours) : 'hours'}
          </Big>
          {note === null && <Quiet onClick={() => setNote('')}>Add a note</Quiet>}
          <Quiet onClick={() => next()}>Later</Quiet>
        </>
      }
    >
      <div className="flex items-center gap-3">
          <Button variant="outline" className="size-12" aria-label="A quarter hour less" disabled={hours <= 0.25} onClick={() => bump(-0.25)}>
            <Minus className="size-5" aria-hidden />
          </Button>
          <label>
            <span className="sr-only">Hours worked, in quarter hours</span>
            <input
              className="d-figure"
              type="number"
              min={0.25}
              max={limit}
              step={0.25}
              value={Number.isNaN(hours) ? '' : hours}
              aria-invalid={!!wrong}
              aria-describedby={wrong ? 'log-error' : undefined}
              onChange={(e) => {
                setHours(e.target.valueAsNumber)
                log.clearField('hours')
              }}
            />
          </label>
          <Button variant="outline" className="size-12" aria-label="A quarter hour more" disabled={hours >= limit} onClick={() => bump(0.25)}>
            <Plus className="size-5" aria-hidden />
          </Button>
      </div>
      {wrong && (
        <p id="log-error" role="alert" className="mt-4 text-base text-destructive">
          {wrong}
        </p>
      )}
      {note !== null && (
        <label className="mt-6 block max-w-xl text-base">
          Note for your coordinator
          <Textarea autoFocus rows={2} maxLength={500} className="mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      )}
    </Say>
  )
}

function ShiftStep({ a, more, next }: { a: Activity; more: number; next: Next }): React.JSX.Element {
  const waiting = a.mySignup === 'waitlisted'
  return (
    <Say
      title={waiting ? <>You’re number {a.myWaitlistPosition} in line for {a.title}.</> : <>You’re on for {a.title}.</>}
      lead={
        <>
          {longDay(a.startAt)}, {fmtRange(a.startAt, a.endAt)}, at {a.location}.
          {waiting && ' If someone cancels, you move up and we tell you.'}
        </>
      }
      art={<Tally filled={a.confirmed} total={a.capacity} mine={!waiting} max={30} label={`${a.confirmed} of ${a.capacity} spots taken${waiting ? '' : ', one of them yours'}`} />}
      actions={
        <>
          {waiting ? (
            <Big onClick={() => next()}>Stay in line</Big>
          ) : (
            <span className="d-big">
              <CalendarButton activityId={a.id} variant={'default' as 'outline'} size="default" />
            </span>
          )}
          <Quiet asChild>
            <Link to={`/activities/${a.id}`} state={{ preview: a }}>See the shift</Link>
          </Quiet>
          {!waiting && <Quiet onClick={() => next()}>Got it</Quiet>}
        </>
      }
    >
      <div className="flex flex-wrap items-end gap-x-12 gap-y-5">
        <p className="d-title">
          Starts <When stamp={a.startAt} />
        </p>
        {more > 0 && (
          <Link to="/shifts" className="pb-1.5 text-base text-text-2 underline hover:text-foreground">
            and {more} more after that
          </Link>
        )}
      </div>
    </Say>
  )
}

function SuggestStep({ rec, next }: { rec: Recommendation; next: Next }): React.JSX.Element {
  const a = rec.activity
  const full = a.confirmed >= a.capacity
  const warning = timeWarning(rec)
  const join = useMutation('signups.join')
  return (
    <Say
      title={<>{a.title} looks like a fit for you.</>}
      lead={
        <>
          {longDay(a.startAt)}, {fmtRange(a.startAt, a.endAt)}, at {a.location}.
        </>
      }
      art={<Tally filled={a.confirmed} total={a.capacity} next={!full} max={30} label={`${a.confirmed} of ${a.capacity} spots taken`} />}
      actions={
        <>
          <Big
            pending={join.pending}
            onClick={async () => {
              const r = await join.run({ activityId: a.id })
              if (!r) return
              refreshNavCounts()
              next(r.status === 'confirmed' ? `You’re signed up for ${a.title}.` : `You’re number ${r.position} in line for ${a.title}.`)
            }}
          >
            {full ? 'Join the waitlist' : 'Sign me up'}
          </Big>
          <Quiet asChild>
            <Link to={`/activities/${a.id}`} state={{ preview: a }}>Tell me more</Link>
          </Quiet>
          <Quiet onClick={() => next()}>Not this one</Quiet>
        </>
      }
    >
      <div className="max-w-md text-base">
          <p>{topReason(rec)}.</p>
          {warning && <p className="mt-1 text-text-2">One thing to check: {warning.charAt(0).toLowerCase() + warning.slice(1)}.</p>}
        </div>
    </Say>
  )
}

function End(): React.JSX.Element {
  // Asked again: something may have been sent or joined on the way here.
  const d = useQuery('dashboard.volunteer').data
  if (!d) return <></>
  const { approvedHours: done, hourGoal: goal } = d
  const reached = done >= goal
  const unit = tallyUnit(goal)
  const isNew = done === 0 && d.logs.length === 0 && d.upcoming.length === 0
  if (d.toLog.length) return (
    <Say
      title={d.toLog.length === 1 ? 'One shift still needs your hours.' : `${d.toLog.length} shifts still need your hours.`}
      lead="You can log them now or come back to Hours later."
      actions={<Big asChild><Link to="/hours">See my hours</Link></Big>}
    />
  )
  return (
    <Say
      title={isNew ? 'Let’s find your first shift.' : reached ? 'You reached your goal.' : 'That’s everything for now.'}
      lead={
        <>
          {fmtHours(done)} of your {fmtHours(goal)} hours are approved
          {d.pendingHours > 0 && <>, and {fmtHours(d.pendingHours)} more {d.pendingHours === 1 ? 'is' : 'are'} waiting for a coordinator</>}.
          {unit > 1 && ` Each stroke is ${unit} hours.`}
        </>
      }
      art={<Tally filled={Math.min(done, goal)} total={goal} max={50} label={`${fmtHours(done)} of ${fmtHours(goal)} hours approved`} />}
      actions={
        <>
          <Big asChild>
            {reached ? <Link to="/certificate">Get my certificate</Link> : <Link to="/activities">Find a shift</Link>}
          </Big>
          <Quiet asChild>{isNew ? <Link to="/profile">Add my skills and free times</Link> : <Link to="/hours">See my hours</Link>}</Quiet>
        </>
      }
    />
  )
}

const stepsFor = (d: VolunteerDashboard): Step[] => [
  ...d.toLog.map((s): Step => {
    const back = d.logs.filter((l) => l.activityId === s.activityId && l.status === 'rejected').sort((x, y) => y.id - x.id)[0]
    return { key: `log-${s.activityId}`, type: s.type, name: `Log hours for ${s.title}`, body: (next) => <LogStep shift={s} back={back} next={next} /> }
  }),
  ...d.upcoming.slice(0, 1).map((a): Step => ({
    key: `shift-${a.id}`,
    type: a.type,
    name: `${a.title}, ${longDay(a.startAt)}`,
    body: (next) => <ShiftStep a={a} more={d.upcoming.length - 1} next={next} />
  })),
  ...d.recommendations.map((r): Step => ({
    key: `rec-${r.activity.id}`,
    type: r.activity.type,
    name: `A shift for you: ${r.activity.title}`,
    body: (next) => <SuggestStep rec={r} next={next} />
  }))
]

export function VolunteerHome(): React.JSX.Element {
  usePageTitle('Next')
  const q = useQuery('dashboard.volunteer')
  return (
    <Loader query={q} skeleton="form">
      {(d) => (
        <Queue
          steps={stepsFor(d)}
          end={<End />}
          extra={
            <Link to="/hours" className="shrink-0 text-base text-text-2 tabular-nums underline-offset-4 hover:text-foreground hover:underline">
              {fmtHours(d.approvedHours)} of {fmtHours(d.hourGoal)} hours
            </Link>
          }
        />
      )}
    </Loader>
  )
}
