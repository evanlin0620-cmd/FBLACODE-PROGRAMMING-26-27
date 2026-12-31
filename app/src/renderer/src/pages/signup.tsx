/**
 * Sign-up. The app's own frame from the first screen: the green sidebar holds the four steps
 * (shift, plan, goal, account), the page holds one of them. The flyer you pick travels along beside the form.
 */
import { useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Bike,
  Bus,
  CalendarX,
  Car,
  CarTaxiFront,
  Check,
  CircleQuestionMark,
  Eye,
  EyeOff,
  Footprints,
  Lock,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { TallyMarks } from '@/components/journey'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtDay, fmtRange, hoursText, tallyUnit } from '@/lib/format'
import { cn, withViewTransition } from '@/lib/utils'
import { rankByPicks } from '@shared/recommendations'
import { signupSchema } from '@shared/schemas'
import { hoursBetween } from '@shared/time'
import { WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { Flyers, Masthead, Flyer, TextLink, monthDay, weekdayLong, TypeKey } from '@/components/kit'
import { Brand, ExampleTag } from '@/components/app-shell'
import { useLanding } from './login'

/** A choice: green when it's on (with a tick, so colour isn't the only sign), a hairline box when it's off. */
const choice = (on: boolean): string =>
  cn(
    'rounded-2xl border transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]',
    on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:bg-accent'
  )

/** The three password rules the app enforces, filled in as they're met. */
const RULES: [string, (p: string) => boolean][] = [
  ['8+ characters', (p) => p.length >= 8],
  ['a letter', (p) => /[a-z]/i.test(p)],
  ['a number', (p) => /\d/.test(p)]
]
function Strength({ value }: { value: string }): React.JSX.Element {
  const missing = RULES.filter(([, ok]) => !ok(value)).map(([label]) => label)
  return (
    <span className="flex items-center gap-3 text-xs text-text-2">
      <span className="flex w-36 gap-1" aria-hidden>
        {RULES.map(([label], i) => (
          <span key={label} className={cn('h-1.5 flex-1 rounded-full', i < RULES.length - missing.length ? 'bg-primary' : 'bg-track')} />
        ))}
      </span>
      {missing.length ? `Still needs ${missing.join(', ')}` : 'Strong enough'}
    </span>
  )
}

type Stage = 'pick' | 'plan' | 'goal' | 'account'
const STEPS: Stage[] = ['pick', 'plan', 'goal', 'account']
const STAGE_LABEL: Record<Stage, string> = {
  pick: 'Shift',
  plan: 'Plan',
  goal: 'Goal',
  account: 'Account'
}

/** How someone might get to a shift, said back in the plan line. */
type PlanOption = { label: string; Icon: LucideIcon; said: string }
const TRAVEL: PlanOption[] = [
  { label: 'Walk', Icon: Footprints, said: 'walking' },
  { label: 'Bike', Icon: Bike, said: 'by bike' },
  { label: 'Bus', Icon: Bus, said: 'by bus' },
  { label: 'Get a ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { label: 'Drive', Icon: Car, said: 'driving' },
  // Also the answer for a remote shift.
  { label: 'Not sure yet', Icon: CircleQuestionMark, said: 'travel not decided yet' }
]
const COMPANY: PlanOption[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]
/** Hour goals offered at sign-up; 20 is the profile default, so skipping changes nothing. */
const GOALS = [10, 20, 40, 60]
const DEFAULT_GOAL = 20
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** "Saturday, Dec 19, 9:00 AM – 11:00 AM at St. Mark's Kitchen" */
const sayWhen = (a: Activity): string =>
  `${weekdayLong(a.startAt)}, ${monthDay(a.startAt)}, ${fmtRange(a.startAt, a.endAt)} at ${a.location}`
const isFull = (a: Activity): boolean => a.confirmed >= a.capacity
/** A step taken from the keyboard swaps at once: keyboard actions never animate. */
const byKeyboard = (): boolean => !!document.activeElement?.matches(':focus-visible')
/** Names the picked flyer, so it alone travels between the list and the steps beside it. */
const travelling: CSSProperties = { viewTransitionName: 'signup-flyer', viewTransitionClass: 'shared' }
const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

function PlanQuestion({
  question,
  note,
  options,
  answer,
  onAnswer
}: {
  question: string
  note?: string
  options: PlanOption[]
  answer: PlanOption | null
  onAnswer: (option: PlanOption) => void
}): React.JSX.Element {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">
        {question}
        {note && <span className="block font-normal text-text-2">{note}</span>}
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={answer === option}
            onClick={() => onAnswer(option)}
            className={cn(choice(answer === option), 'relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-1 text-sm font-semibold [@media(max-height:720px)]:min-h-11')}
          >
            <option.Icon size={19} strokeWidth={1.75} className="shrink-0 [@media(max-height:720px)]:hidden" aria-hidden />
            <span className="flex items-center gap-1">
              {option.label}
              {answer === option && <Check size={14} strokeWidth={2} aria-hidden />}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * Sign-up, shift first: pick a real shift in one tap, say how you'll get there, choose an hours goal, and only then
 * create the account, which signs you up. Nothing is written until that last step. The first two steps offer an
 * account without a shift; past them a stray click would throw the pick away.
 */
export function SignupPage(): React.JSX.Element {
  const { org, example } = useSession()
  const deck = useQuery('activities.preview')
  const [stage, setStage] = useState<Stage>('pick')
  const [types, setTypes] = useState<ReadonlySet<ActivityType>>(new Set())
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<Activity | null>(null)
  const [travel, setTravel] = useState<PlanOption | null>(null)
  const [company, setCompany] = useState<PlanOption | null>(null)
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [keyed, setKeyed] = useState(false)
  const [fresh, setFresh] = useState(false) // just picked from the list: the place in line ticks in once
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const pane = useRef<HTMLElement>(null)
  const listTop = useRef(0)
  const moving = useRef(false) // a step change is between its old and new picture
  // The filters become the volunteer's starting interests and availability.
  const input = { ...form, confirmPassword: form.password, interests: [...types], freeDays: days, hourGoal: goal }
  const check = useLiveCheck(signupSchema, input, signup.fieldErrors)

  const open = deck.data ?? []
  const ranked = useShowMore(rankByPicks(open, [...types], days), [types, days], 12)
  const skipped = stage !== 'pick' && !picked
  const stages: Stage[] = skipped ? STEPS.filter((s) => s !== 'plan') : STEPS
  const step = stages.indexOf(stage)
  const pending = signup.pending || join.pending
  const full = picked !== null && isFull(picked)
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0
  const daysIn = WEEK.filter((d) => open.some((a) => new Date(a.startAt).getDay() === d))
  // Saved with the sign-up, so the volunteer and the coordinator can see it later.
  const how = travel && company ? `${travel.said}, ${company.said}` : ''
  const plan = picked && how ? `${sayWhen(picked)}, ${how}.` : null

  // Keeps the previous pick while browsing, so choosing it again keeps its plan.
  const go = (next: Stage, shift: Activity | null = picked): void => {
    if (pending || moving.current) return
    if (stage === 'pick') listTop.current = pane.current!.scrollTop
    moving.current = true // until the new step is in, a submit would still see the old pick
    const byKey = byKeyboard()
    // Before the first picture is taken, so the flyer just picked is the one that travels.
    flushSync(() => {
      if (shift?.id !== picked?.id) {
        setTravel(null)
        setCompany(null)
      }
      setPicked(shift)
      setKeyed(byKey)
    })
    const swap = async (): Promise<void> => {
      pane.current!.dataset.signupDirection = STEPS.indexOf(next) < STEPS.indexOf(stage) ? 'back' : 'forward'
      flushSync(() => {
        setStage(next)
        setShow(false)
        setFresh(stage === 'pick' && next === 'plan')
      })
      moving.current = false
    }
    if (byKey) void swap()
    else withViewTransition(swap)
  }
  useLayoutEffect(() => {
    const main = pane.current!
    main.scrollTop = stage === 'pick' ? listTop.current : 0
    main.querySelector('h1')?.focus({ preventScroll: true })
  }, [stage])

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (moving.current) return
    check.touchAll()
    const u = await signup.run(input)
    if (!u) return
    // The account (and its session) exists now, so the pick goes through the normal sign-up rules.
    const r = picked ? await join.run({ activityId: picked.id, plan: how }) : undefined
    if (r && picked)
      toast.success(
        r.status === 'confirmed'
          ? `Account created. You’re signed up for ${picked.title}`
          : `Account created. You’re #${r.position} on the waitlist for ${picked.title}`,
        { description: plan ? `Your plan: ${plan}` : undefined }
      )
    // The account exists but the shift said no (it filled or started meanwhile): never let "created" imply a spot.
    else if (picked)
      toast.warning(`Account created, but you’re not signed up for ${picked.title}. Pick another shift from Find a shift.`)
    else toast.success('Account created')
    land(u)
  }

  const set = (k: 'fullName' | 'email' | 'password') => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    signup.clearField(k)
  }

  const titles = {
    pick: 'Pick your first shift',
    plan: 'Make your plan',
    goal: 'Set your hours goal',
    account: picked ? (full ? 'Save your place in line' : 'Save your spot') : 'Create your account'
  }
  const descriptions = {
    pick: 'These are the open shifts. We’ll save your pick when you create your account.',
    plan: full
      ? 'If a spot opens, you move up automatically and we let you know.'
      : 'You’ll get a reminder when you sign in during the week before your shift.',
    goal: 'Every approved hour counts toward it. Change it any time in your profile.',
    account: picked
      ? full
        ? 'Creating your account adds you to the waitlist.'
        : 'Creating your account signs you up for this shift.'
      : 'Three fields and you’re in. You can choose a shift later.'
  }

  const back = (
    <Button type="button" variant="ghost" className="-ml-3" disabled={pending} onClick={() => go(stages[step - 1]!)}>
      <ArrowLeft strokeWidth={1.75} aria-hidden /> Back
    </Button>
  )

  // The three steps after the pick: the chosen flyer stays on the left, the step is on the right.
  const beside = (form: ReactNode): React.JSX.Element =>
    picked ? (
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] max-md:grid-cols-1 items-start gap-8 max-lg:gap-6">
        <div className="grid min-w-0" style={travelling}>
          <Flyer
            a={picked}
            level="h2"
            action={
              <Button variant="outline" size="sm" disabled={pending} onClick={() => go('pick')}>
                Change
              </Button>
            }
          >
            <p className={cn('font-semibold', fresh && !keyed && 'motion-safe:animate-tick [animation-delay:var(--vt-shared)]')}>
              {full
                ? `Full. You’d be #${picked.waitlisted + 1} on the waitlist`
                : `You’d be #${picked.confirmed + 1} of ${picked.capacity}`}
            </p>
            {picked.skills.length > 0 && <p className="mt-1">Skills that help: {picked.skills.map((s) => s.name).join(', ')}</p>}
          </Flyer>
        </div>
        <div className="min-w-0">{form}</div>
      </div>
    ) : (
      <div className="max-w-xl">{form}</div>
    )

  return (
    <div className="flex h-svh">
      <aside className="green-frame flex w-60 shrink-0 flex-col overflow-y-auto px-5 pt-6 pb-5 max-lg:w-52">
        <Brand>
          <p className="line-clamp-2 text-xs leading-tight [overflow-wrap:anywhere] text-muted-foreground" title={org}>{org}</p>
        </Brand>
        {example && <div className="mt-3"><ExampleTag /></div>}
        <ol aria-label="Sign-up progress" className="mt-10 [@media(max-height:720px)]:mt-7">
          {stages.map((s, i) => (
            <li
              key={s}
              aria-current={s === stage ? 'step' : undefined}
              className={cn('relative flex items-center gap-3 pb-6 last:pb-0', s === stage ? 'font-bold' : 'font-medium text-text-2')}
            >
              {i < stages.length - 1 && (
                <span className="absolute top-8 bottom-0 left-4 w-px bg-input" aria-hidden>
                  {/* Inked in once the step is done, and drawn back on Back. */}
                  <span
                    className={cn('block h-full origin-top bg-foreground', !keyed && 'transition-[scale] duration-travel ease-snappy', i < step ? 'scale-y-100' : 'scale-y-0')}
                  />
                </span>
              )}
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-sm tabular-nums',
                  i <= step ? 'bg-foreground font-bold text-[var(--frame)]' : 'border border-input'
                )}
              >
                {i < step ? <Check className={cn('size-4', !keyed && 'motion-safe:animate-tick')} strokeWidth={2.5} aria-label="Done" /> : i + 1}
              </span>
              {STAGE_LABEL[s]}
            </li>
          ))}
        </ol>
        <div className="mt-auto space-y-4 pt-6 text-sm">
          {stage === 'pick' && (
            <p className="text-text-2">
              Already have an account? <TextLink to="/login">Sign in</TextLink>
            </p>
          )}
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Lock className="mt-px size-3.5 shrink-0" aria-hidden /> Works offline. Your data stays on this computer.
          </p>
        </div>
      </aside>

      <main ref={pane} className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]">
        <div
          key={stage}
          className="mx-auto w-full max-w-[1200px] px-8 pb-14 [view-transition-class:signup-step] max-lg:px-6"
          style={{ viewTransitionName: `signup-${stage}` } as CSSProperties}
        >
          <Masthead
            title="Create an account"
            sub={descriptions[stage]}
            actions={
              (stage === 'pick' || stage === 'plan') && (
                <Button variant="outline" onClick={() => go('goal', null)}>
                  Create an account without a shift
                </Button>
              )
            }
          >
            {titles[stage]}
          </Masthead>

          {stage === 'pick' && (
            <>
              {open.length > 0 && (
                <div role="group" aria-label="Show first (optional)" className="mb-7 [@media(max-height:720px)]:mb-5">
                  <p className="mb-2 text-sm">
                    <span className="font-semibold">Show first</span>{' '}
                    <span className="text-text-2">(optional). These become your profile interests and availability.</span>
                  </p>
                  <TypeKey on={types} onChange={setTypes} />
                  <div className="mt-2 flex items-center gap-2">
                    <div role="group" aria-label="Day" className="flex flex-wrap gap-1">
                      {WEEK.map((day) => (
                        <button
                          key={day}
                          type="button"
                          // Named by its visible "Mon": an aria-label of "Monday" wouldn't contain the text people see (WCAG 2.5.3).
                          aria-pressed={days.includes(day)}
                          onClick={() => setDays((d) => flip(d, day))}
                          className={cn(
                            'h-9 min-w-14 rounded-full px-3 text-xs font-semibold transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]',
                            days.includes(day) ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-accent'
                          )}
                        >
                          {WEEKDAYS[day]!.slice(0, 3)}
                          {daysIn.includes(day) && (
                            <>
                              <span className="ml-1.5 inline-block size-1.5 rounded-full bg-current align-middle" aria-hidden />
                              <span className="sr-only">, has open shifts</span>
                            </>
                          )}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-text-2" aria-hidden>Dot: has open shifts</p>
                    {types.size + days.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setTypes(new Set())
                          setDays([])
                        }}
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
              )}
              <Loader query={deck} skeleton="cards">
                {(list) =>
                  list.length === 0 ? (
                    <EmptyState
                      icon={<CalendarX />}
                      title="No open shifts"
                      description="No open shifts right now. Create your account and we’ll show new ones on your home page."
                    />
                  ) : (
                    <>
                      <Flyers>
                        {ranked.shown.map(({ activity: shift, match }) => {
                          const action = isFull(shift) ? 'Join waitlist' : 'Pick'
                          return (
                            <div key={shift.id} className="grid min-w-0" style={shift.id === picked?.id ? travelling : undefined}>
                              <Flyer
                                a={shift}
                                level="h2"
                                action={
                                  <Button
                                    size="sm"
                                    aria-label={`${action}${isFull(shift) ? ' for' : ''} ${shift.title} on ${fmtDay(shift.startAt)}`}
                                    onClick={() => go('plan', shift)}
                                  >
                                    {action}
                                  </Button>
                                }
                              >
                                <p className="line-clamp-2 [overflow-wrap:anywhere]">{shift.description}</p>
                                {match && (
                                  <p className="flex items-center gap-1">
                                    <Check size={16} strokeWidth={1.75} aria-hidden /> Matches your picks
                                  </p>
                                )}
                                {isFull(shift) && <p>You’d be #{shift.waitlisted + 1} on the waitlist</p>}
                              </Flyer>
                            </div>
                          )
                        })}
                      </Flyers>
                      <ShowMore page={ranked} noun="shifts" count={false} />
                    </>
                  )
                }
              </Loader>
            </>
          )}

          {stage === 'plan' &&
            beside(
              <div className="space-y-6 [@media(max-height:720px)]:space-y-4">
          <PlanQuestion question="How will you get there?" options={TRAVEL} answer={travel} onAnswer={(o) => { setTravel(o); setKeyed(byKeyboard()) }} />
          <PlanQuestion
            question="Bringing anyone?"
            note="Everyone who comes needs their own account and spot."
            options={COMPANY}
            answer={company}
            onAnswer={(o) => {
              setCompany(o)
              setKeyed(byKeyboard())
            }}
          />
            <p className="text-sm text-text-2 [overflow-wrap:anywhere]" aria-live="polite">
              {plan ? (
                <span className={cn('inline-block', !keyed && 'motion-safe:animate-tick')}>
                  <b className="font-semibold text-foreground">Your plan:</b> {plan}
                </span>
              ) : !travel && !company ? (
                'Choose how you’ll get there and who’s coming.'
              ) : !travel ? (
                'Choose how you’ll get there.'
              ) : (
                'Choose who’s coming.'
              )}
            </p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {back}
                  <Button disabled={!plan} onClick={() => go('goal')}>
                    That’s my plan
                  </Button>
                </div>
              </div>
            )}

          {stage === 'goal' &&
            beside(
              <div className="space-y-6 [@media(max-height:720px)]:space-y-4">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Hours goal</legend>
            {GOALS.map((g) => {
              const shifts = Math.ceil(g / (hours || 3))
              return (
                <label
                  key={g}
                  className={cn(
                    choice(goal === g),
                    'relative cursor-pointer p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring'
                  )}
                >
                  <input
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                    type="radio"
                    name="goal"
                    value={g}
                    checked={goal === g}
                    onChange={() => setGoal(g)}
                  />
                  <span className="block text-3xl leading-none font-extrabold tracking-tight tabular-nums">{g} hours</span>
                  <span className="mt-2 block text-sm">
                    About {shifts} {hours ? '' : 'three-hour '}
                    {shifts === 1 ? 'shift' : 'shifts'}
                    {hours ? ' like this one' : ''}
                  </span>
                  {goal === g && <Check size={16} strokeWidth={2} className="absolute top-3 right-3" aria-hidden />}
                </label>
              )
            })}
          </fieldset>
          <div>
            <TallyMarks approved={0} pending={full ? 0 : hours} goal={goal} intro={false} />
            <p className="mt-2 text-sm text-text-2">
              {picked && !full
                ? `This shift counts for ${hoursText(hours)} once approved. You’ll have ${hoursText(Math.max(0, goal - hours))} left to reach your goal.`
                : `Each mark is ${tallyUnit(goal) === 1 ? 'an hour' : `${tallyUnit(goal)} hours`} you’ve given. ${goal} to go.`}
            </p>
          </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {back}
                  <Button onClick={() => go('account')}>Set my goal</Button>
                </div>
              </div>
            )}

          {stage === 'account' &&
            beside(
        <form onSubmit={(e) => void submit(e)} noValidate>
          <FieldGroup className="gap-4">
            <FormField label="Full name" error={check.error('fullName')}>
              {(p) => (
                <Input
                  {...p}
                  autoComplete="name"
                  value={form.fullName}
                  onChange={set('fullName')}
                  onBlur={check.touch('fullName')}
                />
              )}
            </FormField>
            <FormField label="Email" error={check.error('email')}>
              {(p) => (
                <Input
                  {...p}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={set('email')}
                  onBlur={check.touch('email')}
                />
              )}
            </FormField>
            <FormField label="Password" error={check.error('password')} hint={<Strength value={form.password} />}>
              {(p) => (
                <span className="relative block">
                  <Input
                    {...p}
                    className="pr-10"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={set('password')}
                    onBlur={check.touch('password')}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShow(!show)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    aria-pressed={show}
                    className="absolute top-0.5 right-0.5"
                  >
                    {show ? <EyeOff className="size-4" strokeWidth={1.75} aria-hidden /> : <Eye className="size-4" strokeWidth={1.75} aria-hidden />}
                  </Button>
                </span>
              )}
            </FormField>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {back}
              <Button type="submit" pending={pending}>
                {picked ? (full ? 'Create account and join the waitlist' : 'Create account and sign up') : 'Create account'}
              </Button>
            </div>
          </FieldGroup>
        </form>
            )}
        </div>
      </main>
    </div>
  )
}
