// PROTOTYPE (throwaway): sign-up on the workbench. The shifts stay on the left; the four steps of pages/auth.tsx's
// SignupPage (pick, plan, goal, account) run in the pane on the right. Its rules, words and mutations are kept.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router'
import {
  ArrowLeft, Bike, Bus, CalendarDays, Car, CarTaxiFront, Check, CircleQuestionMark, Eye, EyeOff,
  Footprints, MapPin, User, UserPlus, Users, type LucideIcon
} from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { TYPE_STYLE, typeInk } from '@/lib/activity-style'
import { fmtDay, fmtHours, fmtRange } from '@/lib/format'
import { spotsLabel } from '../spots'
import { useLiveCheck, useMutation, usePageTitle, useQuery, useShowMore } from '@/lib/hooks'
import { rankByPicks } from '@shared/recommendations'
import { signupSchema } from '@shared/schemas'
import { hoursBetween } from '@shared/time'
import { ACTIVITY_TYPES, WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { Public, useLanding } from './other-auth'
import { Fill, When } from './shifts'
import { Columns, Desk, Empty, Gauge, Item, Mark, Row } from './ui'

type Stage = 'pick' | 'plan' | 'goal' | 'account'
const STAGES: Record<Stage, string> = { pick: 'Shift', plan: 'Plan', goal: 'Goal', account: 'Account' }

/** How someone might get to a shift, said back in the plan line. */
type Option = { label: string; Icon: LucideIcon; said: string }
const TRAVEL: Option[] = [
  { label: 'Walk', Icon: Footprints, said: 'walking' },
  { label: 'Bike', Icon: Bike, said: 'by bike' },
  { label: 'Bus', Icon: Bus, said: 'by bus' },
  { label: 'Get a ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { label: 'Drive', Icon: Car, said: 'driving' },
  { label: 'Not sure yet', Icon: CircleQuestionMark, said: 'travel not decided yet' }
]
const COMPANY: Option[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]
const GOALS = [10, 20, 40, 60]
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const RULES: [string, (p: string) => boolean][] = [
  ['8+ characters', p => p.length >= 8], ['a letter', p => /[a-z]/i.test(p)], ['a number', p => /\d/.test(p)]
]
const LONG_DAY = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const isFull = (a: Activity) => a.confirmed >= a.capacity
const flip = <T,>(list: T[], v: T) => list.includes(v) ? list.filter(x => x !== v) : [...list, v]

function Question({ title, note, options, answer, onAnswer }: {
  title: string; note?: string; options: Option[]; answer: Option | null; onAnswer: (o: Option) => void
}) {
  return <fieldset className="mt-5">
    <legend className="mb-2 font-medium">{title}</legend>
    <div className="grid grid-cols-3 gap-2">
      {options.map(o => <button key={o.label} type="button" className="wb-btn wb-tile" aria-pressed={answer === o} onClick={() => onAnswer(o)}>
        <o.Icon size={19} aria-hidden/>{o.label}{answer === o && <Check size={13} className="absolute top-1.5 right-1.5" aria-hidden/>}
      </button>)}
    </div>
    {note && <p className="wb-caption mt-2">{note}</p>}
  </fieldset>
}

function Steps({ stages, step }: { stages: Stage[]; step: number }) {
  return <ol className="wb-steps" aria-label="Sign-up progress">
    {stages.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} data-done={i <= step || undefined}>
      {STAGES[s]}
    </li>)}
  </ol>
}

