import { useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import { ACTIVITY_TYPES, WEEKDAYS, type Activity, type ActivityType } from '@shared/types'
import { FREE_DAY, scoreActivity } from '@shared/recommendations'
import { Slots } from '@/components/slots'
import { Button } from '@/components/ui/button'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtDay, fmtRange, spotsLabel } from '@/lib/format'
import { cn } from '@/lib/utils'
import { caption } from './variant-c-ticket'

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const month = new Intl.DateTimeFormat(undefined, { month: 'short' })
const toggle = <T,>(items: T[], item: T): T[] =>
  items.includes(item) ? items.filter((x) => x !== item) : [...items, item]
const chip =
  'flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs hover:border-input aria-pressed:border-input aria-pressed:bg-accent'

export function ShiftList({
  deck,
  types,
  days,
  setTypes,
  setDays,
  pick
}: {
  deck: Activity[]
  types: ActivityType[]
  days: number[]
  setTypes: (value: ActivityType[]) => void
  setDays: (value: number[]) => void
  pick: (value: Activity) => void
}): React.JSX.Element {
  const [filters, setFilters] = useState(false)
  const count = types.length + days.length
  const profile = {
    skills: [],
    interests: types,
    availability: days.map((weekday) => ({ weekday, ...FREE_DAY }))
  }
  const rows = deck
    .map((a) => ({ a, score: count ? scoreActivity(a, profile).score : 0 }))
    .sort((a, b) => b.score - a.score || a.a.startAt.localeCompare(b.a.startAt))
    .slice(0, 8)
  return (
    <section className="mt-5 lg:mt-7">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 className={cn(caption, 'text-text-2')}>Upcoming shifts</h2>
        {deck.length > 0 && (
          <button
            type="button"
            aria-expanded={filters}
            aria-controls="ticket-filters"
            onClick={() => setFilters(!filters)}
            className="inline-flex items-center gap-1.5 rounded text-xs text-text-2 hover:text-foreground"
          >
            <SlidersHorizontal aria-hidden className="size-3.5" strokeWidth={1.75} /> Preferences
            {count ? ' (' + count + ')' : ''}
          </button>
        )}
      </div>
      {filters && (
        <div id="ticket-filters" className="mb-3 space-y-2 rounded-lg border bg-card/60 p-3">
          <p className="text-xs text-text-2">Choose types or days to see matching shifts first.</p>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Preferred activity types"
          >
            {ACTIVITY_TYPES.filter((type) => deck.some((a) => a.type === type)).map((type) => {
              const Icon = TYPE_STYLE[type].Icon
              return (
                <button
                  key={type}
                  aria-pressed={types.includes(type)}
                  className={chip}
                  onClick={() => setTypes(toggle(types, type))}
                >
                  <Icon aria-hidden className="size-3.5" strokeWidth={1.75} />
                  {type}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preferred days">
            {[1, 2, 3, 4, 5, 6, 0]
              .filter((d) => deck.some((a) => new Date(a.startAt).getDay() === d))
              .map((d) => (
                <button
                  key={d}
                  aria-label={WEEKDAYS[d]}
                  className={chip}
                  aria-pressed={days.includes(d)}
                  onClick={() => setDays(toggle(days, d))}
                >
                  {days.includes(d) && (
                    <Check aria-hidden className="size-3.5" strokeWidth={1.75} />
                  )}
                  {WEEKDAYS[d].slice(0, 3)}
                </button>
              ))}
          </div>
        </div>
      )}
      <ul className="divide-y rounded-xl border bg-card">
        {rows.map(({ a }, index) => {
          const date = new Date(a.startAt)
          const type = TYPE_STYLE[a.type]
          const full = a.confirmed >= a.capacity
          return (
            <li key={a.id} className="flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4">
              <time
                dateTime={a.startAt}
                aria-label={fmtDay(a.startAt)}
                className="grid w-14 shrink-0 justify-items-center border-r pr-3 text-center"
              >
                <span className={caption}>{weekday.format(date)}</span>
                <span className="font-serif text-[32px] leading-none tabular-nums">
                  {date.getDate()}
                </span>
                <span className="mt-0.5 text-xs text-text-2">{month.format(date)}</span>
              </time>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="font-medium leading-tight">{a.title}</h3>
                  <span
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-text-2"
                    style={{
                      backgroundColor: 'color-mix(in srgb, ' + type.tint + ' 15%, var(--card))'
                    }}
                  >
                    <type.Icon aria-hidden className="size-3" strokeWidth={1.75} />
                    {a.type}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-4 text-text-2">
                  {fmtRange(a.startAt, a.endAt)} · {a.location}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Slots filled={a.confirmed} total={a.capacity} label={spotsLabel(a)} />
                  <span className={full ? 'text-warning' : undefined}>
                    {full ? 'Full · you’d be #' + (a.waitlisted + 1) : spotsLabel(a)}
                  </span>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="bg-card"
                data-proto-next={index === 0 || undefined}
                aria-label={
                  (full ? 'Join waitlist for ' : 'Pick ') + a.title + ' on ' + fmtDay(a.startAt)
                }
                onClick={() => pick(a)}
              >
                {full ? 'Join waitlist' : 'Pick'}
              </Button>
            </li>
          )
        })}
      </ul>
      {!deck.length && (
        <p className="rounded-lg bg-card p-4 text-sm">
          No shifts are open right now. Create an account to see new shifts on your home page.
        </p>
      )}
    </section>
  )
}
