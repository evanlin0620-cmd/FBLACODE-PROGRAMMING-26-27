import {
  ArrowUpRight,
  CalendarDays,
  Flag,
  MapPin,
  Ticket as TicketIcon,
  type LucideIcon
} from 'lucide-react'
import type { Activity } from '@shared/types'
import { BrandMark } from '@/components/brand-mark'
import { fmtDay, fmtRange } from '@/lib/format'
import { cn } from '@/lib/utils'

export type Answer = { label: string; Icon: LucideIcon }
export const caption = 'font-mono text-[11px] leading-4 font-medium tracking-[0.09em] uppercase'

function TicketSlot({
  title,
  slot,
  answer
}: {
  title: string
  slot: string
  answer: Answer | null
}): React.JSX.Element {
  return (
    <div className="min-w-0">
      <dt className={cn(caption, 'text-muted-foreground')}>{title}</dt>
      <dd className="mt-0.5 min-h-5 text-sm font-medium">
        {answer ? (
          <span
            data-ticket-print={slot}
            className="inline-flex items-center gap-1.5 md:max-lg:gap-1 md:max-lg:text-xs"
          >
            <answer.Icon className="size-4 text-primary" strokeWidth={1.75} aria-hidden />
            {answer.label}
          </span>
        ) : (
          <span aria-label="Unanswered" className="text-muted-foreground">
            —
          </span>
        )}
      </dd>
    </div>
  )
}

export function Ticket({
  shift,
  skipped,
  travel,
  company,
  goal,
  fullName,
  stamping,
  change
}: {
  shift: Activity | null
  skipped: boolean
  travel: Answer | null
  company: Answer | null
  goal: number | null
  fullName: string
  stamping: boolean
  change: () => void
}): React.JSX.Element {
  const empty = !shift && !skipped
  const full = shift && shift.confirmed >= shift.capacity
  return (
    <aside
      aria-label="Your volunteer ticket"
      className="min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:self-start"
    >
      <div
        className={cn(
          'relative isolate rounded-xl border text-card-foreground md:max-lg:grid md:max-lg:grid-cols-[7rem_minmax(0,1fr)_8.5rem]',
          empty
            ? 'border-dashed border-input/70 bg-card/35'
            : 'border-foreground/20 bg-card shadow-sm',
          stamping && 'ticket-c-stamp'
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between gap-4 rounded-t-xl border-b px-4 py-1.5 lg:px-6 lg:py-3 md:max-lg:flex-col-reverse md:max-lg:items-start md:max-lg:justify-center md:max-lg:gap-2 md:max-lg:rounded-none md:max-lg:rounded-l-xl md:max-lg:border-r md:max-lg:border-b-0',
            empty ? 'border-dashed' : 'bg-secondary/50'
          )}
        >
          <span className={cn(caption, 'text-text-2')}>
            {skipped ? 'Volunteer pass' : 'Volunteer ticket'}
          </span>
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <BrandMark size={22} />
            Turnout
          </span>
        </div>
        {empty ? (
          <div className="flex items-center gap-4 px-4 py-3 lg:block lg:px-7 lg:py-12 md:max-lg:col-span-2">
            <TicketIcon
              aria-hidden
              className="size-6 shrink-0 text-muted-foreground lg:mb-6 lg:size-9"
              strokeWidth={1.75}
            />
            <div>
              <h2 className="font-serif text-lg leading-tight lg:text-3xl">
                Your ticket goes here.
              </h2>
              <p className="mt-0.5 text-xs text-text-2 lg:mt-2 lg:max-w-60 lg:text-sm">
                Pick a shift to see its time, place and your plan on one ticket.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-2 px-4 py-2 sm:grid-cols-[1.1fr_1fr] sm:gap-5 md:max-lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:max-lg:items-center md:max-lg:gap-3 lg:block lg:px-6 lg:py-5">
            <div className="min-w-0">
              {shift ? (
                <>
                  <div className="flex items-baseline justify-between gap-3 lg:block">
                    <h2 className="font-serif text-xl leading-tight break-words lg:text-[32px]">
                      {shift.title}
                    </h2>
                    <button
                      type="button"
                      onClick={change}
                      className="inline-flex items-center gap-0.5 text-xs underline underline-offset-2 lg:mt-1"
                      aria-label="Change shift"
                    >
                      Change <ArrowUpRight aria-hidden className="size-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="mt-1 grid gap-0.5 text-xs leading-4 text-text-2 lg:mt-5 lg:gap-2 lg:text-sm">
                    <p className="flex gap-2">
                      <CalendarDays
                        className="mt-px size-4 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      {fmtDay(shift.startAt)} · {fmtRange(shift.startAt, shift.endAt)}
                    </p>
                    <p className="flex gap-2">
                      <MapPin className="mt-px size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                      {shift.location}
                    </p>
                  </div>
                  <p
                    className={cn(
                      'mt-1 text-xs lg:mt-4',
                      full ? 'font-medium text-warning' : 'text-text-2'
                    )}
                  >
                    {full
                      ? 'Full · you’d be #' + (shift.waitlisted + 1) + ' on the waitlist'
                      : 'You’d be #' + (shift.confirmed + 1) + ' of ' + shift.capacity}
                  </p>
                </>
              ) : (
                <h2 className="font-serif text-xl lg:text-3xl">No shift selected</h2>
              )}
            </div>
            <dl className="grid grid-cols-3 gap-2 lg:mt-5 lg:grid-cols-2 lg:gap-y-4 lg:border-t lg:pt-4">
              {shift && (
                <>
                  <TicketSlot title="Travel" slot="travel" answer={travel} />
                  <TicketSlot title="Company" slot="company" answer={company} />
                </>
              )}
              <TicketSlot
                title="Season goal"
                slot="goal"
                answer={goal ? { label: goal + ' hours', Icon: Flag } : null}
              />
            </dl>
          </div>
        )}
        <div
          className={cn(
            'relative flex items-center justify-between gap-3 rounded-b-xl border-t border-dashed border-input/60 px-4 py-1 lg:px-6 lg:py-4 md:max-lg:flex-col-reverse md:max-lg:items-start md:max-lg:justify-center md:max-lg:gap-1 md:max-lg:rounded-none md:max-lg:rounded-r-xl md:max-lg:border-t-0 md:max-lg:border-l',
            empty && 'max-lg:hidden',
            !empty && 'bg-secondary/40'
          )}
        >
          <span
            aria-hidden
            className="absolute -top-2 -left-px h-4 w-2 rounded-r-full border border-l-0 border-input/45 bg-background md:max-lg:hidden"
          />
          <span
            aria-hidden
            className="absolute -top-2 -right-px h-4 w-2 rounded-l-full border border-r-0 border-input/45 bg-background md:max-lg:hidden"
          />
          <div className="flex min-w-0 items-baseline gap-3 lg:block md:max-lg:block md:max-lg:w-full">
            <p className={cn(caption, 'text-muted-foreground')}>Ticket holder</p>
            <p
              className={cn(
                'min-w-0 break-words lg:mt-1.5',
                fullName
                  ? 'font-hand text-xl leading-tight md:max-lg:text-lg lg:text-2xl'
                  : 'text-xs italic text-muted-foreground lg:text-sm'
              )}
            >
              {fullName || 'Your name'}
            </p>
          </div>
          <BrandMark
            size={38}
            stroke="currentColor"
            className="size-6 text-foreground opacity-15 md:max-lg:absolute md:max-lg:top-1 md:max-lg:right-1 md:max-lg:size-5 lg:size-10"
          />
        </div>
      </div>
    </aside>
  )
}
