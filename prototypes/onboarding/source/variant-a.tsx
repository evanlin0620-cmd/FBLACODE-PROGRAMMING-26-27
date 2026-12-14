import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  BriefcaseBusiness,
  Check,
  GraduationCap,
  HandHeart,
  Users
} from 'lucide-react'
import { TypeBand, TypeMark } from '@/components/activity'
import { SpotsRow } from '@/components/slots'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fmtDay, fmtTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FREE_DAY, MIN_MATCH, scoreActivity } from '@shared/recommendations'
import { ACTIVITY_TYPES, WEEKDAYS, type ActivityType } from '@shared/types'
import type { ProtoProps } from './host'

export const name = 'The Path'

const motives = [
  {
    label: 'Earn school service hours',
    Icon: GraduationCap,
    goal: 'earn service hours',
    hint: 'You can track approved hours for school.'
  },
  {
    label: 'Give back to my community',
    Icon: HandHeart,
    goal: 'give back locally',
    hint: 'Choose a cause you’d like to support.'
  },
  {
    label: 'Meet people',
    Icon: Users,
    goal: 'meet people',
    hint: 'Pick activities you’d enjoy doing with others.'
  },
  {
    label: 'Build skills for a job',
    Icon: BriefcaseBusiness,
    goal: 'build job skills',
    hint: 'Choose something you’d like to practice.'
  }
]
const week = [1, 2, 3, 4, 5, 6, 0]
const goals = [
  { hours: 1, label: 'Light', detail: 'One 4-hour shift a month' },
  { hours: 2, label: 'Steady', detail: 'One short shift each week' },
  { hours: 4, label: 'Regular', detail: 'One half day each week' },
  { hours: 6, label: 'Dedicated', detail: 'Two 3-hour shifts each week' }
]
const toggle = <Value,>(values: Value[], value: Value): Value[] =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value]

