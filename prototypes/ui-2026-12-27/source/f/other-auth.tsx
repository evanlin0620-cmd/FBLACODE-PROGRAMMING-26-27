/**
 * PROTOTYPE variant F, sign-up and first-run setup. Sign-up keeps its four steps (pick, plan, goal, account) and
 * its rules: the shift board is on the left, the step itself is white at the right. Setup keeps its example-data
 * confirmation and both example accounts.
 */
import { useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { flushSync } from 'react-dom'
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
  Loader2,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { TallyMarks } from '@/components/journey'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtDay, fmtHours, fmtRange, tallyUnit } from '@/lib/format'
import { cn, withViewTransition } from '@/lib/utils'
import { rankByPicks } from '@shared/recommendations'
import { setupSchema, signupSchema } from '@shared/schemas'
import { hoursBetween } from '@shared/time'
import { ACTIVITY_TYPES, DEMO_ADMIN, DEMO_VOLUNTEER, WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { Door, Wall, useLanding } from './core/login'
import { Cutout, Poster, TextLink, monthDay, weekdayLong } from './kit'

const DEMO = { volunteer: DEMO_VOLUNTEER, admin: DEMO_ADMIN }

/** Pressed choices pair the ink fill with a selected state. */
const choice = (on: boolean): string =>
  cn('rounded-2xl border', on ? 'border-primary bg-[var(--f-selection)] text-[#222326]' : 'bg-card hover:bg-accent')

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
          <span key={label} className={cn('h-1.5 flex-1 rounded-full', i < RULES.length - missing.length ? 'bg-primary' : 'bg-muted')} />
        ))}
      </span>
      {missing.length ? `Still needs ${missing.join(', ')}` : 'Strong enough'}
    </span>
  )
}

