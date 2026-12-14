/**
 * PROTOTYPE Variant C, "Season pledge": no wizard. One fill-in-the-blanks pledge (Duolingo's goal commitment as a
 * sentence the person writes), beside a live projection: the tally marks the goal will take, the date you'd reach it
 * at that pace, and the first shift that starts week one. Signing your name on the sheet is the account step.
 */
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TypeBand } from '@/components/activity'
import { TallyMarks } from '@/components/journey'
import { cn } from '@/lib/utils'
import { fmtDay, fmtTime } from '@/lib/format'
import { FREE_DAY, MIN_MATCH, scoreActivity } from '@shared/recommendations'
import { hoursBetween } from '@shared/time'
import { ACTIVITY_TYPES, WEEKDAYS, type ActivityType } from '@shared/types'
import type { ProtoProps } from './host'

export const name = 'Season pledge'

const WHY = ['my school service hours', 'my community', 'meeting people', 'job skills'] as const
const GOALS = [20, 40, 60, 100]
const PACE = [1, 2, 4, 6]
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const DATE = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' })

/** A blank in the pledge: a row of choices that reads as part of the sentence. */
function Blank<V extends string | number>({
  label,
  options,
  value,
  onPick,
  show = String
}: {
  label: string
  options: readonly V[]
  value: V | V[] | null
  onPick: (v: V) => void
  show?: (v: V) => ReactNode
}): React.JSX.Element {
  const on = (v: V): boolean => (Array.isArray(value) ? value.includes(v) : value === v)
  return (
    <span role="group" aria-label={label} className="inline-flex flex-wrap gap-1.5 align-middle">
      {options.map((v) => (
        <button
          key={String(v)}
          type="button"
          aria-pressed={on(v)}
          onClick={() => onPick(v)}
          className={cn(
            'border-b-2 px-2 py-0.5 font-sans text-[15px] leading-7 transition-colors',
            on(v)
              ? 'border-primary bg-primary/10 font-medium text-foreground'
              : 'border-dashed border-border text-text-2 hover:border-foreground hover:text-foreground'
          )}
        >
          {show(v)}
        </button>
      ))}
    </span>
  )
}

