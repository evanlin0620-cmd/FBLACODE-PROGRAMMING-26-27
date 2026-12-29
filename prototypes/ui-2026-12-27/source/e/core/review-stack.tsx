/**
 * PROTOTYPE variant E: hour logs as a stack, checked one at a time. The movement and keyboard model are A's review
 * stack (pages/admin/impact.tsx): Approve throws the top card right, Send back asks why and throws it left, and the
 * cards behind rise during the flight. A keyboard press or reduced motion skips the flight.
 */
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { refreshNavCounts, useMutation, useQuery } from '@/lib/hooks'
import { fmtCount, fmtDay, fmtHours, hoursText } from '@/lib/format'
import { motionMs } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { DayTile, Sheet, TextLink } from '../kit'

export type Decision = 'approved' | 'sent back'

const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Waits exactly as long as a thrown card or row takes to leave; not at all for a keyboard press or reduced motion. */
export const leaveTime = (instant: boolean): Promise<void> =>
  instant || still() ? Promise.resolve() : new Promise((r) => setTimeout(r, motionMs('transition-duration-leave')))

function noRepeat(e: KeyboardEvent<HTMLButtonElement>): void {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
}

/** The word a thrown card or row carries off with it. */
export function Stamp({ decision, className }: { decision: Decision; className?: string }): React.JSX.Element {
  const Icon = decision === 'approved' ? Check : X
  return (
    <span
      className={cn(
        'absolute z-[1] flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold',
        decision === 'approved' ? 'bg-primary text-primary-foreground' : 'bg-destructive text-background',
        className
      )}
    >
      <Icon className="size-4" aria-hidden />
      {decision === 'approved' ? 'Approved' : 'Sent back'}
    </span>
  )
}

