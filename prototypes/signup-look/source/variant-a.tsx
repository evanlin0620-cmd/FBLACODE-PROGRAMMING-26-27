/** Type-led sign-up. The same shift row becomes the receipt for the rest of the flow. */
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Bus,
  Car,
  CarTaxiFront,
  Check,
  Eye,
  EyeOff,
  Footprints,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import { TypeMark } from '@/components/activity'
import { BrandMark } from '@/components/brand-mark'
import { FormField } from '@/components/form'
import { TallyMarks } from '@/components/journey'
import { Slots } from '@/components/slots'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fmtDay, fmtHours, fmtRange, spotsLabel, tallyUnit } from '@/lib/format'
import { useLiveCheck } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn, withViewTransition } from '@/lib/utils'
import { FREE_DAY, scoreActivity } from '@shared/recommendations'
import { signupSchema } from '@shared/schemas'
import { hoursBetween } from '@shared/time'
import {
  ACTIVITY_TYPES,
  EXAMPLE_ORGANIZATION,
  WEEKDAYS,
  type Activity,
  type ActivityType
} from '@shared/types'
import type { ProtoProps } from './host'

export const name = 'Type-led shifts'

const stages = {
  pick: 'Pick a shift',
  plan: 'Make a plan',
  goal: 'Set a goal',
  account: 'Create account'
}
type Stage = keyof typeof stages
const week = [1, 2, 3, 4, 5, 6, 0]
const goals = [10, 20, 40, 60]
type Option = { label: string; Icon: LucideIcon; said: string }
const travelOptions: Option[] = [
  { label: 'Walk', Icon: Footprints, said: 'Walking' },
  { label: 'Bike', Icon: Bike, said: 'Biking' },
  { label: 'Bus', Icon: Bus, said: 'Taking the bus' },
  { label: 'Ride', Icon: CarTaxiFront, said: 'Getting a ride' },
  { label: 'Drive', Icon: Car, said: 'Driving' }
]
const companyOptions: Option[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]

// Distinct stage names keep the outgoing and incoming layouts at their own heights.
// Matching row names let the browser carry just the chosen shift into its new position.
const motion = `
  @media (prefers-reduced-motion: no-preference) {
    :root:has([data-signup-a="back"]) { --a-enter: -16px; --a-exit: 8px; }
    ::view-transition-new(*.signup-a-step):only-child {
      animation: signup-a-in var(--vt-move) var(--ease-snappy) both;
    }
    ::view-transition-old(*.signup-a-step):only-child {
      animation: signup-a-out var(--vt-leave) var(--ease-snappy) both;
    }
    ::view-transition-group(*.signup-a-row) {
      animation-duration: var(--vt-shared);
      animation-timing-function: var(--ease-snappy);
    }
    @keyframes signup-a-in { from { opacity: 0; translate: var(--a-enter, 16px) 0; } }
    @keyframes signup-a-out { to { opacity: 0; translate: var(--a-exit, -8px) 0; } }
  }
`

const selectable =
  'border transition-[border-color,background-color,color,scale] duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]'
const selected = 'border-foreground/60 bg-foreground/[0.06] text-foreground dark:bg-foreground/10'
const idle =
  'bg-card text-text-2 hover:border-input hover:text-foreground dark:border-foreground/20'
const toggle = <T,>(values: T[], value: T): T[] =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value]