export function Signup() {
  usePageTitle('Create an account')
  const deck = useQuery('activities.preview')
  // The sign-in screen lists the same shifts; choosing one there opens it here.
  const from = (useLocation().state as { shift?: number } | null)?.shift
  const [stage, setStage] = useState<Stage>('pick')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [id, setId] = useState(from)
  const [picked, setPicked] = useState<Activity | null>(null)
  const [travel, setTravel] = useState<Option | null>(null)
  const [company, setCompany] = useState<Option | null>(null)
  const [goal, setGoal] = useState(20)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const head = useRef<HTMLHeadingElement>(null)

  const open = deck.data ?? []
  const rows = rankByPicks(open, types, days)
  const page = useShowMore(rows, [types, days], 50)
  const looking = open.find(a => a.id === id) ?? rows[0]?.activity
  // Opened from the sign-in list, a shift can sit below the fold.
  const loaded = !!deck.data
  useEffect(() => {
    if (from && loaded) document.querySelector('.wb-row[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  }, [from, loaded])

  // The filters become the volunteer's starting interests and availability.
  const input = { ...form, confirmPassword: form.password, interests: types, freeDays: days, hourGoal: goal }
  const check = useLiveCheck(signupSchema, input, signup.fieldErrors)
  const stages: Stage[] = stage !== 'pick' && !picked ? ['pick', 'goal', 'account'] : ['pick', 'plan', 'goal', 'account']
  const step = stages.indexOf(stage)
  const pending = signup.pending || join.pending
  const full = !!picked && isFull(picked)
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0
  const how = travel && company ? travel.said + ', ' + company.said : ''
  const plan = picked && how
    ? `${LONG_DAY.format(new Date(picked.startAt))}, ${fmtRange(picked.startAt, picked.endAt)} at ${picked.location}, ${how}.` : null

  const go = (next: Stage, shift = picked): void => {
    if (pending) return
    flushSync(() => {
      // Choosing the same shift again keeps its plan.
      if (shift?.id !== picked?.id) { setTravel(null); setCompany(null) }
      setPicked(shift)
      if (shift) setId(shift.id)
      setStage(next)
      setShow(false)
    })
    head.current?.closest('.wb-detail')?.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await signup.run(input)
    if (!u) return
    // The account (and its session) exists now, so the pick goes through the normal sign-up rules.
    const r = picked ? await join.run({ activityId: picked.id, plan: how }) : undefined
    if (r && picked) toast.success(r.status === 'confirmed'
      ? `Account created. You’re signed up for ${picked.title}`
      : `Account created. You’re #${r.position} on the waitlist for ${picked.title}`, { description: plan ? `Your plan: ${plan}` : undefined })
    else if (picked) toast.warning(`Account created, but you’re not signed up for ${picked.title}. Pick another shift from Find activities.`)
    else toast.success('Account created')
    land(u)
  }

  const field = (key: 'fullName' | 'email') => ({
    className: 'wb-field', value: form[key], onBlur: check.touch(key),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { setForm({ ...form, [key]: e.target.value }); signup.clearField(key) }
  })
  const missing = RULES.filter(([, ok]) => !ok(form.password)).map(([label]) => label)
  const heading = (title: string, sub: string) => <>
    <h2 ref={head} tabIndex={-1} className="outline-none">{title}</h2><p className="wb-copy">{sub}</p>
  </>
  const footer = (next: ReactNode) => <div className="wb-next">
    <button type="button" className="wb-btn" disabled={pending} onClick={() => go(stages[step - 1]!)}><ArrowLeft size={15} aria-hidden/>Back</button>{next}
  </div>
  const skip = <button type="button" className="wb-link mt-5 text-left" onClick={() => go('goal', null)}>Create an account without a shift</button>

  let pane: ReactNode
  if (stage === 'pick') pane = looking ? <>
    <h2 ref={head} tabIndex={-1} className="outline-none">{looking.title}</h2>
    <div className="wb-kicker"><Mark type={looking.type}/>{looking.type}</div>
    <div className="wb-facts">
      <p><CalendarDays/>{fmtDay(looking.startAt)}, {fmtRange(looking.startAt, looking.endAt)}</p>
      <p><MapPin/>{looking.location}</p>
      <p><Users/>{isFull(looking) ? `Full. You’d be #${looking.waitlisted + 1} on the waitlist` : spotsLabel(looking)}</p>
    </div>
    <div className="wb-actions">
      <button type="button" className="wb-btn wb-primary" onClick={() => go('plan', looking)}>
        {isFull(looking) ? 'Join the waitlist' : 'Pick this shift'}
      </button>
      {picked && picked.id !== looking.id && <button type="button" className="wb-btn" onClick={() => go('plan')}>Keep {picked.title}</button>}
    </div>
    <p className="wb-caption mt-3">Nothing is saved until you create your account.</p>
    <div className="wb-section"><p className="wb-copy">{looking.description}</p>
      {!!looking.skills.length && <p className="mt-2">Skills that help: {looking.skills.map(s => s.name).join(', ')}</p>}</div>
    {skip}
  </> : <>{heading('No open shifts right now', 'Create your account and we’ll show new ones on your home page.')}
    <button type="button" className="wb-btn wb-primary mt-5" onClick={() => go('goal', null)}>Create an account</button></>
  if (stage === 'plan') pane = <>
    {heading('Make your plan', full ? 'If a spot opens, you move up automatically and we let you know.'
      : 'You’ll get a reminder when you sign in during the week before your shift.')}
    <Question title="How will you get there?" options={TRAVEL} answer={travel} onAnswer={setTravel}/>
    <Question title="Bringing anyone?" note="Everyone who comes needs their own account and spot." options={COMPANY} answer={company} onAnswer={setCompany}/>
    <p className="wb-copy mt-5" aria-live="polite">{plan ? <><strong className="font-semibold text-foreground">Your plan:</strong> {plan}</>
      : !travel && !company ? 'Choose how you’ll get there and who’s coming.' : !travel ? 'Choose how you’ll get there.' : 'Choose who’s coming.'}</p>
    {skip}
    {footer(<button type="button" className="wb-btn wb-primary" disabled={!plan} onClick={() => go('goal')}>That’s my plan</button>)}
  </>
  if (stage === 'goal') pane = <>
    {heading('How many hours do you want to give?', 'Every approved hour counts toward it. Change it any time in your profile.')}
    <fieldset className="mt-5 grid grid-cols-2 gap-2">
      <legend className="sr-only">Hours goal</legend>
      {GOALS.map(g => {
        const n = Math.ceil(g / (hours || 3))
        return <label key={g} className="wb-btn wb-goal">
          <input type="radio" name="goal" value={g} checked={goal === g} onChange={() => setGoal(g)}/>
          <span><strong>{g} hours</strong><span className="wb-caption block">About {n} {n === 1 ? 'shift' : 'shifts'}</span></span>
        </label>
      })}
    </fieldset>
    <p className="wb-caption mt-2">Counting {hours ? 'shifts as long as this one' : 'three-hour shifts'}.</p>
    <div className="wb-tall mt-4"><Gauge value={0} max={goal} pending={full ? 0 : hours}/></div>
    <p className="wb-caption mt-2">{picked && !full
      ? `This shift counts for ${fmtHours(hours)} h once approved. You’ll have ${fmtHours(Math.max(0, goal - hours))} h left to reach your goal.`
      : `The bar fills as your hours are approved. ${goal} to go.`}</p>
    {footer(<button type="button" className="wb-btn wb-primary" onClick={() => go('account')}>Set my goal</button>)}
  </>
  if (stage === 'account') pane = <>
    {heading(picked ? full ? 'Save your place in line' : 'Save your spot' : 'Create your account', picked
      ? full ? 'Creating your account adds you to the waitlist.' : 'Creating your account signs you up for this shift.'
      : 'Three fields and you’re in. You can choose a shift later.')}
    <form className="wb-form mt-5" onSubmit={submit} noValidate>
      <FormField label="Full name" error={check.error('fullName')}>{p => <input {...p} {...field('fullName')} autoComplete="name"/>}</FormField>
      <FormField label="Email" error={check.error('email')}>{p => <input {...p} {...field('email')} type="email" autoComplete="email" placeholder="you@example.com"/>}</FormField>
      <FormField label="Password" error={check.error('password')} hint={missing.length ? `Needs ${missing.join(', ')}` : 'Strong enough'}>{p =>
        <span className="relative block">
          <input {...p} className="wb-field !pr-10" type={show ? 'text' : 'password'} autoComplete="new-password" value={form.password}
            onBlur={check.touch('password')} onChange={e => { setForm({ ...form, password: e.target.value }); signup.clearField('password') }}/>
          <button type="button" className="absolute top-0 right-0 grid size-[34px] place-items-center text-muted-foreground hover:text-foreground"
            aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}>{show ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
        </span>}</FormField>
      {footer(<Button type="submit" className="wb-btn wb-primary" pending={pending}>{picked ? full ? 'Create and join waitlist' : 'Create and sign up' : 'Create account'}</Button>)}
    </form>
  </>

  const narrowed = types.length + days.length > 0
  const cols = 'minmax(0,1fr) 112px 104px 92px'
  return <Public right={<Link to="/login" className="wb-toplink">Already have an account? <strong>Sign in</strong></Link>}>
    <Desk title={stage === 'pick' ? 'Pick your first shift' : 'Open shifts'} count={open.length} detailLabel="Sign-up steps" detail={<>
      <Steps stages={stages} step={step}/>
      {picked && stage !== 'pick' && <div className="wb-pickline">
        <Item title={picked.title} sub={fmtDay(picked.startAt) + ', ' + (full ? `#${picked.waitlisted + 1} on the waitlist` : `spot ${picked.confirmed + 1} of ${picked.capacity}`)}><Mark type={picked.type}/></Item>
        <button type="button" className="wb-link" disabled={pending} onClick={() => go('pick')}>Change</button>
      </div>}
      {pane}
    </>}>
      {!!open.length && <div className="wb-chips" role="group" aria-label="What suits you (optional)">
        {ACTIVITY_TYPES.filter(t => open.some(a => a.type === t)).map(t => {
          const { Icon } = TYPE_STYLE[t]
          return <button key={t} type="button" className="wb-btn" aria-pressed={types.includes(t)} disabled={pending} onClick={() => setTypes(flip(types, t))}><Icon size={15} style={{ color: typeInk(t) }} aria-hidden/>{t}</button>
        })}
        <span className="wb-chipbreak"/>
        {WEEK.filter(d => open.some(a => new Date(a.startAt).getDay() === d)).map(d =>
          <button key={d} type="button" className="wb-btn" aria-pressed={days.includes(d)} disabled={pending} onClick={() => setDays(flip(days, d))}>{WEEKDAYS[d]!.slice(0, 3)}</button>)}
        {narrowed ? <button type="button" className="wb-link px-1" onClick={() => { setTypes([]); setDays([]) }}>Clear</button>
          : <span className="wb-caption">Choose what suits you. It also starts your profile.</span>}
      </div>}
      <div className="wb-scroll">
        <Columns cols={cols}><span>Activity</span><span>Starts</span><span>Filled</span><span>Status</span></Columns>
        {page.shown.map(({ activity: a, match }, i) => {
          const active = a.id === (stage === 'pick' ? looking : picked)?.id
          return <Row key={a.id} cols={cols} active={active} tabbable={!picked && stage !== 'pick' && i === 0}
            select={() => { if (pending) return; setId(a.id); setStage('pick') }}>
            <Item title={a.title} sub={a.location}><Mark type={a.type}/></Item><When stamp={a.startAt}/><Fill {...a}/>
            {match ? <span className="wb-line wb-good"><Check size={14} aria-hidden/>Fits</span> : <span className="wb-caption">{isFull(a) ? 'Waitlist' : 'Open'}</span>}
          </Row>
        })}
        <ShowMore page={page} noun="shifts"/>
        {!open.length && <Empty>{deck.error?.message || (deck.loading ? 'Loading…' : 'No open shifts right now.')}</Empty>}
      </div>
    </Desk>
  </Public>
}