/** The example organization's two accounts, one click each. On a fresh install the click loads the example first. */
function ExampleAccounts(): React.JSX.Element {
  const { org, needsSetup, refreshSetup } = useSession()
  const login = useMutation('auth.login')
  const load = useMutation('setup.example')
  const land = useLanding()
  const [opening, setOpening] = useState<'volunteer' | 'admin' | null>(null)
  const open = async (role: 'volunteer' | 'admin'): Promise<void> => {
    setOpening(role)
    if (needsSetup && (await load.run(undefined)) === undefined) return setOpening(null)
    const u = await login.run(DEMO[role])
    // After the login, so setup doesn't flash its "replaces the example" notice on the way out.
    if (needsSetup) await refreshSetup()
    if (u) land(u)
    else setOpening(null)
  }
  const roles = [
    { role: 'volunteer' as const, title: 'Try as a volunteer', who: 'Maria Lopez finds shifts and logs hours' },
    { role: 'admin' as const, title: 'Try as a coordinator', who: 'Dana Whitfield adds shifts and checks hours' }
  ]
  return (
    <section aria-label="Example accounts" className="mb-6 border-t pt-4">
      <p className="flex flex-wrap items-center gap-2 text-sm text-text-2">
        {needsSetup ? 'Try Turnout' : org}
        <span className="rounded-full bg-warning-bg px-2 text-xs leading-5 font-medium text-warning">Example data</span>
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 min-[900px]:grid-cols-2">
        {roles.map((r) => (
          <Button
            key={r.role}
            variant="outline"
            className="h-auto justify-between py-3 text-left whitespace-normal"
            disabled={opening !== null}
            aria-busy={opening === r.role || undefined}
            onClick={() => void open(r.role)}
          >
            <span className="min-w-0">
              <span className="block text-base font-semibold">{opening === r.role ? 'Opening…' : r.title}</span>
              <span className="block text-xs font-normal text-text-2">{r.who}</span>
            </span>
            {opening === r.role && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
          </Button>
        ))}
      </div>
    </section>
  )
}

// ---------- Sign-up ----------

type Stage = 'pick' | 'plan' | 'goal' | 'account'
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

/** "Saturday, Dec 19 · 9:00 AM – 11:00 AM at St. Mark's Kitchen" */
const sayWhen = (a: Activity): string =>
  `${weekdayLong(a.startAt)}, ${monthDay(a.startAt)}, ${fmtRange(a.startAt, a.endAt)} at ${a.location}`
const isFull = (a: Activity): boolean => a.confirmed >= a.capacity
const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

/** The kinds of activity as two columns of named posters-in-miniature, so the labels fit a narrow column. */
function TypeFilter({ on, onToggle }: { on: ActivityType[]; onToggle: (t: ActivityType) => void }): React.JSX.Element {
  return (
    <div role="group" aria-label="Kind of activity" className="grid grid-cols-2 gap-1.5">
      {ACTIVITY_TYPES.map((t) => {
        const sel = on.includes(t)
        return (
          <button
            key={t}
            type="button"
            data-poster={t}
            aria-pressed={sel}
            onClick={() => onToggle(t)}
            className={cn(
              'flex min-h-9 min-w-0 items-center gap-1.5 rounded-full py-1.5 pr-2 pl-1.5 text-left text-sm font-semibold hover:underline',
              sel ? 'c-paper ring-1 ring-inset ring-current' : 'bg-muted text-text-2 hover:bg-accent'
            )}
          >
            <Cutout type={t} className="w-7" />
            <span className="min-w-0">{t}</span>
            {sel && <Check className="ml-auto size-4 shrink-0" aria-hidden />}
          </button>
        )
      })}
    </div>
  )
}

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
            className={cn(choice(answer === option), 'relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1 text-sm font-semibold [@media(max-height:720px)]:min-h-10 [@media(max-height:720px)]:flex-row')}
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
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<Activity | null>(null)
  const [travel, setTravel] = useState<PlanOption | null>(null)
  const [company, setCompany] = useState<PlanOption | null>(null)
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const head = useRef<HTMLHeadingElement>(null)
  // The filters become the volunteer's starting interests and availability.
  const input = { ...form, confirmPassword: form.password, interests: types, freeDays: days, hourGoal: goal }
  const check = useLiveCheck(signupSchema, input, signup.fieldErrors)

  const open = deck.data ?? []
  const ranked = useShowMore(rankByPicks(open, types, days), [types, days], 12)
  const skipped = stage !== 'pick' && !picked
  const stages: Stage[] = skipped ? ['pick', 'goal', 'account'] : ['pick', 'plan', 'goal', 'account']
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
    if (pending) return
    const pane = head.current?.closest<HTMLElement>('[data-task]')
    if (pane) pane.dataset.signupDirection = stages.indexOf(next) < step ? 'back' : 'forward'
    withViewTransition(async () => {
      flushSync(() => {
        if (shift?.id !== picked?.id) {
          setTravel(null)
          setCompany(null)
        }
        setPicked(shift)
        setStage(next)
        setShow(false)
      })
    })
  }
  useLayoutEffect(() => {
    head.current?.closest('[data-task]')?.scrollTo(0, 0)
    head.current?.focus({ preventScroll: true })
  }, [stage])

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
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
      toast.warning(`Account created, but you’re not signed up for ${picked.title}. Pick another shift from Find activities.`)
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
    pick: 'Pick a shift on the left. We’ll save it when you create your account.',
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

  // Left: the board while picking, the chosen flyer after that, the open-shift wall when there's no pick.
  const wall =
    stage === 'pick' ? (
      <div key={JSON.stringify([types, days])} className="pb-16">
        <h2 className="c-h2 pt-7 pb-4">Upcoming shifts</h2>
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
                <ul className="grid grid-cols-1 gap-5 min-[1080px]:grid-cols-2">
                  {ranked.shown.map(({ activity: shift, match }) => {
                    const action = isFull(shift) ? 'Join waitlist' : 'Pick'
                    return (
                      <li key={shift.id} className="flex min-w-0">
                        <Poster
                          a={shift}
                          wide
                          className="flex-1"
                          action={
                            <Button
                              aria-label={`${action}${isFull(shift) ? ' for' : ''} ${shift.title} on ${fmtDay(shift.startAt)}`}
                              onClick={() => go('plan', shift)}
                            >
                              {action}
                            </Button>
                          }
                        >
                          {match && (
                            <p className="flex items-center gap-1">
                              <Check size={16} strokeWidth={1.75} aria-hidden /> Matches your picks
                            </p>
                          )}
                          {isFull(shift) && (
                            <p className="text-warning">You’d be #{shift.waitlisted + 1} on the waitlist</p>
                          )}
                        </Poster>
                      </li>
                    )
                  })}
                </ul>
                <ShowMore page={ranked} noun="shifts" count={false} />
              </>
            )
          }
        </Loader>
      </div>
    ) : picked ? (
      <div key={stage} className="pb-16">
        <h2 className="c-h2 pt-7 pb-4">Your pick</h2>
        <Poster
          a={picked}
          wide
          className="w-full max-w-[32rem]"
          action={
            <Button variant="outline" disabled={pending} onClick={() => go('pick')}>
              Change
            </Button>
          }
        >
          <p className="font-semibold">
            {full
              ? `Full. You’d be #${picked.waitlisted + 1} on the waitlist`
              : `You’d be #${picked.confirmed + 1} of ${picked.capacity}`}
          </p>
          {picked.skills.length > 0 && <p className="mt-1">Skills that help: {picked.skills.map((s) => s.name).join(', ')}</p>}
        </Poster>
      </div>
    ) : (
      <Wall />
    )

  return (
    <Door title="Create an account" wall={wall} roomy={stage !== 'pick'}>
      <p className="text-sm text-text-2">
        {org}{example && ' (example data)'}
      </p>
      <ol aria-label="Sign-up progress" className="mt-3 flex gap-2">
        {stages.map((s, i) => (
          <li
            key={s}
            aria-current={s === stage ? 'step' : undefined}
            className={cn('min-w-0 flex-1 text-xs tabular-nums', s === stage ? 'font-semibold' : 'text-text-2')}
          >
            <span className={cn('mb-1.5 block h-1.5 rounded-full', i <= step ? 'bg-primary' : 'bg-muted')} />
            {STAGE_LABEL[s]}
          </li>
        ))}
      </ol>
      <div key={stage} style={{ viewTransitionName: 'signup-' + stage, viewTransitionClass: 'signup-step' } as React.CSSProperties}>
        <h1 ref={head} tabIndex={-1} className="mt-5 [@media(max-height:720px)]:mt-3 text-3xl leading-tight font-bold tracking-tight outline-none">
          {titles[stage]}
        </h1>
        <p className="mt-1 text-sm text-text-2">{descriptions[stage]}</p>
        {(stage === 'pick' || stage === 'plan') && (
          <Button variant="link" className="mt-2 h-auto px-0 py-0 underline underline-offset-4" onClick={() => go('goal', null)}>
            Create an account without a shift
          </Button>
        )}

        {stage === 'pick' && open.length > 0 && (
          <div className="mt-4">
            <div role="group" aria-label="Show first (optional)">
              <p className="mb-2 text-sm font-semibold">
                Show first <span className="font-normal text-text-2">(optional)</span>
              </p>
              <TypeFilter on={types} onToggle={(t) => setTypes((ts) => flip(ts, t))} />
              <div role="group" aria-label="Day" className="mt-2 grid grid-cols-7 gap-1.5">
                {WEEK.map((day) => (
                  <button
                    key={day}
                    type="button"
                    disabled={!daysIn.includes(day)}
                    // Named by its visible "Mon": an aria-label of "Monday" wouldn't contain the text people see (WCAG 2.5.3).
                    aria-pressed={days.includes(day)}
                    onClick={() => setDays((d) => flip(d, day))}
                    className={cn(choice(days.includes(day)), 'h-9 rounded-full border text-sm font-semibold disabled:opacity-40')}
                  >
                    {WEEKDAYS[day]!.slice(0, 3)}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="text-text-2">Types and days become your profile interests and availability.</p>
                {types.length + days.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTypes([])
                      setDays([])
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {stage === 'plan' && (
          <div className="mt-5 space-y-4 [@media(max-height:720px)]:mt-3 [@media(max-height:720px)]:space-y-3">
            <PlanQuestion question="How will you get there?" options={TRAVEL} answer={travel} onAnswer={setTravel} />
            <PlanQuestion
              question="Bringing anyone?"
              note="Everyone who comes needs their own account and spot."
              options={COMPANY}
              answer={company}
              onAnswer={setCompany}
            />
            <div className="border-t pt-2">
              <p className="text-sm text-text-2 [overflow-wrap:anywhere]" aria-live="polite">
                {plan ? (
                  <>
                    <b className="font-semibold text-foreground">Your plan:</b> {plan}
                  </>
                ) : !travel && !company ? (
                  'Choose how you’ll get there and who’s coming.'
                ) : !travel ? (
                  'Choose how you’ll get there.'
                ) : (
                  'Choose who’s coming.'
                )}
              </p>
              <div className="mt-2 flex items-center justify-end gap-4">
                {back}
                <Button disabled={!plan} onClick={() => go('goal')}>
                  That’s my plan
                </Button>
              </div>
            </div>
          </div>
        )}

        {stage === 'goal' && (
          <div className="mt-5 space-y-4 [@media(max-height:720px)]:mt-3 [@media(max-height:720px)]:space-y-3">
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="sr-only">Hours goal</legend>
              {GOALS.map((g) => {
                const shifts = Math.ceil(g / (hours || 3))
                return (
                  <label
                    key={g}
                    className={cn(
                      choice(goal === g),
                      'relative cursor-pointer p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring'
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
                    <span className="block text-2xl font-bold tabular-nums">{g} h</span>
                    <span className="block text-xs">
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
                  ? `This shift counts for ${fmtHours(hours)} h once approved. You’ll have ${fmtHours(Math.max(0, goal - hours))} h left to reach your goal.`
                  : `Each mark is ${tallyUnit(goal) === 1 ? 'an hour' : `${tallyUnit(goal)} hours`} you’ve given. ${goal} to go.`}
              </p>
            </div>
            <div className="flex items-center justify-end gap-4">
              {back}
              <Button onClick={() => go('account')}>
                Set my goal
              </Button>
            </div>
          </div>
        )}

        {stage === 'account' && (
          <form onSubmit={(e) => void submit(e)} noValidate className="mt-4">
            <FieldGroup className="gap-3">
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
              <Button type="submit" className="w-full" pending={pending}>
                {picked ? (full ? 'Create account and join the waitlist' : 'Create account and sign up') : 'Create account'}
              </Button>
              {back}
            </FieldGroup>
          </form>
        )}

        {stage === 'pick' && (
          <p className="mt-3 text-sm">
            Already have an account? <TextLink to="/login">Sign in</TextLink>
          </p>
        )}
      </div>
    </Door>
  )
}

// ---------- First-run setup ----------

/**
 * First run: name the nonprofit and create its first coordinator, or open the example organization.
 * Reached again from the example's sign-in, where creating an organization replaces the example after a confirmation.
 */
export function WelcomePage(): React.JSX.Element {
  const { org, example, refreshSetup } = useSession()
  const [confirming, setConfirming] = useState(false)
  const [form, setForm] = useState({ orgName: '', fullName: '', email: '', password: '', confirmPassword: '' })
  const create = useMutation('setup.create')
  const check = useLiveCheck(setupSchema, form, create.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const land = useLanding()
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    create.clearField(k)
  }
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    check.touchAll()
    // Nothing is deleted without a yes, and a form with mistakes goes straight to its error lines instead.
    if (example && setupSchema.safeParse(form).success) setConfirming(true)
    else void save()
  }
  const save = async (): Promise<void> => {
    const u = await create.run(form)
    setConfirming(false)
    if (!u) return
    await refreshSetup()
    toast.success(`${form.orgName.trim()} is set up`, {
      description: 'Add an activity. Volunteers join with “Create an account” on the sign-in screen.'
    })
    land(u)
  }

  return (
    <Door title="Set up your organization" roomy wall={<Wall><ExampleAccounts /></Wall>}>
      <h1 className="text-3xl leading-tight font-bold tracking-tight">Set up your organization</h1>
      <p className="mt-2 text-sm text-text-2">
        {example ? (
          <>
            Create the first coordinator account.{' '}
            <span className="font-medium text-warning">
              This removes the example data, and any accounts and hours added to it.
            </span>
          </>
        ) : (
          'Create the first coordinator account. Volunteers make their own accounts later.'
        )}
      </p>
      <form onSubmit={submit} noValidate className="mt-4">
        <FieldGroup className="gap-3">
          <FormField label="Organization name" error={check.error('orgName')}>
            {(p) => (
              <Input
                {...p}
                autoFocus
                autoComplete="organization"
                value={form.orgName}
                placeholder="e.g. Eastside Food Shelf"
                onChange={set('orgName')}
                onBlur={check.touch('orgName')}
              />
            )}
          </FormField>
          <div className="grid grid-cols-2 items-start gap-3">
            <FormField label="Your name" error={check.error('fullName')}>
            {(p) => (
              <Input {...p} autoComplete="name" value={form.fullName} onChange={set('fullName')} onBlur={check.touch('fullName')} />
            )}
          </FormField>
          <FormField label="Email" error={check.error('email')}>
            {(p) => (
              <Input
                {...p}
                type="email"
                autoComplete="email"
                value={form.email}
                placeholder="you@example.org"
                onChange={set('email')}
                onBlur={check.touch('email')}
              />
            )}
          </FormField>
          </div>
          <FormField label="Password" error={check.error('password')} hint="At least 8 characters, with a letter and a number.">
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                onBlur={check.touch('password')}
              />
            )}
          </FormField>
          <FormField label="Confirm password" error={check.error('confirmPassword')}>
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                onBlur={check.touch('confirmPassword')}
              />
            )}
          </FormField>
          <Button type="submit" className="w-full" pending={create.pending}>
            Create organization
          </Button>
        </FieldGroup>
      </form>
      {example && (
        <p className="mt-6 text-sm">
          <TextLink to="/login">Back to sign in</TextLink>
        </p>
      )}
      <AlertDialog open={confirming} onOpenChange={(open) => !create.pending && setConfirming(open)}>
        <AlertDialogContent aria-busy={create.pending}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the example data?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This deletes everything in ${org}: every account, activity and hour log, including any you added. ${form.orgName.trim()} starts empty. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={create.pending}>Keep the example</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
              pending={create.pending}
              onClick={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              Delete and create
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Door>
  )
}
