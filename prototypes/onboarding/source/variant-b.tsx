/**
 * PROTOTYPE, throwaway. Variant B, "First win": value before any question.
 * Shifts first (one tap holds one), then the plan said back (Gollwitzer implementation intention),
 * then name/email/password framed as not losing the spot, then an optional tuning step.
 * Nothing here writes; onDone hands the state to the host.
 */
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, Bike, Bus, CalendarPlus, Car, CarTaxiFront, Check, Footprints, User, UserPlus, Users, type LucideIcon } from 'lucide-react'
import { toIcs } from '@shared/calendar'
import { FREE_DAY, scoreActivity } from '@shared/recommendations'
import { signupSchema } from '@shared/schemas'
import { ACTIVITY_TYPES, WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { BrandMark } from '@/components/brand-mark'
import { TypeMark } from '@/components/activity'
import { FormField } from '@/components/form'
import { Slots } from '@/components/slots'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fmtTime, nowStamp, spotsLabel } from '@/lib/format'
import { useLiveCheck } from '@/lib/hooks'
import { cn, withViewTransition } from '@/lib/utils'
import type { ProtoProps } from './host'

export const name = 'First win'

type Stage = 'list' | 'plan' | 'account' | 'tune'
const STAGES: { key: Stage; label: string }[] = [
  { key: 'list', label: 'Pick a shift' },
  { key: 'plan', label: 'Make the plan' },
  { key: 'account', label: 'Save your spot' },
  { key: 'tune', label: 'Tune your shifts' }
]

const TRANSPORT: { key: string; label: string; Icon: LucideIcon; said: string }[] = [
  { key: 'walk', label: 'Walk', Icon: Footprints, said: 'walking' },
  { key: 'bike', label: 'Bike', Icon: Bike, said: 'by bike' },
  { key: 'bus', label: 'Bus', Icon: Bus, said: 'by bus' },
  { key: 'ride', label: 'Ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { key: 'drive', label: 'Drive', Icon: Car, said: 'driving' }
]
const COMPANY: { key: string; label: string; Icon: LucideIcon; said: string }[] = [
  { key: 'solo', label: 'Just me', Icon: User, said: 'on your own' },
  { key: 'friend', label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { key: 'family', label: 'Family', Icon: Users, said: 'with family' }
]

const LONG_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
const SHORT_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const dayOf = (a: Activity): number => new Date(a.startAt).getDay()
/** "Saturday, Dec 19 · 9:00 AM at St. Mark's Kitchen" */
const sayPlan = (a: Activity): string => `${LONG_DAY.format(new Date(a.startAt))} · ${fmtTime(a.startAt)} at ${a.location}`

const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

function Chip({ on, onClick, label, children }: { on: boolean; onClick: () => void; label?: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm outline-none transition-[background-color,border-color,color,scale] duration-150 ease-snappy focus-visible:ring-[3px] focus-visible:ring-ring/50 not-focus-visible:active:scale-95',
        on ? 'border-foreground bg-foreground text-background' : 'bg-card text-text-2 hover:border-input hover:text-foreground'
      )}
    >
      {on && <Check className="size-3.5" strokeWidth={2.5} aria-hidden />}
      {children}
    </button>
  )
}

/** A big tappable choice for the plan questions. */
function Choice({ on, onClick, Icon, children }: { on: boolean; onClick: () => void; Icon: LucideIcon; children: React.ReactNode }): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl border text-sm outline-none transition-[background-color,border-color,color,scale] duration-150 ease-snappy focus-visible:ring-[3px] focus-visible:ring-ring/50 not-focus-visible:active:scale-[0.97]',
        on ? 'border-foreground bg-foreground text-background' : 'bg-card text-text-2 hover:border-input hover:text-foreground'
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      {children}
    </button>
  )
}

/**
 * The held shift. `fresh` is the one motion moment: the green stroke draws across the top (like the sign-up sheet's
 * tally stroke), your mark lands in the slots, and the card holds a faint green wash that fades. Reduced motion
 * skips straight to the end state, which is the same card.
 */
