import { useEffect, useRef, useState } from 'react'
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
  Flag,
  Footprints,
  User,
  UserPlus,
  Users
} from 'lucide-react'
import { EXAMPLE_ORGANIZATION, type Activity, type ActivityType } from '@shared/types'
import { hoursBetween } from '@shared/time'
import { TallyMarks } from '@/components/journey'
import { Button } from '@/components/ui/button'
import { fmtHours } from '@/lib/format'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import type { ProtoProps } from './host'
import { AccountForm, type Account } from './variant-c-account'
import { ShiftList } from './variant-c-pick'
import { Ticket, type Answer } from './variant-c-ticket'

export const name = 'Shift Ticket'

const travelChoices = [
  { label: 'Walk', Icon: Footprints },
  { label: 'Bike', Icon: Bike },
  { label: 'Bus', Icon: Bus },
  { label: 'Ride', Icon: CarTaxiFront },
  { label: 'Drive', Icon: Car }
]
const companyChoices = [
  { label: 'Just me', Icon: User },
  { label: 'A friend', Icon: UserPlus },
  { label: 'Family', Icon: Users }
]
const steps = ['Shift', 'Plan', 'Goal', 'Account'] as const
type Stage = (typeof steps)[number]
const goals = [10, 20, 40, 60]

function Choices({
  legend,
  options,
  selected,
  next,
  choose
}: {
  legend: string
  options: Answer[]
  selected: Answer | null
  next: boolean
  choose: (answer: Answer, source: HTMLElement) => void
}): React.JSX.Element {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((answer, i) => (
          <button
            type="button"
            key={answer.label}
            aria-pressed={selected?.label === answer.label}
            data-proto-next={(next && i === 0) || undefined}
            onClick={(event) =>
              choose(answer, event.currentTarget.firstElementChild as HTMLElement)
            }
            className="rounded-lg border bg-card px-3.5 py-3 text-sm transition-colors duration-feedback ease-snappy hover:border-input aria-pressed:border-input aria-pressed:bg-accent lg:px-4 lg:py-4"
          >
            <span className="flex items-center gap-2">
              <answer.Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {answer.label}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function VariantC({ deck, onDone }: ProtoProps): React.JSX.Element {
  const { org } = useSession()
  const [stage, setStage] = useState<Stage>('Shift')
  const [shift, setShift] = useState<Activity | null>(null)
  const [travel, setTravel] = useState<Answer | null>(null)
  const [company, setCompany] = useState<Answer | null>(null)
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [goal, setGoal] = useState(20)
  const [printedGoal, setPrintedGoal] = useState<number | null>(null)
  const [account, setAccount] = useState<Account>({ fullName: '', email: '', password: '' })
  const [stamping, setStamping] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStage = useRef<Stage>(stage)
  const transferId = useRef(0)
  const goalOptions = useRef<HTMLFieldSetElement>(null)
  const skipped = stage !== 'Shift' && !shift
  const route = skipped ? steps.filter((s) => s !== 'Plan') : [...steps]
  const stepIndex = route.indexOf(stage)
  const full = shift && shift.confirmed >= shift.capacity
  const hours = shift ? hoursBetween(shift.startAt, shift.endAt) : 0

  useEffect(() => {
    if (previousStage.current === stage) return
    previousStage.current = stage
    container.current?.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [stage])

  function pick(value: Activity | null): void {
    setShift(value)
    setTravel(null)
    setCompany(null)
    setStage(value ? 'Plan' : stage === 'Account' ? 'Account' : 'Goal')
  }
  function changeShift(): void {
    setShift(null)
    setTravel(null)
    setCompany(null)
    setStage('Shift')
  }
  function back(): void {
    if (route[stepIndex - 1] === 'Shift') changeShift()
    else setStage(route[stepIndex - 1]!)
  }

  // Name only the chosen answer for this transfer. Other controls stay still.
  function printAnswer(source: HTMLElement, slot: string, update: () => void): void {
    if (
      typeof document.startViewTransition !== 'function' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      update()
      return
    }
    const transfer = 'ticket-print-' + ++transferId.current
    let target: HTMLElement | null = null
    source.style.viewTransitionName = transfer
    const transition = document.startViewTransition(() => {
      if (source.style.viewTransitionName === transfer) source.style.viewTransitionName = ''
      flushSync(update)
      target =
        container.current?.querySelector<HTMLElement>('[data-ticket-print="' + slot + '"]') ?? null
      if (target) target.style.viewTransitionName = transfer
    })
    void transition.finished.finally(() => {
      if (target?.style.viewTransitionName === transfer) target.style.viewTransitionName = ''
    })
  }

  async function finish(person: Pick<Account, 'fullName' | 'email'>): Promise<void> {
    const result = {
      shiftId: shift?.id ?? null,
      travel: travel?.label ?? null,
      company: company?.label ?? null,
      goal,
      ...person,
      interests: types,
      freeDays: days
    }
    if (
      typeof document.startViewTransition === 'function' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      flushSync(() => setStamping(true))
      const stamp = container.current?.querySelector('.ticket-c-stamp')
      await Promise.allSettled(
        (stamp?.getAnimations() ?? []).map((animation) => animation.finished)
      )
    }
    if (container.current) onDone(result)
  }
  const title =
    stage === 'Shift'
      ? 'Pick your first shift.'
      : stage === 'Plan'
        ? 'Make your plan.'
        : stage === 'Goal'
          ? 'Set your season goal.'
          : shift
            ? full
              ? 'Save your place in line.'
              : 'Save your spot.'
            : 'Create your account.'
  const description =
    stage === 'Shift'
      ? 'Choose a shift in one tap. Nothing is saved until you create your account.'
      : stage === 'Plan'
        ? full
          ? 'If a spot opens, you move up the waitlist automatically. We’ll let you know.'
          : 'Decide how you’ll get there and who’s coming. You’ll see a reminder when you sign in the week before.'
        : stage === 'Goal'
          ? 'How many hours would you like to volunteer? Track your progress at home and change your goal any time.'
          : shift
            ? 'Creating your account ' +
              (full ? 'adds you to the waitlist for ' : 'signs you up for ') +
              shift.title +
              '.'
            : 'Create your volunteer account and choose a shift when you’re ready.'
  return (
    <div
      ref={container}
      className="h-svh overflow-y-auto bg-background text-foreground [scrollbar-gutter:stable]"
      inert={stamping || undefined}
    >
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .ticket-c-stamp { animation: ticket-c-press var(--vt-move) var(--ease-snappy) both; }
          @keyframes ticket-c-press { from { transform: scale(1.015) rotate(-0.6deg); } 55% { transform: scale(.988); } to { transform: none; } }
        }
      `}</style>
      <div className="mx-auto max-w-[1192px] px-5 pb-16 sm:px-8 lg:px-10">
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-foreground/20 py-2 lg:min-h-20">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium lg:text-lg">{org}</span>
            {org === EXAMPLE_ORGANIZATION && (
              <span className="rounded bg-warning-bg px-1.5 py-0.5 text-[11px] text-warning">
                Example data
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-text-2 lg:text-sm">
            {!skipped && (
              <button
                type="button"
                data-proto-next={(!deck.length && stage === 'Shift') || undefined}
                className="underline underline-offset-4 hover:text-foreground"
                onClick={() => pick(null)}
              >
                Create an account without a shift
              </button>
            )}
            {stage === 'Shift' ? (
              <Link className="font-medium text-foreground" to="/login">
                Sign in
              </Link>
            ) : (
              <button
                type="button"
                className="inline-flex items-center gap-1 font-medium text-foreground"
                onClick={back}
              >
                <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
                Back
              </button>
            )}
          </div>
        </header>
        <div className="mt-3 grid items-start gap-3 lg:mt-10 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] lg:gap-14">
          <Ticket
            shift={shift}
            skipped={skipped}
            travel={travel}
            company={company}
            goal={printedGoal}
            fullName={account.fullName.trim()}
            stamping={stamping}
            change={changeShift}
          />
          <main className="min-w-0 lg:col-start-1 lg:row-start-1">
            <ol aria-label="Sign-up progress" className="flex max-w-md items-center gap-2">
              {route.map((label, i) => (
                <li
                  key={label}
                  aria-current={stage === label ? 'step' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 text-xs',
                    i <= stepIndex ? 'font-medium text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {i > 0 && <span aria-hidden className="mr-0.5 h-px w-3 bg-input/60 sm:w-5" />}
                  <span
                    className={cn(
                      'grid size-5 place-items-center rounded-full border font-mono text-[10px]',
                      i === stepIndex
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input/50'
                    )}
                  >
                    {i < stepIndex ? (
                      <Check strokeWidth={1.75} aria-hidden className="size-3" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
            <h1
              ref={heading}
              tabIndex={-1}
              className="mt-3 font-serif text-[34px] leading-[1.06] tracking-[-0.025em] outline-none lg:mt-7 lg:text-[48px]"
            >
              {title}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-5 text-text-2 lg:mt-2">{description}</p>
            {stage === 'Shift' && (
              <ShiftList
                deck={deck}
                types={types}
                days={days}
                setTypes={setTypes}
                setDays={setDays}
                pick={pick}
              />
            )}
            {stage === 'Plan' && (
              <div className="mt-4 grid gap-4 lg:mt-7 lg:gap-6">
                <Choices
                  legend="How will you get there?"
                  options={travelChoices}
                  selected={travel}
                  next={!travel}
                  choose={(value, source) => printAnswer(source, 'travel', () => setTravel(value))}
                />
                <Choices
                  legend="Bringing anyone?"
                  options={companyChoices}
                  selected={company}
                  next={!!travel && !company}
                  choose={(value, source) =>
                    printAnswer(source, 'company', () => setCompany(value))
                  }
                />
                <div className="flex flex-wrap items-center gap-3 border-t pt-3 lg:pt-5">
                  <Button
                    disabled={!travel || !company}
                    data-proto-next={(!!travel && !!company) || undefined}
                    onClick={() => setStage('Goal')}
                  >
                    That’s my plan <ArrowRight strokeWidth={1.75} aria-hidden />
                  </Button>
                  <p aria-live="polite" className="text-xs text-text-2">
                    {!travel
                      ? 'Choose how you’ll get there.'
                      : !company
                        ? 'Choose who’s coming.'
                        : travel.label + ' · ' + company.label}
                  </p>
                </div>
              </div>
            )}
            {stage === 'Goal' && (
              <div className="mt-5 max-w-xl lg:mt-7">
                <fieldset ref={goalOptions} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <legend className="sr-only">Hours this season</legend>
                  {goals.map((value) => (
                    <button
                      key={value}
                      aria-pressed={value === goal}
                      onClick={(event) =>
                        printAnswer(
                          event.currentTarget.firstElementChild as HTMLElement,
                          'goal',
                          () => {
                            setGoal(value)
                            setPrintedGoal(value)
                          }
                        )
                      }
                      className="rounded-lg border bg-card px-3 py-3 text-left hover:border-input aria-pressed:border-input aria-pressed:bg-accent"
                    >
                      <span className="inline-flex items-baseline gap-1 text-sm">
                        <span className="font-serif text-2xl">{value}</span> hours
                      </span>
                      <span className="mt-1 block text-xs text-text-2">
                        {hours
                          ? 'About ' + Math.ceil(value / hours) + ' shifts'
                          : value === 20
                            ? 'Usual starting goal'
                            : 'Season total'}
                      </span>
                    </button>
                  ))}
                </fieldset>
                <div className="my-4 border-y py-3 lg:my-6 lg:py-5">
                  <TallyMarks
                    approved={0}
                    pending={shift && !full ? hours : 0}
                    goal={goal}
                    intro={false}
                  />
                  <p className="mt-2 text-sm text-text-2">
                    {shift && !full
                      ? 'Once approved, this shift counts ' +
                        fmtHours(hours) +
                        ' hours toward your goal.'
                      : 'Your approved volunteer hours count toward this goal.'}
                  </p>
                </div>
                <Button
                  data-proto-next
                  onClick={() => {
                    const selection = goalOptions.current?.querySelector<HTMLElement>(
                      '[aria-pressed="true"] > span'
                    )
                    if (printedGoal === goal || !selection) setStage('Account')
                    else
                      printAnswer(selection, 'goal', () => {
                        setPrintedGoal(goal)
                        setStage('Account')
                      })
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Flag className="size-4" strokeWidth={1.75} aria-hidden />
                    Set my goal
                  </span>
                </Button>
              </div>
            )}
            {stage === 'Account' && (
              <AccountForm
                account={account}
                setAccount={setAccount}
                stamping={stamping}
                submit={finish}
                actionLabel={
                  shift
                    ? full
                      ? 'Create account and join the waitlist'
                      : 'Create account and sign up'
                    : 'Create account'
                }
              />
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