export default function VariantA({ deck, onDone }: ProtoProps): React.JSX.Element {
  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState(0)
  const [why, setWhy] = useState<number | null>(null)
  const [interests, setInterests] = useState<ActivityType[]>([])
  const [freeDays, setFreeDays] = useState<number[]>([])
  const [weeklyHours, setWeeklyHours] = useState(0)
  const [shiftId, setShiftId] = useState<number | null>(null)
  const [reminder, setReminder] = useState<boolean | null>(null)
  const [account, setAccount] = useState({ fullName: '', email: '', password: '' })
  const motive = why === null ? null : motives[why]
  const availability = freeDays.map((weekday) => ({ weekday, ...FREE_DAY }))
  const ranked = deck
    .map((activity) => scoreActivity(activity, { skills: [], interests, availability }))
    .sort((left, right) => right.score - left.score)
  const matches = ranked.slice(0, 3)
  const chosen = matches.find(({ activity }) => activity.id === shiftId)?.activity
  const fits = ranked.filter(({ score }) => score >= MIN_MATCH).length
  const noFit = matches.length > 0 && !fits
  const titles = [
    'Why are you volunteering?',
    'What do you like doing?',
    'Which days are you usually free?',
    'How much time can you give?',
    'Your first shift',
    'Want a reminder?',
    chosen ? 'Save your spot' : 'Save your progress'
  ]
  const subtitles = [
    'Pick the reason that matters most to you.',
    motive?.hint + ' Pick as many as you like.',
    'Pick all that apply. We’ll look between 8 am and 8 pm.',
    'Set a weekly goal to ' + motive?.goal + '. You can change it later.',
    !matches.length
      ? 'No shifts are open right now. You can still save your preferences.'
      : noFit
        ? 'No shift reached ' + MIN_MATCH + '%. Here are the closest options.'
        : 'Choose a shift. Your best match is first.',
    'We’ll remind you the day before so you can free up your spot if plans change.',
    chosen
      ? 'Create an account to keep your goal and sign up for ' + chosen.title + '.'
      : 'Create an account to keep your goal and preferences.'
  ]
  const fields = Object.values(account).filter((value) => value.trim()).length
  const answered = [
    !!motive,
    interests.length > 0,
    freeDays.length > 0,
    !!weeklyHours,
    !!chosen || !matches.length,
    reminder !== null,
    fields === 3
  ][step]
  const fraction =
    step === 1
      ? interests.length / 10
      : step === 2
        ? freeDays.length / 9
        : step === 6
          ? fields / 3
          : answered
            ? 0.8
            : 0
  const progress = (step + fraction) / titles.length
  const fitCount = deck.length
    ? `${fits} of ${deck.length} at ${MIN_MATCH}% or higher`
    : 'No open shifts yet'
  const promise = `I’ll give ${weeklyHours} ${weeklyHours === 1 ? 'hour' : 'hours'} a week to ${motive?.goal}.`
  const feedback = [
    motive?.hint ?? 'Your answers will help us find a first shift.',
    interests.length
      ? interests.length + ' selected · ' + fitCount
      : 'Choose at least one interest.',
    freeDays.length
      ? freeDays.length + (freeDays.length === 1 ? ' free day · ' : ' free days · ') + fitCount
      : 'Choose at least one day.',
    weeklyHours ? promise : 'Start with a goal you can keep.',
    chosen
      ? 'Selected: ' + chosen.title
      : matches.length
        ? fitCount
        : 'We’ll keep your weekly goal.',
    reminder === null
      ? chosen?.title
      : reminder
        ? 'Reminder set for the day before.'
        : 'No reminder for this shift.',
    promise
  ][step]

  function pick(index: number): void {
    if (step === 0 && motives[index]) setWhy(index)
    if (step === 1 && ACTIVITY_TYPES[index]) {
      setInterests(toggle(interests, ACTIVITY_TYPES[index]))
      setShiftId(null)
    }
    if (step === 2 && week[index] !== undefined) {
      setFreeDays(toggle(freeDays, week[index]))
      setShiftId(null)
    }
    if (step === 3 && goals[index]) setWeeklyHours(goals[index].hours)
    if (step === 4 && matches[index]) setShiftId(matches[index].activity.id)
    if (step === 5 && index < 2) setReminder(index === 0)
  }

  function next(): void {
    if (answered && step < 6) setStep(step === 4 && !chosen ? 6 : step + 1)
  }

  useEffect(() => {
    heading.current?.focus()
  }, [step])
  useEffect(() => {
    function shortcut(event: KeyboardEvent): void {
      if (step === 6 || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if ((event.target as HTMLElement).closest('[data-prototype-switcher]')) return
      if (/^[1-8]$/.test(event.key)) {
        pick(Number(event.key) - 1)
        heading.current?.focus()
      } else if (event.key === 'Enter' && !(event.target as HTMLElement).closest('button')) {
        event.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  const choiceClass = (selected: boolean): string =>
    cn(
      'flex min-h-14 items-center gap-3 rounded-xl border bg-card px-4 text-left font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      selected
        ? 'border-primary bg-primary/5 ring-1 ring-primary'
        : 'hover:border-text-2 hover:bg-muted'
    )
  function choice(index: number, selected: boolean, content: React.ReactNode): React.JSX.Element {
    return (
      <button
        key={index}
        type="button"
        aria-pressed={selected}
        onClick={(event) => {
          pick(index)
          if (event.detail) heading.current?.focus()
        }}
        className={choiceClass(selected)}
      >
        <kbd className="grid size-6 shrink-0 place-items-center rounded-md border text-xs text-text-2">
          {index + 1}
        </kbd>
        {content}
        {selected && <Check aria-hidden className="ml-auto size-5 text-primary" />}
      </button>
    )
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col px-6 pt-4 pb-16">
      <header className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            step ? setStep(step === 6 && !chosen ? 4 : step - 1) : navigate('/login')
          }
        >
          <ArrowLeft /> Back
        </Button>
        <div
          role="progressbar"
          aria-label="Sign-up progress"
          aria-valuenow={Math.round(progress * 100)}
          className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full origin-left rounded-full bg-primary transition-transform duration-200"
            style={{ transform: 'scaleX(' + progress + ')' }}
          />
        </div>
        <span className="text-sm text-text-2 tabular-nums">{step + 1} / 7</span>
      </header>
      <form
        className="my-auto grid min-w-0 gap-4 py-3 [@media(max-height:680px)]:gap-3 [@media(max-height:680px)]:py-1"
        onSubmit={(event) => {
          event.preventDefault()
          if (step !== 6) return next()
          if (answered)
            onDone({
              motivation: motive?.label,
              interests,
              freeDays,
              availability,
              weeklyHours,
              shiftId: chosen?.id ?? null,
              shiftTitle: chosen?.title ?? null,
              reminder,
              fullName: account.fullName.trim(),
              email: account.email.trim(),
              passwordProvided: !!account.password
            })
        }}
      >
        <div className="text-center">
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-serif text-3xl font-semibold tracking-tight outline-none"
          >
            {titles[step]}
          </h1>
          <p className="mt-1 text-sm text-pretty text-text-2">{subtitles[step]}</p>
        </div>
        <div
          className={cn(
            'grid min-w-0 grid-cols-1 gap-2.5',
            (step === 1 || step === 2) && 'grid-cols-2'
          )}
        >
          {step === 0 &&
            motives.map(({ label, Icon }, index) =>
              choice(
                index,
                why === index,
                <>
                  <Icon className="size-5 text-text-2" />
                  {label}
                </>
              )
            )}
          {step === 1 &&
            ACTIVITY_TYPES.map((type, index) =>
              choice(
                index,
                interests.includes(type),
                <>
                  <TypeMark type={type} />
                  {type}
                </>
              )
            )}
          {step === 2 &&
            week.map((day, index) => choice(index, freeDays.includes(day), WEEKDAYS[day]))}
          {step === 3 &&
            goals.map(({ hours, label, detail }, index) =>
              choice(
                index,
                weeklyHours === hours,
                <>
                  <span className="w-24 tabular-nums">{hours} h / week</span>
                  <span className="py-1">
                    {label}
                    <span className="block text-sm font-normal text-text-2">{detail}</span>
                  </span>
                </>
              )
            )}
          {step === 4 &&
            matches.map(({ activity, score, factors }, index) => {
              const selected = activity.id === chosen?.id
              const expanded = chosen ? selected : index === 0
              const reasons = [...factors]
                .reverse()
                .sort((left, right) => Number(right.points > 0) - Number(left.points > 0))
                .slice(0, 2)
              return (
                <button
                  key={activity.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={(event) => {
                    pick(index)
                    if (event.detail) heading.current?.focus()
                  }}
                  className={cn(
                    choiceClass(selected),
                    'block min-h-0 overflow-hidden px-0',
                    index === 0 && !noFit && 'animate-enter'
                  )}
                >
                  {expanded && (
                    <TypeBand type={activity.type} className="h-11" badge={score + '% match'} />
                  )}
                  <span className="flex items-center gap-3 px-4 py-2">
                    <kbd className="text-xs text-text-2">{index + 1}</kbd>
                    <span className="min-w-0 flex-1 truncate">{activity.title}</span>
                    <span className="text-sm font-normal text-text-2">
                      {fmtDay(activity.startAt)} · {fmtTime(activity.startAt)}
                    </span>
                    {!expanded && <span className="text-sm tabular-nums">{score}%</span>}
                    {selected && <Check className="size-5 text-primary" />}
                  </span>
                  {expanded && (
                    <span className="grid gap-2 px-4 pb-3 text-sm font-normal text-text-2">
                      <span>
                        {activity.location} · {fmtTime(activity.startAt)}–{fmtTime(activity.endAt)}
                      </span>
                      <span className="flex flex-wrap gap-x-4">
                        {reasons.map((factor) => (
                          <span key={factor.label} className="flex items-center gap-1">
                            {factor.points > 0 && <Check className="size-4" />}
                            {factor.note}
                          </span>
                        ))}
                      </span>
                      <SpotsRow {...activity} />
                    </span>
                  )}
                </button>
              )
            })}
          {step === 5 && (
            <>
              {choice(
                0,
                reminder === true,
                <>
                  <Bell className="size-5" />
                  Remind me the day before
                </>
              )}
              {choice(
                1,
                reminder === false,
                <>
                  <BellOff className="size-5" />
                  No reminder
                </>
              )}
            </>
          )}
          {step === 6 &&
            (['fullName', 'email', 'password'] as const).map((field, index) => (
              <label key={field} className="grid gap-1 text-sm font-medium">
                {['Name', 'Email', 'Password'][index]}
                <Input
                  required
                  type={field === 'fullName' ? 'text' : field}
                  autoComplete={['name', 'email', 'new-password'][index]}
                  className="h-11 bg-card"
                  value={account[field]}
                  onChange={(event) => setAccount({ ...account, [field]: event.target.value })}
                />
              </label>
            ))}
        </div>
        <p role="status" className="truncate text-center text-sm text-text-2">
          <strong className="font-medium text-foreground">Fits you · </strong>
          {feedback}
        </p>
        <Button type="submit" size="lg" className="h-12 w-full" disabled={!answered}>
          {step === 6 ? titles[step] : 'Continue'} <ArrowRight />
          <kbd className="ml-1 text-xs opacity-80">Enter</kbd>
        </Button>
      </form>
    </main>
  )
}