export function ReviewStack({ onChange }: { onChange: () => void }): React.JSX.Element {
  const waiting = useQuery('hours.forReview', 'pending')
  const review = useMutation('hours.review')
  const [leaving, setLeaving] = useState<Decision | null>(null)
  const [reason, setReason] = useState<string | null>(null) // null: not sending anything back
  const [done, setDone] = useState(0)
  const stack = useRef<HTMLDivElement>(null)
  const list = waiting.data ?? []
  const top = list[0]
  const total = done + list.length

  const finish = async (decision: Decision, instant: boolean): Promise<void> => {
    if (!instant && !still()) setLeaving(decision)
    await leaveTime(instant)
    await waiting.reload()
    setDone((n) => n + 1) // after the reload, so the total never counts the checked card twice
    setLeaving(null)
    onChange()
    refreshNavCounts()
  }
  const approve = async (instant = false): Promise<void> => {
    if (!top || leaving) return
    if (await review.run({ ids: [top.id], decision: 'approved', note: '' })) {
      toast(`Approved ${hoursText(top.hours)} for ${top.volunteerName}`, {
        description: 'To take it back, use Reopen under Hours to check.'
      })
      await finish('approved', instant)
    }
  }
  const sendBack = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (!top || !(await review.run({ ids: [top.id], decision: 'rejected', note: reason ?? '' }))) return
    toast(`Sent back to ${top.volunteerName}`, { description: 'They can see your reason and log the hours again.' })
    setReason(null)
    stack.current?.focus()
    await finish('sent back', false)
  }
  const keep = (): void => {
    setReason(null)
    review.clearField('note')
    stack.current?.focus()
  }

  return (
    <section aria-labelledby="stack-title" className="flex min-w-0 flex-col">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id="stack-title" className="c-h2">
          Hours to check
        </h2>
        {total > 1 && <p className="shrink-0 text-sm text-text-2 tabular-nums">{fmtCount(done)} of {fmtCount(total)} done</p>}
      </div>

      {waiting.data && !top && (
        <Sheet className="flex flex-1 flex-col items-start justify-center gap-2 p-7">
          <p className="c-title">{done > 0 ? 'All hours are checked' : 'Nothing waiting'}</p>
          <p className="text-sm text-text-2">New hours land here after each shift.</p>
          <p className="mt-2 text-sm"><TextLink to="/admin/approvals">See past checks</TextLink></p>
        </Sheet>
      )}

      {top && (
        <>
          <div
            ref={stack}
            className="relative z-10 rounded-[var(--e-round)]"
            role="group"
            aria-roledescription="card stack"
            aria-label="Hour logs to check"
            aria-describedby="stack-hint"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.repeat || e.target !== e.currentTarget || leaving || review.pending) return
              if (e.altKey || e.ctrlKey || e.metaKey) return
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                void approve(true)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                setReason('')
              }
            }}
          >
            {list.slice(0, 3).map((e, depth) => {
              const flying = depth === 0 && leaving
              // The cards behind move up a slot during the flight, not after it.
              const slot = leaving && depth > 0 ? depth - 1 : depth
              return (
                <article
                  key={e.id}
                  aria-hidden={depth > 0 || undefined}
                  inert={depth > 0}
                  style={{
                    zIndex: 10 - depth,
                    transform: flying
                      ? `translate(${leaving === 'approved' ? 440 : -440}px, -24px) rotate(${leaving === 'approved' ? 14 : -14}deg)`
                      : `translateY(${slot * 10}px) scale(${1 - slot * 0.05})`,
                    opacity: flying ? 0 : 1
                  }}
                  className={cn(
                    depth === 0 ? 'relative min-h-[15.5rem]' : 'absolute inset-0 overflow-hidden',
                    slot > 0 && '[&>*]:invisible',
                    // Flat paper: a gap in the page's own white is what separates one sheet from the next.
                    'flex origin-bottom flex-col rounded-[var(--e-round)] bg-card p-5 shadow-[0_0_0_4px_var(--background)] transition-[transform,opacity] duration-leave ease-snappy starting:opacity-0',
                    flying && '[transition-timing-function:var(--ease-snappy),var(--ease-glide)]'
                  )}
                >
                  {flying && <Stamp decision={leaving} className={leaving === 'approved' ? 'top-4 left-4' : 'top-4 right-4'} />}
                  <div className="flex items-center gap-3">
                    <DayTile stamp={e.date} type={e.activityType} />
                    <div className="min-w-0">
                      <p className="line-clamp-2 leading-tight font-semibold [overflow-wrap:anywhere]">{e.activityTitle}</p>
                      <p className="mt-0.5 text-sm text-text-2">{fmtDay(e.date)}</p>
                    </div>
                  </div>
                  <p className="mt-auto flex items-end gap-2.5 pt-6">
                    <span className="c-num text-[5rem] tabular-nums">{fmtHours(e.hours)}</span>
                    <span className="-mb-1 text-sm font-semibold">{e.hours === 1 ? 'hour' : 'hours'}</span>
                  </p>
                  <h3 className="c-title mt-5 [overflow-wrap:anywhere]">{e.volunteerName}</h3>
                  {e.note && <p title={e.note} className="mt-1 line-clamp-3 text-sm text-text-2 [overflow-wrap:anywhere]">“{e.note}”</p>}
                </article>
              )
            })}
          </div>

          {reason === null ? (
            <div className="mt-9 flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                disabled={!!leaving || review.pending}
                onClick={() => setReason('')}
                onKeyDown={noRepeat}
                aria-label={`Send back ${top.volunteerName}’s hours`}
              >
                Send back
              </Button>
              <Button
                className="flex-1"
                disabled={!!leaving}
                pending={review.pending}
                onClick={(e) => void approve(e.detail === 0)} // detail 0: Enter or Space, so no flight
                onKeyDown={noRepeat}
                aria-label={`Approve ${hoursText(top.hours)} for ${top.volunteerName}`}
              >
                Approve
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void sendBack(e)} onKeyDown={(e) => { if (e.key === 'Escape' && !review.pending) keep() }} noValidate className="mt-9">
              <FormField label="Why send these hours back?" hint="The volunteer sees your reason and can log them again." error={review.fieldErrors.note}>
                {(p) => (
                  <Textarea
                    {...p}
                    autoFocus
                    rows={2}
                    value={reason}
                    placeholder="The sign-in sheet shows 2 hours, not 3"
                    onChange={(e) => {
                      setReason(e.target.value)
                      review.clearField('note')
                    }}
                  />
                )}
              </FormField>
              <div className="mt-3 flex gap-2">
                <Button type="submit" pending={review.pending}>Send back</Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={review.pending}
                  onClick={keep}
                >
                  Keep as it is
                </Button>
              </div>
            </form>
          )}
          <p id="stack-hint" className="sr-only">With the card focused, press the right arrow to approve or the left arrow to send back.</p>
        </>
      )}
    </section>
  )
}
