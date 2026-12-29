// PROTOTYPE variant D: signing up. One question per screen; nothing is saved until the last one.
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { Loader } from '@/components/page'
import { Input } from '@/components/ui/input'
import { fmtRange, hoursText } from '@/lib/format'
import { useLiveCheck, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { rankByPicks } from '@shared/recommendations'
import { signupSchema } from '@shared/schemas'
import { ACTIVITY_TYPES, WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { Big, Choice, Doorway, lengthOf, longDay, Quiet, room, Say, Tally, useLanding, useRoom } from './shared'

const TRAVEL = [
  ['Walk', 'walking'],
  ['Bike', 'by bike'],
  ['Bus', 'by bus'],
  ['Get a ride', 'getting a ride'],
  ['Drive', 'driving'],
  ['Not sure yet', 'travel not decided yet']
] as const
const COMPANY = [
  ['Just me', 'on your own'],
  ['A friend', 'with a friend'],
  ['Family', 'with family']
] as const
const GOALS = [10, 20, 40, 60]
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function Signup(): React.JSX.Element {
  usePageTitle('Create an account')
  const deck = useQuery('activities.preview')
  const [step, setStep] = useState(0)
  const [skip, setSkip] = useState(false)
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [look, setLook] = useState(0) // which offer is showing
  const [picked, setPicked] = useState<Activity | null>(null)
  const [travel, setTravel] = useState('')
  const [company, setCompany] = useState('')
  const [show, setShow] = useState(false)
  const plan = travel && company ? `${travel}, ${company}` : ''
  const [goal, setGoal] = useState(20)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const input = { ...form, confirmPassword: form.password, interests: types, freeDays: days, hourGoal: goal }
  const check = useLiveCheck(signupSchema, input, signup.fieldErrors)

  const offers = rankByPicks(deck.data ?? [], types, days)
  const offer = offers[look % Math.max(1, offers.length)]
  // Without a shift there is nothing to travel to.
  const path = skip ? ['types', 'goal', 'account'] : picked || step <= 2 ? ['types', 'days', 'shift', 'travel', 'goal', 'account'] : ['types', 'days', 'shift', 'goal', 'account']
  const at = path[step]!
  const go = (by: number): void => {
    if (step + by === 0) setSkip(false)
    setShow(false)
    setStep(step + by)
  }
  const pick = (a: Activity | null): void => {
    if (picked?.id !== a?.id) {
      setTravel('')
      setCompany('')
    }
    setPicked(a)
    go(1)
  }
  useRoom(at === 'shift' ? offer?.activity.type : step > 2 ? picked?.type : undefined)

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await signup.run(input)
    if (!u) return
    const r = picked && (await join.run({ activityId: picked.id, plan }))
    if (r) toast.success(r.status === 'confirmed' ? `You’re signed up for ${picked.title}.` : `You’re number ${r.position} in line for ${picked.title}.`, {
      description: `Your plan for ${longDay(picked.startAt)}: ${plan}.`
    })
    else if (picked) toast.warning(`Your account is ready, but ${picked.title} couldn’t be saved. Pick another shift.`)
    land(u)
  }

  const back = step > 0 && <Quiet type="button" onClick={() => go(-1)}>Back</Quiet>
  const length = picked ? lengthOf(picked) : 0
  const full = offer && offer.activity.confirmed >= offer.activity.capacity
  const waiting = picked && picked.confirmed >= picked.capacity
  const missing = [
    form.password.length < 8 && '8+ characters',
    !/[a-z]/i.test(form.password) && 'a letter',
    !/\d/.test(form.password) && 'a number'
  ].filter(Boolean)

  return (
    <Doorway
      step={step}
      of={path.length}
      right={
        <Link to="/login" className="shrink-0 text-base text-text-2 underline-offset-4 hover:text-foreground hover:underline">
          I have an account
        </Link>
      }
    >
      <div key={at} className="flex flex-1 flex-col">
        {at === 'types' && (
          <Say
            title="What would you like to help with?"
            lead="Choose as many as you like. We’ll look for shifts that fit."
            actions={
              <>
                <Big onClick={() => (setLook(0), go(1))}>{types.length ? 'Next' : 'I’m open to anything'}</Big>
                <Quiet onClick={() => { setSkip(true); pick(null) }}>Create an account without a shift</Quiet>
              </>
            }
          >
            <fieldset className="flex max-w-3xl flex-wrap gap-3">
              <legend className="sr-only">Kinds of work</legend>
              {ACTIVITY_TYPES.map((t) => (
                <Choice key={t} on={types.includes(t)} onPick={() => setTypes(flip(types, t))} style={room(t)} className="d-room">
                  {t}
                </Choice>
              ))}
            </fieldset>
          </Say>
        )}
        {at === 'days' && (
          <Say
            title="Which days are you usually free?"
            lead="This becomes your free time. You can set exact hours later in your profile."
            actions={
              <>
                <Big onClick={() => (setLook(0), go(1))}>{days.length ? 'Next' : 'It varies'}</Big>
                {back}
              </>
            }
          >
            <fieldset className="flex max-w-3xl flex-wrap gap-3">
              <legend className="sr-only">Days</legend>
              {WEEK.map((d) => (
                <Choice key={d} on={days.includes(d)} onPick={() => setDays(flip(days, d))}>
                  {WEEKDAYS[d]}
                </Choice>
              ))}
            </fieldset>
          </Say>
        )}
        {at === 'shift' && (
          <Loader query={deck} skeleton="form">
            {() =>
              offer ? (
                <Say
                  key={offer.activity.id}
                  title={<>How about {offer.activity.title}?</>}
                  lead={
                    <>
                      {longDay(offer.activity.startAt)}, {fmtRange(offer.activity.startAt, offer.activity.endAt)}, at {offer.activity.location}.
                    </>
                  }
                  art={<Tally filled={offer.activity.confirmed} total={offer.activity.capacity} next={!full} max={30} label="" />}
                  actions={
                    <>
                      <Big onClick={() => pick(offer.activity)}>
                        {full ? 'Yes, put me in line' : 'Yes, this one'}
                      </Big>
                      {offers.length > 1 && <Quiet onClick={() => setLook(look + 1)}>Show me another</Quiet>}
                      <Quiet onClick={() => pick(null)}>Choose later</Quiet>
                      {back}
                    </>
                  }
                >
                    <div className="max-w-md text-base">
                      <p>{offer.activity.description}</p>
                      {offer.activity.skills.length > 0 && <p className="mt-2">Skills that help: {offer.activity.skills.map((s) => s.name).join(', ')}.</p>}
                      <p className="mt-1 text-text-2">
                        {full
                          ? `Full right now. You’d be number ${offer.activity.waitlisted + 1} in line.`
                          : `${offer.activity.confirmed} of ${offer.activity.capacity} spots taken.`}
                        {offer.match && ' Matches what you picked.'}
                      </p>
                    </div>
                </Say>
              ) : (
                <Say
                  title="No shifts are open right now."
                  lead="Make your account and we’ll show you new ones as they’re added."
                  actions={
                    <>
                      <Big onClick={() => go(1)}>Next</Big>
                      {back}
                    </>
                  }
                />
              )
            }
          </Loader>
        )}
        {at === 'travel' && picked && (
          <Say
            title="How will you get there?"
            lead={
              <>
                {picked.location}, {longDay(picked.startAt)}.
              </>
            }
            actions={
              <>
                <Big disabled={!plan} onClick={() => go(1)}>
                  That’s my plan
                </Big>
                {back}
              </>
            }
          >
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Travel</legend>
              {TRAVEL.map(([label, said]) => (
                <Choice key={said} radio="travel" className="h-12 px-5" on={travel === said} onPick={() => setTravel(said)}>
                  {label}
                </Choice>
              ))}
            </fieldset>
            <fieldset className="mt-6 flex flex-wrap gap-2">
              <legend className="mb-1 text-2xl font-medium">Bringing anyone?</legend>
              <p className="mb-1 w-full text-base text-text-2">Everyone who comes needs their own account and spot.</p>
              {COMPANY.map(([label, said]) => (
                <Choice key={said} radio="company" className="h-12 px-5" on={company === said} onPick={() => setCompany(said)}>
                  {label}
                </Choice>
              ))}
            </fieldset>
            <p role="status" className="mt-4 min-h-6 text-base">{plan && `Your plan: ${plan}.`}</p>
          </Say>
        )}
        {at === 'goal' && (
          <Say
            title="How many hours do you want to give?"
            lead={waiting ? 'You’ll be on the waitlist. Only approved hours count toward your goal.' : picked ? `That’s about ${Math.max(1, Math.round(goal / length))} shifts like this one at ${hoursText(length)} each. You can change your goal any time.` : 'Only approved hours count. You can change your goal any time.'}
            art={<Tally filled={picked && !waiting ? Math.min(length, goal) : 0} total={goal} max={60} label={`A goal of ${goal} hours`} />}
            actions={
              <>
                <Big onClick={() => go(1)}>Aim for {goal} hours</Big>
                {back}
              </>
            }
          >
            <fieldset className="flex flex-wrap gap-3">
              <legend className="sr-only">Hours goal</legend>
              {GOALS.map((g) => (
                <Choice key={g} radio="goal" on={goal === g} onPick={() => setGoal(g)} className="tabular-nums max-lg:px-4">
                  {g} hours
                </Choice>
              ))}
            </fieldset>
          </Say>
        )}
        {at === 'account' && (
          <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
            <Say
              title="Last one. Who’s signing up?"
              lead={picked ? `${waiting ? 'Join the waitlist for' : 'Save your spot at'} ${picked.title}.` : 'This makes your account.'}
              actions={
                <>
                  <Big type="submit" pending={signup.pending || join.pending}>
                    {waiting ? 'Create account and join waitlist' : picked ? 'Create account and sign up' : 'Create account'}
                  </Big>
                  {back}
                </>
              }
            >
              <div className="grid max-w-3xl grid-cols-2 gap-x-5 gap-y-5">
                {(
                  [
                    ['fullName', 'Full name', 'text', 'name'],
                    ['email', 'Email', 'email', 'email'],
                    ['password', 'Password', 'password', 'new-password']
                  ] as const
                ).map(([k, label, type, auto]) => (
                  <FormField key={k} label={label} error={check.error(k)}
                    labelAction={k === 'password' && (
                      <button type="button" className="text-sm font-medium underline underline-offset-4" onClick={() => setShow(!show)}>
                        {show ? 'Hide password' : 'Show password'}
                      </button>
                    )}
                    hint={k === 'password' && (
                      <span aria-live="polite">{missing.length ? `Needs ${missing.join(', ')}` : 'All password requirements met.'}</span>
                    )}
                  >
                    {(p) => (
                      <Input
                        {...p}
                        type={k === 'password' && show ? 'text' : type}
                        autoComplete={auto}
                        className="h-13 text-lg md:text-lg"
                        value={form[k]}
                        onBlur={check.touch(k)}
                        onChange={(e) => {
                          setForm({ ...form, [k]: e.target.value })
                          signup.clearField(k)
                        }}
                      />
                    )}
                  </FormField>
                ))}
              </div>
            </Say>
          </form>
        )}
      </div>
    </Doorway>
  )
}