function HeldCard({ a, fresh, compact }: { a: Activity; fresh?: boolean; compact?: boolean }): React.JSX.Element {
  return (
    <section
      aria-label="Your held spot"
      className={cn('relative overflow-hidden rounded-2xl border bg-card', compact ? 'p-4' : 'p-5', fresh && 'animate-flash')}
    >
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-1 bg-primary', fresh && 'animate-strike')} />
      <p className="flex items-center gap-1.5 text-sm font-medium text-success-fg">
        <Check className="size-4" strokeWidth={2.5} aria-hidden /> Spot held
      </p>
      <div className="mt-2 flex items-start gap-3">
        <TypeMark type={a.type} size={compact ? 32 : 40} />
        <div className="min-w-0">
          <h2 className="text-[15px] font-medium">{a.title}</h2>
          <p className="mt-0.5 text-sm text-text-2">{sayPlan(a)}</p>
        </div>
      </div>
      <div className={cn('mt-3 flex items-center gap-3', fresh && 'animate-tick')}>
        <Slots filled={Math.min(a.capacity, a.confirmed + 1)} total={a.capacity} label="Your spot is one of the filled marks" />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">You’re one of {Math.min(a.capacity, a.confirmed + 1)}</span>
      </div>
    </section>
  )
}

export default function VariantB({ deck, onDone }: ProtoProps): React.JSX.Element {
  const [stage, setStage] = useState<Stage>('list')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [held, setHeld] = useState<Activity | null>(null)
  const [how, setHow] = useState<string | null>(null)
  const [who, setWho] = useState<string | null>(null)
  const [cal, setCal] = useState(false)
  const [acct, setAcct] = useState({ fullName: '', email: '', password: '' })
  const [interests, setInterests] = useState<ActivityType[]>([])
  const [free, setFree] = useState<number[]>([])
  const head = useRef<HTMLHeadingElement>(null)
  const step = STAGES.findIndex((s) => s.key === stage)

  const values = { ...acct, confirmPassword: acct.password, interests: [], freeDays: [] }
  const check = useLiveCheck(signupSchema, values, {})

  // Each stage is a new screen: move focus to its heading so keyboard and screen-reader users start there.
  useEffect(() => head.current?.focus(), [stage])

  // Re-rank by the same scoring the dashboard uses; the chips are the profile. A shift "matches" when it scores
  // above what a person with no picks would get, so unpicked shifts aren't called a fit.
  const active = types.length + days.length > 0
  const profile = (i: ActivityType[], d: number[]) => ({ skills: [], interests: i, availability: d.map((weekday) => ({ weekday, ...FREE_DAY })) })
  const open = deck.filter((a) => a.status === 'open' && a.mySignup === null)
  const rows = open
    .map((a) => ({ a, s: scoreActivity(a, profile(types, days)).score, base: scoreActivity(a, profile([], [])).score }))
    .sort((x, y) => (active ? y.s - x.s : 0) || x.a.startAt.localeCompare(y.a.startAt))
    .slice(0, 10)
  const typesIn = ACTIVITY_TYPES.filter((t) => open.some((a) => a.type === t))
  const daysIn = [...new Set(open.map(dayOf))].sort((x, y) => x - y)

  // Chips re-rank inside a view transition so rows slide to their new place (skipped under reduced motion).
  const rerank = (fn: () => void): void => withViewTransition(async () => flushSync(fn))

  const hold = (a: Activity): void => {
    setHeld(a)
    setStage('plan')
  }
  const back = (): void => {
    if (stage === 'plan') setHeld(null)
    setStage(STAGES[step - 1].key)
  }
  const addToCalendar = (a: Activity): void => {
    const blob = new Blob([toIcs({ uid: `held-${a.id}@turnout`, title: a.title, location: a.location, description: a.description, startAt: a.startAt, endAt: a.endAt, now: nowStamp() })], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const link = Object.assign(document.createElement('a'), { href: url, download: `${a.title}.ics` })
    link.click()
    URL.revokeObjectURL(url)
    setCal(true)
  }
  const saveAccount = (e: React.FormEvent): void => {
    e.preventDefault()
    check.touchAll()
    if (!signupSchema.safeParse(values).success) return
    setInterests(types) // what they narrowed by on the first screen carries over as a starting point
    setFree(days)
    setStage('tune')
  }
  const finish = (skipped: boolean): void =>
    onDone({
      heldShift: { id: held!.id, title: held!.title },
      plan: { how, who, addedToCalendar: cal, said: sayPlan(held!) },
      account: { fullName: acct.fullName.trim(), email: acct.email.trim(), password: '[redacted]' },
      tuning: skipped ? { skipped: true } : { skipped: false, interests, freeDays: free }
    })

  const say = [TRANSPORT.find((t) => t.key === how)?.said, COMPANY.find((c) => c.key === who)?.said].filter(Boolean)

  return (
    <div className="min-h-svh bg-background pb-20">
      <div className="mx-auto w-full max-w-3xl px-8 pt-6">
        <header className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[17px] font-medium">
            <BrandMark size={24} /> Turnout
          </p>
          {step > 0 && stage !== 'tune' && (
            <Button variant="ghost" size="sm" onClick={back}>
              <ArrowLeft /> Back
            </Button>
          )}
        </header>
        <ol aria-label="Progress" className="mt-4 flex gap-1.5">
          {STAGES.map((s, i) => (
            <li key={s.key} aria-current={i === step ? 'step' : undefined} className={cn('h-1 flex-1 rounded-full transition-colors duration-200', i <= step ? 'bg-primary' : 'bg-track')}>
              <span className="sr-only">{s.label}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          {step + 1} of {STAGES.length} · {STAGES[step].label}
        </p>

        {stage === 'list' && (
          <main className="mt-5 animate-page">
            <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
              Shifts coming up. Tap one and it’s yours.
            </h1>
            <p className="mt-1 text-sm text-text-2">No account yet. We hold the spot while you finish.</p>

            <div className="mt-4 space-y-2" role="group" aria-label="Narrow the list (optional)">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-12 text-xs text-muted-foreground">Type</span>
                {typesIn.map((t) => (
                  <Chip key={t} on={types.includes(t)} onClick={() => rerank(() => setTypes(flip(types, t)))}>
                    {t}
                  </Chip>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-12 text-xs text-muted-foreground">Day</span>
                {daysIn.map((d) => (
                  <Chip key={d} on={days.includes(d)} label={WEEKDAYS[d]} onClick={() => rerank(() => setDays(flip(days, d)))}>
                    {WEEKDAYS[d].slice(0, 3)}
                  </Chip>
                ))}
                {active && (
                  <Button variant="ghost" size="xs" onClick={() => rerank(() => (setTypes([]), setDays([])))}>
                    Clear
                  </Button>
                )}
              </div>
            </div>

            <ul className="mt-4 divide-y rounded-2xl border bg-card" aria-live="polite">
              {rows.map(({ a, s, base }) => {
                const full = a.confirmed >= a.capacity
                return (
                  <li key={a.id} style={{ viewTransitionName: `shift-${a.id}` }} className="flex items-center gap-4 px-4 py-3">
                    <div className="w-[6.5rem] shrink-0 text-sm tabular-nums">
                      <p className="font-medium">{SHORT_DAY.format(new Date(a.startAt))}</p>
                      <p className="text-text-2">{fmtTime(a.startAt)}</p>
                    </div>
                    <TypeMark type={a.type} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{a.title}</p>
                      <p className="truncate text-sm text-text-2">
                        {a.type} · {a.location}
                      </p>
                      <div className="mt-1 flex items-center gap-3">
                        <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)} />
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">{spotsLabel(a)}</span>
                        {active && s > base && (
                          <span className="flex items-center gap-1 text-xs font-medium text-success-fg">
                            <Check className="size-3.5" strokeWidth={2.5} aria-hidden /> Matches your picks
                          </span>
                        )}
                      </div>
                    </div>
                    <Button aria-label={`Hold my spot: ${a.title}, ${SHORT_DAY.format(new Date(a.startAt))}`} variant={full ? 'outline' : 'default'} onClick={() => hold(a)}>
                      {full ? 'Hold my spot (waitlist)' : 'Hold my spot'}
                    </Button>
                  </li>
                )
              })}
              {rows.length === 0 && <li className="px-4 py-8 text-center text-sm text-text-2">No open shifts right now.</li>}
            </ul>
          </main>
        )}

        {stage === 'plan' && held && (
          <main className="mt-5 animate-page space-y-5">
            <HeldCard a={held} fresh />
            <div>
              <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
                Make it real. Two quick taps.
              </h1>
              <p className="mt-1 text-sm text-text-2">People who decide how they’ll get there show up more often.</p>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">How will you get there?</legend>
              <div className="flex gap-2">
                {TRANSPORT.map((t) => (
                  <Choice key={t.key} on={how === t.key} Icon={t.Icon} onClick={() => setHow(t.key)}>
                    {t.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Bringing anyone?</legend>
              <div className="flex max-w-md gap-2">
                {COMPANY.map((c) => (
                  <Choice key={c.key} on={who === c.key} Icon={c.Icon} onClick={() => setWho(c.key)}>
                    {c.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
            <p className="min-h-5 text-sm" aria-live="polite">
              {how && who && (
                <>
                  <span className="font-medium">Your plan:</span> {sayPlan(held)}, {say.join(', ')}.
                </>
              )}
            </p>
            <div className="flex items-center gap-2">
              <Button disabled={!how || !who} onClick={() => setStage('account')}>
                Lock in my plan
              </Button>
              <Button variant="outline" onClick={() => addToCalendar(held)}>
                {cal ? <Check /> : <CalendarPlus />} {cal ? 'Added to calendar' : 'Add to calendar'}
              </Button>
            </div>
          </main>
        )}

        {stage === 'account' && held && (
          <main className="mt-5 animate-page grid grid-cols-[17rem_1fr] items-start gap-6">
            <HeldCard a={held} compact />
            <form onSubmit={saveAccount} noValidate className="space-y-4">
              <div>
                <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
                  Don’t lose your spot
                </h1>
                <p className="mt-1 text-sm text-text-2">Three things, and {held.title} stays yours.</p>
              </div>
              <FormField label="Full name" error={check.error('fullName')}>
                {(p) => <Input {...p} autoComplete="name" value={acct.fullName} onChange={(e) => setAcct({ ...acct, fullName: e.target.value })} onBlur={check.touch('fullName')} />}
              </FormField>
              <FormField label="Email" error={check.error('email')}>
                {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@example.com" value={acct.email} onChange={(e) => setAcct({ ...acct, email: e.target.value })} onBlur={check.touch('email')} />}
              </FormField>
              <FormField label="Password" error={check.error('password')} hint="8 or more characters, with a letter and a number.">
                {(p) => <Input {...p} type="password" autoComplete="new-password" value={acct.password} onChange={(e) => setAcct({ ...acct, password: e.target.value })} onBlur={check.touch('password')} />}
              </FormField>
              <Button type="submit">Save my spot</Button>
            </form>
          </main>
        )}

        {stage === 'tune' && held && (
          <main className="mt-5 animate-page space-y-5">
            <p className="flex items-center gap-1.5 text-sm font-medium text-success-fg">
              <Check className="size-4" strokeWidth={2.5} aria-hidden /> Saved: {held.title}, {sayPlan(held).split(' at ')[0]}
            </p>
            <div>
              <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
                Tune your next shifts
              </h1>
              <p className="mt-1 text-sm text-text-2">Optional. We use this to put the shifts that fit you first. You can change it any time in your profile.</p>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">What do you like doing?</legend>
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_TYPES.map((t) => (
                  <Chip key={t} on={interests.includes(t)} onClick={() => setInterests(flip(interests, t))}>
                    {t}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Which days are you usually free?</legend>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((w, d) => (
                  <Chip key={w} on={free.includes(d)} onClick={() => setFree(flip(free, d))}>
                    {w}
                  </Chip>
                ))}
              </div>
            </fieldset>
            <div className="flex items-center gap-2">
              <Button onClick={() => finish(false)}>Save and finish</Button>
              <Button variant="ghost" onClick={() => finish(true)}>
                Skip for now
              </Button>
            </div>
          </main>
        )}
      </div>
    </div>
  )
}
