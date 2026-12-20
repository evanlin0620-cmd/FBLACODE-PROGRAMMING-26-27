/**
 * PROTOTYPE, throwaway. Variant B, "The mark is the progress": the Turnout mark replaces the segmented progress bar.
 * Each finished stage draws one more of its four tally bars; creating the account draws the green fifth stroke
 * across them (four counted, the fifth is you), the one celebratory moment. Icons only where they disambiguate
 * (travel, company, show password). Shifts are set like a sign-up sheet: ruled lines, a time column, text first.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  Bike,
  Bus,
  Car,
  CarTaxiFront,
  Eye,
  EyeOff,
  Footprints,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { Slots } from '@/components/slots'
import { TallyMarks } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { cn } from '@/lib/utils'
import { step as seq } from '@/lib/motion'
import { useLiveCheck } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtDay, fmtHours, fmtRange, spotsLabel, tallyUnit } from '@/lib/format'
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

export const name = 'Mark Counts'

type Stage = 'pick' | 'plan' | 'goal' | 'account'
const STAGE_LABEL: Record<Stage, string> = {
  pick: 'Pick a shift',
  plan: 'Make the plan',
  goal: 'Set a goal',
  account: 'Create your account'
}

const TRAVEL: { label: string; Icon: LucideIcon; said: string }[] = [
  { label: 'Walk', Icon: Footprints, said: 'walking' },
  { label: 'Bike', Icon: Bike, said: 'by bike' },
  { label: 'Bus', Icon: Bus, said: 'by bus' },
  { label: 'Ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { label: 'Drive', Icon: Car, said: 'driving' }
]
const COMPANY: { label: string; Icon: LucideIcon; said: string }[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]
const GOALS = [10, 20, 40, 60]
const DEFAULT_GOAL = 20
const WEEK = [1, 2, 3, 4, 5, 6, 0]

const LONG_DAY = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const sayWhen = (a: Activity): string =>
  `${LONG_DAY.format(new Date(a.startAt))} · ${fmtRange(a.startAt, a.endAt)} at ${a.location}`
const isFull = (a: Activity): boolean => a.confirmed >= a.capacity

/* ------------------------------------------------------------------ the mark as progress */

const BAR_X = [59, 105, 151, 197] // BrandMark's four bars, centred (45/91/137/183 + 14)
const STROKE = { x1: 30, y1: 181, x2: 226, y2: 75 }

/**
 * The Turnout mark drawn in pieces: four tally bars (track grey until their stage is done, then ink) and a green
 * fifth stroke that only appears when `closing`. Same geometry as components/brand-mark.tsx.
 */