function ShiftRow({
  shift,
  summary,
  match,
  first,
  onClick
}: {
  shift: Activity
  summary?: boolean
  match?: boolean
  first?: boolean
  onClick: () => void
}): React.JSX.Element {
  const full = shift.confirmed >= shift.capacity
  const count = full ? shift.waitlisted + 1 : shift.confirmed + 1
  const label = full
    ? `Full · you’d be #${count} on the waitlist`
    : summary
      ? `You’d be #${count} of ${shift.capacity}`
      : spotsLabel(shift)
  const action = summary ? 'Change' : full ? 'Join waitlist' : 'Pick'
  return (
    <div
      style={{ viewTransitionName: `signup-a-shift-${shift.id}` }}
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_11rem_7rem] items-center gap-3 bg-card px-4 py-3 text-sm [view-transition-class:signup-a-row]',
        summary && 'rounded-2xl border'
      )}
    >
      <TypeMark type={shift.type} size={40} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3">
          <span className="font-medium [overflow-wrap:anywhere]">{shift.title}</span>
          {match && (
            <span className="flex items-center gap-1 text-xs text-success-fg">
              <Check size={16} strokeWidth={1.75} aria-hidden /> Matches your picks
            </span>
          )}
        </div>
        <p className="text-text-2 [overflow-wrap:anywhere]">
          {shift.type} · {shift.location}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Slots
            filled={shift.confirmed + (summary && !full ? 1 : 0)}
            total={shift.capacity}
            label={label}
            lastClassName={summary && !full ? 'bg-primary' : undefined}
          />
          <span
            aria-hidden
            className={cn(
              'font-mono text-xs tabular-nums',
              full ? 'text-warning' : 'text-muted-foreground'
            )}
          >
            {label}
          </span>
        </div>
      </div>
      <div className="tabular-nums">
        <p className="font-medium">{fmtDay(shift.startAt)}</p>
        <p className="text-text-2">{fmtRange(shift.startAt, shift.endAt)}</p>
      </div>
      <Button
        type="button"
        data-proto-next={first || undefined}
        variant={summary ? 'ghost' : 'outline'}
        className="min-w-20 justify-self-end px-3 shadow-none motion-reduce:active:scale-100"
        aria-label={`${action} ${shift.title} on ${fmtDay(shift.startAt)}`}
        onClick={onClick}
      >
        {action}
      </Button>
    </div>
  )
}

