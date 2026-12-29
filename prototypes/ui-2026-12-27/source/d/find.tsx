// PROTOTYPE variant D: finding a shift. The filters are one sentence; each result is a band that opens into its room.
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft, Search } from 'lucide-react'
import { CalendarButton, SignupButton } from '@/components/activity'
import { Loader, ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { closedLabel, fmtRange, today } from '@/lib/format'
import { spotsLabel } from '../spots'
import { usePageTitle, useQuery, useShowMore } from '@/lib/hooks'
import { toStamp } from '@shared/time'
import { ACTIVITY_TYPES, type Activity, type ActivityType } from '@shared/types'
import { Band, Big, Blank, DayBlock, longDay, Page, Quiet, Say, Stage, Tally, useRoom } from './shared'

const inDays = (n: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return toStamp(d).slice(0, 10)
}

const WHERE_I_STAND: Record<string, string> = { confirmed: 'You’re going', waitlisted: 'On the waitlist' }

export function Find(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [type, setType] = useState('any')
  const [when, setWhen] = useState('any')
  const [skill, setSkill] = useState('any')
  const [sort, setSort] = useState('soonest')
  const skills = useQuery('skills.list')
  const filter = {
    q: q.trim() || undefined,
    type: type === 'any' ? undefined : (type as ActivityType),
    from: when === 'any' ? undefined : today(),
    to: when === 'any' ? undefined : inDays(Number(when)),
    skillId: skill === 'any' ? undefined : Number(skill)
  }
  const list = useQuery('activities.list', filter)
  const sorted = sort === 'spots' ? list.data?.slice().sort((a, b) => (b.capacity - b.confirmed) - (a.capacity - a.confirmed)) : list.data
  const page = useShowMore(sorted, [filter, sort], 40)
  const narrowed = q !== '' || type !== 'any' || when !== 'any' || skill !== 'any'
  const clear = (): void => {
    setQ('')
    setType('any')
    setWhen('any')
    setSkill('any')
  }
  return (
    <Page title="Find a shift">
      <div role="search" className="-mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <p className="d-lead text-[clamp(1.125rem,1.95vw,1.55rem)]! leading-[1.75]!">
          Show me <Blank label="Kind of work" value={type} onChange={setType} options={[['any', 'any kind of work'], ...ACTIVITY_TYPES.map((t): [string, string] => [t, t])]} />{' '}
          <Blank label="When" value={when} onChange={setWhen} options={[['any', 'at any time'], ['7', 'in the next 7 days'], ['30', 'in the next 30 days']]} />{' '}
          that uses <Blank label="Skill" value={skill} onChange={setSkill} options={[['any', 'any skill'], ...(skills.data ?? []).map((s): [string, string] => [String(s.id), s.name])]} />
        </p>
        <div className="relative w-52 max-lg:w-44">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2" aria-hidden />
          <Input data-page-search aria-label="Search by name or place" placeholder="Name or place" className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <div className="mt-4 mb-3 flex h-9 items-center gap-3 text-base text-text-2">
        <p aria-live="polite">{list.data && `${page.total} ${page.total === 1 ? 'shift' : 'shifts'}`}</p>
        {narrowed && (
          <Button variant="ghost" onClick={clear}>
            Start over
          </Button>
        )}
        <div className="ml-auto">
          <Blank label="Sort shifts" value={sort} onChange={setSort} options={[['soonest', 'Soonest first'], ['spots', 'Most open spots']]} />
        </div>
      </div>
      <Loader query={list} skeleton="table">
        {() =>
          page.total === 0 ? (
            <div className="py-10">
              <p className="text-2xl font-medium">{narrowed ? 'Nothing fits all of that.' : 'No shifts are planned right now.'}</p>
              <p className="d-lead mt-2">{narrowed ? 'Change a word in the sentence above, or start over.' : 'Your coordinator adds new ones here.'}</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {page.shown.map((a) => (
                <li key={a.id}>
                  <Band
                    type={a.type}
                    to={`/activities/${a.id}`}
                    state={{ preview: a }}
                    side={<DayBlock stamp={a.startAt} />}
                    title={a.title}
                    detail={
                      <>
                        {a.type}, {fmtRange(a.startAt, a.endAt)}, {a.location}
                      </>
                    }
                    end={
                      <>
                        <Tally filled={a.confirmed} total={a.capacity} max={20} mine={a.mySignup === 'confirmed'} label="" small className="h-7" />
                        <span className={a.mySignup ? 'font-medium text-foreground' : undefined}>{(a.mySignup && WHERE_I_STAND[a.mySignup]) || spotsLabel(a)}</span>
                      </>
                    }
                  />
                </li>
              ))}
              <ShowMore page={page} noun="shifts" />
            </ul>
          )
        }
      </Loader>
    </Page>
  )
}

const TH = ['th', 'st', 'nd', 'rd']
const nth = (n: number): string => `${n}${TH[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`

function people(a: Activity): string {
  const left = a.capacity - a.confirmed
  if (a.mySignup === 'confirmed') return a.confirmed === 1 ? `You’re the first of ${a.capacity}.` : `You and ${a.confirmed - 1} more. ${left > 0 ? `${left} ${left === 1 ? 'spot' : 'spots'} still open.` : 'Every spot is taken.'}`
  if (left <= 0) return `${a.capacity === 1 ? 'The only spot is' : a.capacity === 2 ? 'Both spots are' : `All ${a.capacity} spots are`} taken. You’d be number ${a.waitlisted + 1} in line.`
  if (a.confirmed === 0) return `Nobody has signed up yet. You’d be the first of ${a.capacity}.`
  return `${a.confirmed} going so far. You’d be the ${nth(a.confirmed + 1)} of ${a.capacity}.`
}

export function Shift(): React.JSX.Element {
  const id = Number(useParams().id)
  const fetched = useQuery('activities.get', id)
  const preview = (useLocation().state as { preview?: Activity } | null)?.preview
  const a = fetched.data ?? (preview?.id === id ? preview : undefined)
  usePageTitle(a?.title ?? 'Shift')
  useRoom(a?.type)
  const top = (
    <Button variant="ghost" size="lg" asChild className="-ml-4 text-base text-text-2">
      <Link to="/activities">
        <ArrowLeft aria-hidden /> All shifts
      </Link>
    </Button>
  )
  return (
    <Stage top={top}>
      <Loader query={{ ...fetched, data: fetched.error ? undefined : a }} skeleton="form">
        {(a) => {
          const closed = closedLabel(a)
          const going = a.mySignup === 'confirmed'
          return (
            <Say
              title={a.title}
              lead={
                <>
                  {a.type}, {longDay(a.startAt)}, {fmtRange(a.startAt, a.endAt)}, at {a.location}.
                </>
              }
              art={
                <Tally filled={a.confirmed} total={a.capacity} mine={going} next={!closed && !a.mySignup && a.confirmed < a.capacity} max={30} label={spotsLabel(a, closed !== null)} />
              }
              actions={
                closed ? (
                  <Big asChild>
                    <Link to="/activities">Find another shift</Link>
                  </Big>
                ) : going ? (
                  <>
                    <span className="d-big">
                      <CalendarButton activityId={a.id} variant={'default' as 'outline'} size="default" />
                    </span>
                    <span className="d-quiet">
                      <SignupButton activity={a} onChange={fetched.reload} />
                    </span>
                  </>
                ) : (
                  <>
                    <span className={a.mySignup ? 'd-quiet' : 'd-big'}>
                      <SignupButton activity={a} onChange={fetched.reload} />
                    </span>
                    {!a.mySignup && (
                      <Quiet asChild>
                        <Link to="/activities">Keep looking</Link>
                      </Quiet>
                    )}
                  </>
                )
              }
            >
              <div className="max-w-[34rem] text-base leading-relaxed">
                <p className="mb-4 text-lg leading-snug font-medium">
                  {closed
                    ? `${closed}. ${spotsLabel(a, true)}.`
                    : a.mySignup === 'waitlisted'
                      ? `You’re number ${a.myWaitlistPosition} in line. If someone cancels, you move up and we tell you.`
                      : people(a)}
                </p>
                  <p className="[overflow-wrap:anywhere]">{a.description}</p>
                  <p className="mt-3 text-text-2">
                    {a.skills.length > 0 ? `Skills that help: ${a.skills.map((s) => s.name).join(', ')}.` : 'No special skills needed.'}
                  </p>
                  {a.myPlan && <p className="mt-3 text-text-2">Your plan: {a.myPlan}.</p>}
              </div>
            </Say>
          )
        }}
      </Loader>
    </Stage>
  )
}