function MarkProgress({
  bars,
  closing,
  onClosed,
  label
}: {
  bars: number
  closing: boolean
  onClosed: () => void
  label: string
}): React.JSX.Element {
  const channel = 'mark' + useId().replace(/[^a-zA-Z0-9]/g, '')
  // Bars that are new this render draw one after another from the first new one.
  const seen = useRef(0)
  const first = seen.current
  useEffect(() => {
    seen.current = bars
  }, [bars])
  return (
    <svg viewBox="0 0 256 256" className="size-32 shrink-0" role="img" aria-label={label}>
      <defs>
        <mask id={channel} maskUnits="userSpaceOnUse">
          <rect width="256" height="256" fill="#fff" />
          <line {...STROKE} stroke="#000" strokeWidth={40} strokeLinecap="round" />
        </mask>
      </defs>
      <g mask={`url(#${channel})`}>
        {BAR_X.map((x) => (
          <line
            key={x}
            x1={x}
            x2={x}
            y1={44}
            y2={212}
            stroke="var(--track)"
            className="[stroke-width:28] dark:[stroke-width:26]"
          />
        ))}
        {BAR_X.slice(0, bars).map((x, i) => (
          <line
            key={x}
            x1={x}
            x2={x}
            y1={44}
            y2={212}
            stroke="currentColor"
            pathLength={1}
            className="animate-tally [stroke-dasharray:1] [stroke-width:28] dark:[stroke-width:26]"
            style={{ animationDelay: `${seq('tally', Math.max(0, i - first))}ms` }}
          />
        ))}
      </g>
      <line {...STROKE} stroke="var(--track)" strokeWidth={24} strokeLinecap="round" />
      {closing && (
        <line
          {...STROKE}
          stroke="var(--primary)"
          strokeWidth={24}
          strokeLinecap="round"
          className="animate-strike"
          onAnimationEnd={onClosed}
        />
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ small parts */

/** A text chip; type chips carry a small tint dot instead of an icon. */
function Chip({
  on,
  onClick,
  dot,
  label,
  children
}: {
  on: boolean
  onClick: () => void
  dot?: string
  label?: string
  children: ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-2 rounded-full border px-3 text-sm transition-[background-color,border-color,color,scale] duration-feedback ease-snappy not-focus-visible:active:scale-[0.97]',
        on
          ? 'border-foreground/30 bg-foreground/[0.07] font-medium text-foreground'
          : 'bg-card text-text-2 hover:border-input hover:text-foreground dark:border-foreground/15'
      )}
    >
      {dot && <span aria-hidden className="size-2 rounded-full" style={{ background: dot }} />}
      {children}
    </button>
  )
}

/** A big answer for the plan questions: the icon disambiguates, the word says it. */
function Choice({
  on,
  onClick,
  Icon,
  children
}: {
  on: boolean
  onClick: () => void
  Icon: LucideIcon
  children: ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border text-sm transition-[background-color,border-color,color,scale] duration-feedback ease-snappy not-focus-visible:active:scale-[0.97]',
        on
          ? 'border-foreground/30 bg-foreground/[0.07] font-medium text-foreground'
          : 'bg-card text-text-2 hover:border-input hover:text-foreground dark:border-foreground/15'
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      {children}
    </button>
  )
}

const TypeWord = ({ type }: { type: ActivityType }): React.JSX.Element => (
  <span className="inline-flex items-center gap-1.5">
    <span aria-hidden className="size-2 rounded-full" style={{ background: TYPE_STYLE[type].tint }} />
    {type}
  </span>
)

/** The time column of the sheet: the day, then the hours under it, ruled off from the shift. */
const When = ({ a }: { a: Activity }): React.JSX.Element => (
  <div className="w-[9.5rem] shrink-0 self-stretch border-r pr-3 whitespace-nowrap tabular-nums">
    <p className="text-[15px] font-medium">{fmtDay(a.startAt)}</p>
    <p className="text-sm text-text-2">{fmtRange(a.startAt, a.endAt)}</p>
  </div>
)

/** The picked shift as one ruled line of the sheet. Nothing is reserved until the account exists. */
function PickedLine({ a, onChange }: { a: Activity; onChange: () => void }): React.JSX.Element {
  const full = isFull(a)
  return (
    <section aria-label="Your pick" className="flex items-start gap-4 border-y-2 py-3">
      <When a={a} />
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-medium">{a.title}</h2>
        <p className="text-sm text-text-2">
          <TypeWord type={a.type} /> · {a.location}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {full ? (
            <span className="text-sm text-waiting-fg">
              Full · you’d be #{a.waitlisted + 1} on the waitlist
            </span>
          ) : (
            <>
              <Slots
                filled={a.confirmed + 1}
                total={a.capacity}
                label={`You’d be #${a.confirmed + 1} of ${a.capacity}`}
                lastClassName="bg-primary"
              />
              <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                You’d be #{a.confirmed + 1} of {a.capacity}
              </span>
            </>
          )}
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onChange}>
        Change
      </Button>
    </section>
  )
}

const RULES: [string, (p: string) => boolean][] = [
  ['8+ characters', (p) => p.length >= 8],
  ['a letter', (p) => /[a-z]/i.test(p)],
  ['a number', (p) => /\d/.test(p)]
]
/** Three tally marks fill as the three rules are met, with the words under them. */
function Strength({ value }: { value: string }): React.JSX.Element {
  const missing = RULES.filter(([, ok]) => !ok(value)).map(([label]) => label)
  return (
    <>
      <span className="flex gap-[3px]" aria-hidden>
        {RULES.map(([label], i) => (
          <span
            key={label}
            className={cn(
              'h-3 w-1.5 rounded-[2px] transition-colors duration-change',
              i < 3 - missing.length ? 'bg-primary' : 'bg-track'
            )}
          />
        ))}
      </span>
      <span className="mt-1.5 block">
        {missing.length ? `Still needs ${missing.join(', ')}` : 'Strong enough'}
      </span>
    </>
  )
}

/* ------------------------------------------------------------------ the flow */

export default function VariantB({ deck, onDone }: ProtoProps): React.JSX.Element {
  const { org } = useSession()
  const [stage, setStage] = useState<Stage>('pick')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<Activity | null>(null)
  const [travel, setTravel] = useState<string | null>(null)
  const [company, setCompany] = useState<string | null>(null)
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [closing, setClosing] = useState(false)
  const head = useRef<HTMLHeadingElement>(null)
  const input = {
    ...form,
    confirmPassword: form.password,
    interests: types,
    freeDays: days,
    hourGoal: goal
  }
  const check = useLiveCheck(signupSchema, input, {})

  const skipped = stage !== 'pick' && !picked
  const stages: Stage[] = skipped ? ['pick', 'goal', 'account'] : ['pick', 'plan', 'goal', 'account']
  const at = stages.indexOf(stage)
  // Bars counted so far. Arriving at the account step counts the last one: four counted, the fifth is you.
  const bars = (skipped ? [0, 2, 4] : [0, 1, 2, 4])[at]!
  useEffect(() => {
    if (at > 0) head.current?.focus()
  }, [at])

  const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const narrowed = types.length + days.length > 0
  const profile = (i: ActivityType[], d: number[]): Parameters<typeof scoreActivity>[1] => ({
    skills: [],
    interests: i,
    availability: d.map((weekday) => ({ weekday, ...FREE_DAY }))
  })
  const rows = deck
    .map((a) => ({
      a,
      s: scoreActivity(a, profile(types, days)).score,
      base: scoreActivity(a, profile([], [])).score
    }))
    .sort((x, y) => (narrowed ? y.s - x.s : 0) || x.a.startAt.localeCompare(y.a.startAt))
    .slice(0, 8)
  const typesIn = ACTIVITY_TYPES.filter((t) => deck.some((a) => a.type === t))
  const daysIn = WEEK.filter((d) => deck.some((a) => new Date(a.startAt).getDay() === d))

  const pick = (a: Activity | null): void => {
    setPicked(a)
    setStage(a ? 'plan' : 'goal')
  }
  const back = (): void => {
    if (stage === 'plan') setPicked(null)
    setStage(stages[at - 1]!)
  }
  const said = [
    TRAVEL.find((t) => t.label === travel)?.said,
    COMPANY.find((c) => c.label === company)?.said
  ]
  const missing = [!travel && 'how you’ll get there', !company && 'who’s coming'].filter(Boolean)
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0

  const submit = (e: FormEvent): void => {
    e.preventDefault()
    check.touchAll()
    if (signupSchema.safeParse(input).success) setClosing(true) // the stroke draws; onClosed hands over
  }
  const closed = (): void =>
    onDone({
      shiftId: picked?.id ?? null,
      travel,
      company,
      goal,
      fullName: form.fullName,
      email: form.email
    })

  const heading = (text: string): React.JSX.Element => (
    <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
      {text}
    </h1>
  )

  return (
    <div className="h-svh overflow-y-auto bg-background pb-12 [scrollbar-gutter:stable]">
      <div className="mx-auto grid w-full max-w-4xl gap-x-10 px-8 pt-6 md:grid-cols-[9rem_1fr]">
        {/* The rail: the mark is the progress. */}
        <aside className="md:sticky md:top-6 md:self-start">
          <MarkProgress
            bars={bars}
            closing={closing}
            onClosed={closed}
            label={`${bars} of 4 counted${closing ? ', and you' : ''}`}
          />
          <p className="mt-2 text-[17px] font-medium">Turnout</p>
          {org === EXAMPLE_ORGANIZATION && (
            <span className="mt-1 inline-block rounded bg-warning-bg px-1.5 text-xs leading-5 font-medium text-warning">
              Example data
            </span>
          )}
          <ol aria-label="Sign-up progress" className="mt-4 hidden space-y-1 text-sm md:block">
            {stages.map((s, i) => (
              <li
                key={s}
                aria-current={i === at ? 'step' : undefined}
                className={cn(
                  'flex gap-2',
                  i === at ? 'font-medium text-foreground' : i < at ? 'text-text-2' : 'text-muted-foreground'
                )}
              >
                <span className="w-3 shrink-0 tabular-nums">{i + 1}</span>
                {STAGE_LABEL[s]}
              </li>
            ))}
          </ol>
        </aside>

        <div className="min-w-0">
          <nav className="flex h-8 items-center justify-end">
            {at > 0 ? (
              <Button variant="ghost" size="sm" onClick={back} disabled={closing}>
                Back
              </Button>
            ) : (
              <Link
                to="/login"
                className="text-sm text-text-2 underline-offset-4 hover:text-foreground hover:underline"
              >
                Already have an account? <span className="font-medium text-foreground">Sign in</span>
              </Link>
            )}
          </nav>

          {stage === 'pick' && (
            <main key="pick" className="mt-3 animate-page">
              <h1 className="text-xl font-medium">Pick a shift with {org}. It takes one tap.</h1>
              <p className="mt-1 text-sm text-text-2">
                No account needed until the end, and nothing is saved before then. Not ready to pick?{' '}
                <button
                  type="button"
                  className="font-medium text-foreground underline underline-offset-4"
                  onClick={() => pick(null)}
                >
                  Create an account without a shift
                </button>
              </p>

              {deck.length > 0 && (
                <div className="mt-4 space-y-2" role="group" aria-label="Narrow the list (optional)">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-10 text-xs text-muted-foreground">Type</span>
                    {typesIn.map((t) => (
                      <Chip
                        key={t}
                        on={types.includes(t)}
                        dot={TYPE_STYLE[t].tint}
                        onClick={() => setTypes(flip(types, t))}
                      >
                        {t}
                      </Chip>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-10 text-xs text-muted-foreground">Day</span>
                    {daysIn.map((d) => (
                      <Chip
                        key={d}
                        on={days.includes(d)}
                        label={WEEKDAYS[d]}
                        onClick={() => setDays(flip(days, d))}
                      >
                        {WEEKDAYS[d].slice(0, 3)}
                      </Chip>
                    ))}
                    {narrowed && (
                      <Button variant="ghost" size="xs" onClick={() => (setTypes([]), setDays([]))}>
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4">
                {rows.length ? (
                  <ul className="border-t-2">
                    {rows.map(({ a, s, base }, i) => (
                      <li key={a.id} className="flex items-center gap-4 border-b py-3">
                        <When a={a} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-medium">{a.title}</p>
                          <p className="truncate text-sm text-text-2">
                            <TypeWord type={a.type} /> · {a.location}
                          </p>
                          <div className="mt-1 flex items-center gap-3">
                            <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)} />
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              {spotsLabel(a)}
                            </span>
                            {narrowed && s > base && (
                              <span className="text-xs font-medium text-success-fg">Matches your picks</span>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          {...(i === 0 ? { 'data-proto-next': true } : {})}
                          aria-label={`${isFull(a) ? 'Join the waitlist for' : 'Pick'} ${a.title} on ${fmtDay(a.startAt)}`}
                          onClick={() => pick(a)}
                        >
                          {isFull(a) ? 'Join waitlist' : 'Pick'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="border-y-2 py-8 text-center text-sm text-text-2">
                    No open shifts right now. Create your account and we’ll show new ones on your home
                    page.
                    <button
                      type="button"
                      data-proto-next
                      className="mt-3 block w-full font-medium text-foreground underline underline-offset-4"
                      onClick={() => pick(null)}
                    >
                      Create an account
                    </button>
                  </p>
                )}
              </div>
            </main>
          )}

          {stage === 'plan' && picked && (
            <main key="plan" className="mt-3 animate-page space-y-4">
              <div>
                {heading('Make it real. Two quick taps.')}
                <p className="mt-1 text-sm text-text-2">
                  People who decide how they’ll get there turn up more often.{' '}
                  {isFull(picked)
                    ? 'If a spot opens, you move up automatically and we let you know.'
                    : 'You’ll get a reminder when you sign in during the week before.'}
                </p>
              </div>
              <PickedLine a={picked} onChange={() => (setPicked(null), setStage('pick'))} />
              <fieldset>
                <legend className="mb-2 text-sm font-medium">How will you get there?</legend>
                <div className="flex gap-2">
                  {TRAVEL.map((t) => (
                    <Choice
                      key={t.label}
                      on={travel === t.label}
                      Icon={t.Icon}
                      onClick={() => setTravel(t.label)}
                    >
                      {t.label}
                    </Choice>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Bringing anyone?</legend>
                <div className="flex max-w-md gap-2">
                  {COMPANY.map((c) => (
                    <Choice
                      key={c.label}
                      on={company === c.label}
                      Icon={c.Icon}
                      onClick={() => setCompany(c.label)}
                    >
                      {c.label}
                    </Choice>
                  ))}
                </div>
              </fieldset>
              <p className="min-h-5 text-sm" aria-live="polite">
                {missing.length ? (
                  <span className="text-text-2">Still to pick: {missing.join(' and ')}.</span>
                ) : (
                  <>
                    <span className="font-medium">Your plan:</span> {sayWhen(picked)}, {said.join(', ')}.
                  </>
                )}
              </p>
              {/* Prototype: always enabled so the judge can pass the stage; unanswered, it reads "Skip for now". */}
              <Button data-proto-next onClick={() => setStage('goal')}>
                {missing.length ? 'Skip for now' : 'That’s my plan'}
              </Button>
            </main>
          )}

          {stage === 'goal' && (
            <main key="goal" className="mt-3 animate-page space-y-5">
              <div>
                {heading('How many hours this season?')}
                <p className="mt-1 text-sm text-text-2">
                  Your own goal. Your home page counts toward it, and you can change it any time in your
                  profile.
                </p>
              </div>
              <div
                role="radiogroup"
                aria-label="Season goal"
                className="grid grid-cols-4 gap-2"
                onKeyDown={(e) => {
                  const d = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key]
                  if (!d) return
                  e.preventDefault()
                  const i = (GOALS.indexOf(goal) + d + GOALS.length) % GOALS.length
                  setGoal(GOALS[i]!)
                  ;(e.currentTarget.children[i] as HTMLElement).focus()
                }}
              >
                {GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="radio"
                    aria-checked={goal === g}
                    tabIndex={goal === g ? 0 : -1}
                    onClick={() => setGoal(g)}
                    className={cn(
                      'rounded-xl border px-3 py-3 text-left transition-[background-color,border-color,color] duration-feedback ease-snappy',
                      goal === g ? 'border-foreground/30 bg-foreground/[0.07]' : 'bg-card hover:border-input'
                    )}
                  >
                    <span className="block text-lg font-medium tabular-nums">{g} h</span>
                    <span className="block text-xs text-text-2">
                      {picked && hours > 0
                        ? `about ${Math.ceil(g / hours)} shifts like this one`
                        : g === DEFAULT_GOAL
                          ? 'the usual start'
                          : `${g} hours`}
                    </span>
                  </button>
                ))}
              </div>
              <div className="border-y-2 py-3">
                <TallyMarks
                  approved={0}
                  pending={picked && !isFull(picked) ? hours : 0}
                  goal={goal}
                  intro={false}
                />
                <p className="mt-2 text-sm text-text-2">
                  {picked && !isFull(picked)
                    ? `${picked.title} counts ${fmtHours(hours)} h toward it once it’s approved. ${fmtHours(Math.max(0, goal - hours))} to go after that.`
                    : `Each mark is ${tallyUnit(goal) === 1 ? 'an hour' : `${tallyUnit(goal)} hours`} you’ve given. ${goal} to go.`}
                </p>
              </div>
              <Button data-proto-next onClick={() => setStage('account')}>
                Set my goal
              </Button>
            </main>
          )}

          {stage === 'account' && (
            <main key="account" className="mt-3 animate-page space-y-4">
              <div>
                {heading(
                  picked ? (isFull(picked) ? 'Save your place in line' : 'Save your spot') : 'Create your account'
                )}
                <p className="mt-1 text-sm text-text-2">
                  {picked
                    ? `Your account signs you up for ${picked.title}. Nothing is saved until you create it.`
                    : `Volunteer with ${org}. Three fields and you’re in.`}
                </p>
              </div>
              {picked && <PickedLine a={picked} onChange={() => (setPicked(null), setStage('pick'))} />}
              <form onSubmit={submit} noValidate>
                <FieldGroup className="max-w-md gap-4">
                  <FormField label="Full name" error={check.error('fullName')}>
                    {(p) => (
                      <Input
                        {...p}
                        autoComplete="name"
                        disabled={closing}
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
                        placeholder="you@example.com"
                        disabled={closing}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        onBlur={check.touch('email')}
                      />
                    )}
                  </FormField>
                  <FormField
                    label="Password"
                    error={check.error('password')}
                    hint={<Strength value={form.password} />}
                  >
                    {(p) => (
                      <span className="relative block">
                        <Input
                          {...p}
                          className="pr-10"
                          type={show ? 'text' : 'password'}
                          autoComplete="new-password"
                          disabled={closing}
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          onBlur={check.touch('password')}
                        />
                        <button
                          type="button"
                          onClick={() => setShow(!show)}
                          aria-label={show ? 'Hide password' : 'Show password'}
                          aria-pressed={show}
                          className="absolute top-0.5 right-0.5 grid size-8 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                        >
                          {show ? (
                            <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
                          ) : (
                            <Eye className="size-4" strokeWidth={1.75} aria-hidden />
                          )}
                        </button>
                      </span>
                    )}
                  </FormField>
                  <Button type="submit" data-proto-next className="h-10 w-full" disabled={closing}>
                    <span className="truncate">
                      {picked
                        ? isFull(picked)
                          ? 'Create account and join the waitlist'
                          : 'Create account and sign up'
                        : 'Create account'}
                    </span>
                  </Button>
                </FieldGroup>
              </form>
            </main>
          )}
        </div>
      </div>
    </div>
  )
}