function Choices({
  question,
  options,
  value,
  onSelect
}: {
  question: string
  options: Option[]
  value: Option | null
  onSelect: (option: Option) => void
}): React.JSX.Element {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{question}</legend>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            type="button"
            key={option.label}
            aria-pressed={value === option}
            onClick={() => onSelect(option)}
            className={cn(
              selectable,
              'relative flex h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-sm',
              value === option ? selected : idle
            )}
          >
            <option.Icon size={22} strokeWidth={1.75} aria-hidden />
            {option.label}
            {value === option && (
              <Check className="absolute top-2 right-2" size={16} strokeWidth={1.75} aria-hidden />
            )}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Strength({ password }: { password: string }): React.JSX.Element {
  const rules = [
    { label: '8+ characters', met: password.length >= 8 },
    { label: 'a letter', met: /[a-z]/i.test(password) },
    { label: 'a number', met: /\d/.test(password) }
  ]
  const missing = rules.filter((r) => !r.met)
  return (
    <span className="flex items-center gap-3 text-xs text-text-2">
      <span className="flex w-36 gap-1" aria-hidden>
        {rules.map((rule, i) => (
          <span
            key={rule.label}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              i < rules.length - missing.length ? 'bg-primary' : 'bg-track'
            )}
          />
        ))}
      </span>
      {missing.length ? `Still needs ${missing.map((r) => r.label).join(', ')}` : 'Strong enough'}
    </span>
  )
}
export default function VariantA({ deck, onDone }: ProtoProps): React.JSX.Element {
  const { org } = useSession()
  const [stage, setStage] = useState<Stage>('pick')
  const [picked, setPicked] = useState<Activity | null>(null)
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [travel, setTravel] = useState<Option | null>(null)
  const [company, setCompany] = useState<Option | null>(null)
  const [goal, setGoal] = useState(20)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const listTop = useRef(0)
  const flow: Stage[] =
    picked || stage === 'pick' ? ['pick', 'plan', 'goal', 'account'] : ['pick', 'goal', 'account']
  const current = flow.indexOf(stage)
  const full = picked && picked.confirmed >= picked.capacity
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0
  const input = {
    ...form,
    confirmPassword: form.password,
    interests: types,
    freeDays: days,
    hourGoal: goal
  }
  const check = useLiveCheck(signupSchema, input, {})

  const go = (next: Stage, shift: Activity | null = picked): void => {
    const pane = scroller.current
    if (!pane) return
    const back = flow.indexOf(next) < current
    if (stage === 'pick') listTop.current = pane.scrollTop
    pane.dataset.signupA = back ? 'back' : 'forward'
    const swap = (): void => {
      flushSync(() => {
        setPicked(next === 'pick' ? null : shift)
        setStage(next)
        setShow(false)
      })
      pane.scrollTop = next === 'pick' ? listTop.current : 0
      heading.current?.focus({ preventScroll: true })
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      swap()
    } else {
      document.startViewTransition(swap)
    }
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const result = signupSchema.safeParse(input)
    if (!result.success) {
      flushSync(() => check.touchAll())
      event.currentTarget.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
      return
    }
    onDone({
      shiftId: picked?.id ?? null,
      travel: picked ? travel?.label : null,
      company: picked ? company?.label : null,
      goal,
      fullName: result.data.fullName,
      email: result.data.email,
      interests: types,
      freeDays: days
    })
  }

  const narrowed = types.length + days.length > 0
  const rows =
    stage === 'pick'
      ? deck
          .map((shift) => {
            const score = scoreActivity(shift, {
              skills: [],
              interests: types,
              availability: days.map((weekday) => ({ weekday, ...FREE_DAY }))
            }).score
            const baseline = scoreActivity(shift, {
              skills: [],
              interests: [],
              availability: []
            }).score
            return { shift, score, match: narrowed && score > baseline }
          })
          .sort(
            (a, b) =>
              (narrowed ? b.score - a.score : 0) || a.shift.startAt.localeCompare(b.shift.startAt)
          )
          .slice(0, 8)
      : []
  const rerank = (update: () => void): void => withViewTransition(async () => flushSync(update))
  const skip = (
    <button
      type="button"
      className="shrink-0 rounded-sm text-sm font-medium underline decoration-muted-foreground underline-offset-4 hover:decoration-current"
      onClick={() => go(stage === 'account' ? 'account' : 'goal', null)}
    >
      Create an account without a shift
    </button>
  )
  const titles = {
    pick: 'Pick your first shift',
    plan: 'Make your plan',
    goal: 'How many hours this season?',
    account: picked ? (full ? 'Save your place in line' : 'Save your spot') : 'Create your account'
  }
  const descriptions = {
    pick: 'Choose in one tap. Nothing is saved until you create your account.',
    plan: full
      ? 'If a spot opens, you’ll move up automatically and we’ll let you know.'
      : 'We’ll remind you when you sign in during the week before your shift.',
    goal: 'Track hours on your home page. Change your goal any time in your profile.',
    account: picked
      ? full
        ? 'Creating your account adds you to the waitlist.'
        : 'Creating your account signs you up for this shift.'
      : 'Three fields and you’re in. You can choose a shift later.'
  }

  return (
    <div
      ref={scroller}
      className={cn(
        'h-svh overflow-y-auto bg-background [scrollbar-gutter:stable] motion-reduce:[&_button:active]:scale-100',
        stage === 'pick' ? 'pb-16' : 'pb-10'
      )}
    >
      <style>{motion}</style>
      <div className="mx-auto w-full max-w-[52rem] px-6 pt-4 [@media(min-height:720px)]:pt-7">
        <header className="flex h-8 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2">
            <BrandMark size={24} />
            <span className="font-medium">Turnout</span>
            <span className="ml-2 truncate border-l border-input/50 pl-4 text-sm text-text-2">
              {org}
            </span>
            {org === EXAMPLE_ORGANIZATION && (
              <span className="shrink-0 rounded bg-warning-bg px-1.5 text-xs leading-5 font-medium text-warning">
                Example data
              </span>
            )}
          </div>
          {current > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => go(flow[current - 1]!)}>
              <ArrowLeft strokeWidth={1.75} aria-hidden /> Back
            </Button>
          ) : (
            <Link
              className="shrink-0 text-sm text-text-2 underline-offset-4 hover:underline"
              to="/login"
            >
              Already have an account? <span className="font-medium text-foreground">Sign in</span>
            </Link>
          )}
        </header>
        <ol
          aria-label="Sign-up progress"
          className="mt-4 flex gap-2 [@media(min-height:720px)]:mt-6"
        >
          {flow.map((s, i) => (
            <li
              key={s}
              aria-current={s === stage ? 'step' : undefined}
              className={cn(
                'flex-1 text-xs tabular-nums',
                s === stage ? 'font-medium' : 'text-muted-foreground'
              )}
            >
              <span
                className={cn(
                  'mb-1.5 block h-1 rounded-full',
                  i <= current ? 'bg-primary' : 'bg-track'
                )}
              />
              {i + 1}. {stages[s]}
            </li>
          ))}
        </ol>

        <main
          className="mt-4 space-y-4 [view-transition-class:signup-a-step] [@media(min-height:720px)]:mt-6 [@media(min-height:720px)]:space-y-5"
          style={{ viewTransitionName: `signup-a-${stage}` }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 tabIndex={-1} ref={heading} className="text-xl font-medium outline-none">
                {titles[stage]}
              </h1>
              <p className="mt-1 text-sm text-text-2">{descriptions[stage]}</p>
            </div>
            {(stage === 'pick' || picked) && skip}
          </div>
          {picked && (
            <section aria-label="Your pick">
              <ShiftRow shift={picked} summary onClick={() => go('pick')} />
            </section>
          )}

          {stage === 'pick' &&
            (rows.length ? (
              <>
                <div
                  role="group"
                  aria-label="Show matching shifts first (optional)"
                  className="grid grid-cols-[3rem_1fr] items-center gap-y-2 text-sm"
                >
                  <span className="text-xs font-medium text-muted-foreground">Type</span>
                  <div className="grid grid-cols-4 gap-2">
                    {ACTIVITY_TYPES.filter((type) => deck.some((a) => a.type === type)).map(
                      (type) => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={types.includes(type)}
                          className={cn(
                            selectable,
                            'flex h-9 items-center gap-2 rounded-xl pr-2 pl-1.5',
                            types.includes(type) ? selected : idle
                          )}
                          onClick={() => rerank(() => setTypes((old) => toggle(old, type)))}
                        >
                          <TypeMark type={type} size={26} /> {type}
                          {types.includes(type) && (
                            <Check className="ml-auto" size={16} strokeWidth={1.75} aria-hidden />
                          )}
                        </button>
                      )
                    )}
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">Day</span>
                  <div className="flex items-center gap-2">
                    {week
                      .filter((day) => deck.some((a) => new Date(a.startAt).getDay() === day))
                      .map((day) => (
                        <button
                          type="button"
                          key={day}
                          aria-pressed={days.includes(day)}
                          aria-label={WEEKDAYS[day]}
                          className={cn(
                            selectable,
                            'h-8 w-14 rounded-full',
                            days.includes(day) ? cn(selected, 'font-medium') : idle
                          )}
                          onClick={() => rerank(() => setDays((old) => toggle(old, day)))}
                        >
                          {WEEKDAYS[day].slice(0, 3)}
                        </button>
                      ))}
                    {narrowed && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          rerank(() => {
                            setTypes([])
                            setDays([])
                          })
                        }
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
                <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                  {rows.map(({ shift, match }, i) => (
                    <li key={shift.id}>
                      <ShiftRow
                        shift={shift}
                        first={i === 0}
                        match={match}
                        onClick={() => go('plan', shift)}
                      />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-text-2">
                No open shifts right now. Create your account to see new ones on your home page.
              </p>
            ))}
          {stage === 'plan' && picked && (
            <>
              <Choices
                question="How will you get there?"
                options={travelOptions}
                value={travel}
                onSelect={setTravel}
              />
              <Choices
                question="Bringing anyone?"
                options={companyOptions}
                value={company}
                onSelect={setCompany}
              />
              <div className="flex items-center justify-between gap-4 border-t pt-3">
                <p className="text-sm text-text-2" aria-live="polite">
                  {travel && company ? (
                    <>
                      <span className="font-medium text-foreground">
                        {travel.said} {company.said}
                      </span>{' '}
                      to {picked.location} on {fmtDay(picked.startAt)},{' '}
                      {fmtRange(picked.startAt, picked.endAt)}.
                    </>
                  ) : !travel && !company ? (
                    'Choose how you’ll get there and who’s coming.'
                  ) : !travel ? (
                    'Choose how you’ll get there.'
                  ) : (
                    'Choose who’s coming.'
                  )}
                </p>
                <Button data-proto-next disabled={!travel || !company} onClick={() => go('goal')}>
                  That’s my plan <ArrowRight strokeWidth={1.75} aria-hidden />
                </Button>
              </div>
            </>
          )}

          {stage === 'goal' && (
            <>
              <fieldset className="grid grid-cols-4 gap-2">
                <legend className="sr-only">Season goal</legend>
                {goals.map((hoursGoal) => (
                  <label
                    key={hoursGoal}
                    className={cn(
                      selectable,
                      'relative cursor-pointer rounded-xl p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                      goal === hoursGoal ? selected : idle
                    )}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      name="goal"
                      value={hoursGoal}
                      checked={goal === hoursGoal}
                      onChange={() => setGoal(hoursGoal)}
                    />
                    <span className="block text-lg font-medium tabular-nums">{hoursGoal} h</span>
                    {goal === hoursGoal && (
                      <Check
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className="absolute top-3 right-3"
                      />
                    )}
                    <span className="block text-xs text-text-2">
                      {hours > 0
                        ? `About ${Math.ceil(hoursGoal / hours)} shifts like this`
                        : hoursGoal === 20
                          ? 'The usual start'
                          : `${hoursGoal} hours`}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="rounded-2xl border bg-card p-4 dark:[--track:var(--slot-open)] dark:[--pending-a:color-mix(in_srgb,var(--primary)_70%,var(--card))]">
                <TallyMarks approved={0} pending={full ? 0 : hours} goal={goal} intro={false} />
                <p className="mt-2 text-sm text-text-2">
                  {picked && !full
                    ? `This shift counts for ${fmtHours(hours)} h once approved. You’ll have ${fmtHours(Math.max(0, goal - hours))} h left to reach your goal.`
                    : `Each mark represents ${tallyUnit(goal) === 1 ? 'one hour' : tallyUnit(goal) + ' hours'} of volunteering. You have ${goal} h to go.`}
                </p>
              </div>
              <div className="flex justify-end">
                <Button data-proto-next onClick={() => go('account')}>
                  Set my goal <ArrowRight strokeWidth={1.75} aria-hidden />
                </Button>
              </div>
            </>
          )}

          {stage === 'account' && (
            <form
              noValidate
              onSubmit={submit}
              className="space-y-3 [&_[data-slot=field]]:gap-1.5 [@media(min-height:720px)]:space-y-4"
            >
              <FormField label="Full name" error={check.error('fullName')}>
                {(p) => (
                  <Input
                    {...p}
                    autoComplete="name"
                    className="bg-card"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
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
                    className="bg-card"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    onBlur={check.touch('email')}
                  />
                )}
              </FormField>
              <FormField
                label="Password"
                error={check.error('password')}
                hint={<Strength password={form.password} />}
              >
                {(p) => (
                  <span className="relative block">
                    <Input
                      {...p}
                      type={show ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="bg-card pr-10"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      onBlur={check.touch('password')}
                    />
                    <button
                      type="button"
                      className="absolute top-0.5 right-0.5 grid size-8 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                      aria-label={show ? 'Hide password' : 'Show password'}
                      aria-pressed={show}
                      onClick={() => setShow(!show)}
                    >
                      {show ? (
                        <EyeOff size={16} strokeWidth={1.75} aria-hidden />
                      ) : (
                        <Eye size={16} strokeWidth={1.75} aria-hidden />
                      )}
                    </button>
                  </span>
                )}
              </FormField>
              <div className="flex justify-end">
                <Button data-proto-next type="submit">
                  {picked
                    ? full
                      ? 'Create account and join the waitlist'
                      : 'Create account and sign up'
                    : 'Create account'}
                </Button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