export default function VariantC({ deck, onDone }: ProtoProps): React.JSX.Element {
  const [why, setWhy] = useState<(typeof WHY)[number] | null>(null)
  const [goal, setGoal] = useState<number | null>(null)
  const [pace, setPace] = useState<number | null>(null)
  const [days, setDays] = useState<number[]>([])
  const [likes, setLikes] = useState<ActivityType[]>([])
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const flip = <V,>(list: V[], v: V): V[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const profile = {
    skills: [],
    interests: likes,
    availability: days.map((weekday) => ({ weekday, ...FREE_DAY }))
  }
  const ranked = deck
    .map((a) => scoreActivity(a, profile))
    .sort((x, y) => y.score - x.score || x.activity.startAt.localeCompare(y.activity.startAt))
  const first = days.length + likes.length > 0 ? ranked[0] : undefined
  const [pick, setPick] = useState<number | null>(null)
  const chosen = ranked.find((r) => r.activity.id === pick) ?? first

  const target = goal ?? 40
  const weeks = pace ? Math.ceil(target / pace) : null
  const reach = weeks ? new Date(Date.now() + weeks * 7 * 864e5) : null
  const firstHours = chosen ? hoursBetween(chosen.activity.startAt, chosen.activity.endAt) : 0
  const filled = [why, pace, days.length || null, likes.length || null].filter(Boolean).length
  const ready = filled === 4 && chosen && form.fullName.trim() && form.email.includes('@') && form.password.length >= 8

  return (
    <div className="mx-auto grid min-h-svh max-w-[1120px] grid-cols-[minmax(0,1fr)_380px] gap-10 px-10 py-12 max-[1100px]:gap-6 max-[1100px]:px-6">
      {/* The pledge: every blank is one decision; the projection beside it answers each one at once. */}
      <section aria-labelledby="pledge-title">
        <p className="text-sm text-text-2">Volunteer with Turnout · {filled} of 4 blanks filled</p>
        <h1 id="pledge-title" className="mt-2 font-serif text-[34px] leading-tight tracking-[-0.01em]">
          Make your season pledge
        </h1>
        <div className="mt-8 space-y-6 font-serif text-[22px] leading-[2.1]">
          <p>
            I’m volunteering for{' '}
            <Blank label="Why you’re volunteering" options={WHY} value={why} onPick={setWhy} />
            {why === 'my school service hours' && (
              <>
                , and I need{' '}
                <Blank
                  label="Hours you need"
                  options={GOALS}
                  value={goal}
                  onPick={setGoal}
                  show={(g) => `${g} hours`}
                />
              </>
            )}
          </p>
          <p>
            I’ll give{' '}
            <Blank
              label="Hours a week"
              options={PACE}
              value={pace}
              onPick={setPace}
              show={(h) => `${h} h`}
            />{' '}
            a week, usually on{' '}
            <Blank
              label="Days you’re free"
              options={WEEK}
              value={days}
              onPick={(d) => setDays(flip(days, d))}
              show={(d) => WEEKDAYS[d].slice(0, 3)}
            />
          </p>
          <p>
            I like{' '}
            <Blank
              label="What you like doing"
              options={ACTIVITY_TYPES}
              value={likes}
              onPick={(t) => setLikes(flip(likes, t))}
            />
          </p>
        </div>

        {/* Signing the sheet is the account: the name goes on a signature line, the rest stays small. */}
        <form
          className="mt-10 max-w-[560px] border-t pt-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (!ready || !chosen) return
            onDone({
              variant: 'C',
              pledge: { why, goalHours: target, hoursPerWeek: pace, freeDays: days, interests: likes },
              projectedGoalDate: reach?.toISOString().slice(0, 10),
              firstShift: { id: chosen.activity.id, title: chosen.activity.title, match: chosen.score },
              account: { ...form, password: '(redacted)' }
            })
          }}
        >
          <label className="block">
            <span className="text-sm text-text-2">Sign the sheet</span>
            <Input
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              autoComplete="name"
              placeholder="Your full name"
              className="mt-1 h-12 rounded-none border-0 border-b-2 bg-transparent px-0 font-serif text-2xl italic shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
          </label>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Input
              type="email"
              aria-label="Email"
              placeholder="Email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              type="password"
              aria-label="Password, at least 8 characters"
              placeholder="Password (8+ characters)"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <Button type="submit" className="mt-4 h-10 w-full" disabled={!ready}>
            {chosen ? `Sign and hold my spot at ${chosen.activity.title}` : 'Fill the blanks to find your first shift'}
          </Button>
        </form>
      </section>

      {/* The projection: what the pledge means, recomputed on every tap. */}
      <aside aria-live="polite" className="self-start rounded-2xl border bg-card p-5 lg:sticky lg:top-12">
        <p className="text-sm font-medium">Your season</p>
        <div className="mt-3">
          <TallyMarks approved={0} pending={Math.min(firstHours, target)} goal={target} intro={false} />
        </div>
        <p className="mt-3 text-sm text-text-2">
          {reach ? (
            <>
              At {pace} h a week, {target} hours by{' '}
              <span className="font-medium text-foreground">{DATE.format(reach)}</span> ({weeks} weeks).
            </>
          ) : (
            `Pick a weekly pace to see when you’d reach ${target} hours.`
          )}
        </p>

        <p className="mt-6 text-sm font-medium">Week one starts with</p>
        {chosen ? (
          <div className="mt-2 overflow-hidden rounded-xl border">
            <TypeBand type={chosen.activity.type} />
            <div className="p-3">
              <p className="font-medium">{chosen.activity.title}</p>
              <p className="text-xs text-text-2">
                {fmtDay(chosen.activity.startAt)} · {fmtTime(chosen.activity.startAt)} · {firstHours} h toward your pledge
              </p>
              <p className="mt-2 text-xs">
                {chosen.score >= MIN_MATCH ? `${chosen.score}% match` : 'Closest so far'}
                {chosen.reasons[0] && <span className="text-text-2"> · {chosen.reasons[0]}</span>}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-text-2">Fill in your days or what you like, and a shift appears here.</p>
        )}
        {first && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Other good fits">
            {ranked.slice(0, 3).map((r) => (
              <button
                key={r.activity.id}
                type="button"
                aria-pressed={r.activity.id === chosen?.activity.id}
                onClick={() => setPick(r.activity.id)}
                className="rounded-full border px-2.5 py-1 text-xs aria-pressed:border-primary aria-pressed:bg-primary/10"
              >
                {r.activity.title}
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}
