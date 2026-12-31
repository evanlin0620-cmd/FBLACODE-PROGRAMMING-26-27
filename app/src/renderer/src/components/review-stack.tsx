/* eslint-disable react-refresh/only-export-components */
/**
 * Hour logs as a stack, checked one at a time. Approve throws the top card right, Send back asks why and throws it left, and the
 * cards behind rise during the flight. A keyboard press or reduced motion skips the flight.
 */
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { refreshNavCounts, useKeepFocus, useMutation, useQuery } from '@/lib/hooks'
import { fmtCount, fmtDay, fmtHours, hoursText, whoIs } from '@/lib/format'
import { motionMs } from '@/lib/motion'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { DayTile, Panel, TextLink } from '@/components/kit'
import { UNDO_APPROVAL_MS } from '@shared/types'

export type Decision = 'approved' | 'sent back'

const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Hold the stamp still before the throw. Keyboard and reduced motion skip both phases. */
export const leaveTime = (instant: boolean): Promise<void> =>
  instant || still() ? Promise.resolve() : new Promise((r) => setTimeout(r, motionMs('pocket') + motionMs('transition-duration-leave')))

function noRepeat(e: KeyboardEvent<HTMLButtonElement>): void {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
}

/** A second press can start over the old entry and finish over its replacement. Check both ends. */
export function useReviewGuard(): {
  moving: () => void
  settled: () => void
  buttons: Pick<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onKeyDown' | 'onPointerDown' | 'onClickCapture'>
} {
  const until = useRef(0)
  const held = useRef(false)
  return {
    moving: () => { until.current = Infinity },
    settled: () => { until.current = performance.now() + motionMs('count-up') },
    buttons: {
      onKeyDown: noRepeat,
      onPointerDown: () => { held.current = performance.now() < until.current },
      onClickCapture: (e: MouseEvent<HTMLButtonElement>) => {
        if (e.detail > 0 && (held.current || performance.now() < until.current)) {
          e.preventDefault()
          e.stopPropagation()
        }
      }
    }
  }
}

export function approvalToast(message: string, undoId: number, refresh: () => void): void {
  const id = toast(message, {
    action: {
      label: 'Undo',
      onClick: () => {
        toast.promise(api('hours.undoApproval', undoId), {
          loading: 'Undoing approval…',
          success: () => {
            refreshNavCounts()
            refresh()
            return 'Approval undone. The hours are waiting for review.'
          },
          error: (e: Error) => e.message
        })
      }
    }
  })
  // Resting the pointer on a message keeps it open, but not past the time Undo works.
  setTimeout(() => toast.dismiss(id), UNDO_APPROVAL_MS)
}

/** The word a thrown card or row carries off with it. */
export function Stamp({ decision, className }: { decision: Decision; className?: string }): React.JSX.Element {
  const Icon = decision === 'approved' ? Check : X
  return (
    <span
      className={cn(
        'absolute z-[1] flex items-center gap-1.5 rounded-md border-2 border-current bg-card px-3 py-1 text-sm font-bold',
        decision === 'approved' ? '-rotate-6 text-primary' : 'rotate-6 text-destructive',
        className
      )}
    >
      <Icon className="size-4" aria-hidden />
      {decision === 'approved' ? 'Approved' : 'Sent back'}
    </span>
  )
}

/** What the volunteer wrote, three lines of it until asked. */
function ReviewNote({ note }: { note: string }): React.JSX.Element {
  const text = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const el = text.current
    if (!el || expanded) return
    const observer = new ResizeObserver(() => setOverflows(el.scrollHeight > el.clientHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, note])
  return (
    <div className="mt-1 text-sm text-text-2">
      <p ref={text} className={cn('whitespace-pre-line [overflow-wrap:anywhere]', !expanded && 'line-clamp-3')}>“{note}”</p>
      {overflows && (
        <button type="button" className="mt-1 font-semibold text-foreground underline underline-offset-4" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Show full note'}
        </button>
      )}
    </div>
  )
}

export function ReviewStack({ onChange }: { onChange: (instant: boolean) => void }): React.JSX.Element {
  const waiting = useQuery('hours.forReview', 'pending')
  const review = useMutation('hours.review')
  const guard = useReviewGuard()
  const [leaving, setLeaving] = useState<Decision | null>(null)
  const [reason, setReason] = useState<string | null>(null) // null: not sending anything back
  const [done, setDone] = useState(0)
  const [last, setLast] = useState<{ id: number; name: string; hours: number; decision: Decision; instant: boolean } | null>(null)
  const stack = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLElement>(null)
  useKeepFocus(box, review.pending || !!leaving, () => stack.current ?? box.current?.querySelector('a'))
  const list = waiting.data ?? []
  const top = list[0]
  const total = done + list.length

  const finish = async (decision: Decision, instant: boolean): Promise<void> => {
    if (!top) return
    guard.moving()
    if (!instant && !still()) setLeaving(decision)
    await leaveTime(instant)
    setLast({ id: top.id, name: whoIs(top.volunteerName, top.sameNameEmail), hours: top.hours, decision, instant })
    await waiting.reload()
    guard.settled()
    setDone((n) => n + 1) // after the reload, so the total never counts the checked card twice
    setLeaving(null)
    onChange(instant)
    refreshNavCounts()
  }
  const approve = async (instant = false): Promise<void> => {
    if (!top || leaving) return
    const result = await review.run({ ids: [top.id], decision: 'approved', note: '' })
    if (!result) return
    if (!result.undoId) return waiting.reload()
    await finish('approved', instant)
    approvalToast(`Approved ${hoursText(top.hours)} for ${whoIs(top.volunteerName, top.sameNameEmail)}`, result.undoId, () => {
      setDone((n) => Math.max(0, n - 1))
      setLast((entry) => entry?.id === top.id ? null : entry)
      setReason(null)
      void waiting.reload().then(guard.settled)
      onChange(true)
    })
  }
  const sendBack = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const instant = (e.nativeEvent as SubmitEvent).submitter?.matches(':focus-visible') ?? true
    if (!top || !(await review.run({ ids: [top.id], decision: 'rejected', note: reason ?? '' }))) return
    toast(`Sent back to ${whoIs(top.volunteerName, top.sameNameEmail)}`, { description: 'They can see your reason and log the hours again.' })
    setReason(null)
    stack.current?.focus()
    await finish('sent back', instant)
  }
  const keep = (): void => {
    setReason(null)
    review.clearField('note')
    stack.current?.focus()
  }

  return (
    <section ref={box} aria-labelledby="stack-title" className="flex min-w-0 flex-col">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 id="stack-title" className="type-section">
          Hours to check
        </h2>
        {total > 1 && <p className="shrink-0 text-sm text-text-2 tabular-nums">{fmtCount(done)} of {fmtCount(total)} done</p>}
      </div>

      {waiting.data && !top && (
        <Panel className="flex flex-1 flex-col items-start justify-center gap-2 p-7">
          <p className="type-name">{done > 0 ? 'All hours are checked' : 'Nothing waiting'}</p>
          <p className="text-sm text-text-2">New hours land here after each shift.</p>
          <p className="mt-2 text-sm"><TextLink to="/admin/approvals">See past checks</TextLink></p>
        </Panel>
      )}

      {top && (
        <>
          <div
            ref={stack}
            className="relative z-10 rounded-flyer"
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
                    transitionDelay: leaving ? 'var(--pocket)' : undefined,
                    transform: flying
                      ? `translate(${leaving === 'approved' ? 75 : -75}%, -24px) rotate(${leaving === 'approved' ? 12 : -12}deg)`
                      : `translateY(${slot * 10}px) scale(${1 - slot * 0.05})`,
                    opacity: flying ? 0 : 1
                  }}
                  className={cn(
                    depth === 0 ? 'relative min-h-[15.5rem]' : 'absolute inset-0 overflow-hidden',
                    slot > 0 && '[&>*]:invisible',
                    'flex origin-bottom flex-col rounded-flyer border bg-card p-5 shadow-md',
                    (!last?.instant || leaving) && 'transition-[transform,opacity] duration-leave starting:opacity-0',
                    // The stack sits against the window edge. Ease into the throw so the stamp stays in view.
                    flying ? 'ease-glide shadow-lg' : 'ease-snappy'
                  )}
                >
                  {flying && <Stamp decision={leaving} className={leaving === 'approved' ? 'top-1/3 left-4' : 'top-1/3 right-4'} />}
                  <div className="flex items-center gap-3">
                    <DayTile stamp={e.date} type={e.activityType} />
                    <div className="min-w-0">
                      <p className="line-clamp-2 leading-tight font-semibold [overflow-wrap:anywhere]">{e.activityTitle}</p>
                      <p className="mt-0.5 text-sm text-text-2">{fmtDay(e.date)}</p>
                    </div>
                  </div>
                  <p className="@container mt-auto flex flex-wrap items-end gap-2.5 pt-6">
                    <span className="type-figure text-[min(5rem,35cqw)] tabular-nums">{fmtHours(e.hours)}</span>
                    <span className="-mb-1 text-sm font-semibold">
                      {e.hours === 1 ? 'hour' : 'hours'}
                      <span className="block font-normal text-text-2 tabular-nums">{fmtHours(e.shiftHours)}-hour shift</span>
                    </span>
                  </p>
                  <h3 className="type-name mt-5 [overflow-wrap:anywhere]">{e.volunteerName}</h3>
                  {e.sameNameEmail && <p className="mt-1 text-sm text-text-2 [overflow-wrap:anywhere]">{e.sameNameEmail}</p>}
                  {e.note && <ReviewNote note={e.note} />}
                </article>
              )
            })}
          </div>

          {reason === null ? (
            <div className="mt-9 flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                disabled={review.pending}
                onClick={() => !leaving && setReason('')}
                {...guard.buttons}
                aria-label={`Send back the hours of ${whoIs(top.volunteerName, top.sameNameEmail)}`}
              >
                Send back
              </Button>
              <Button
                className="flex-1"
                pending={review.pending}
                onClick={(e) => void approve(e.detail === 0)} // detail 0: Enter or Space, so no flight
                {...guard.buttons}
                aria-label={`Approve ${hoursText(top.hours)} for ${whoIs(top.volunteerName, top.sameNameEmail)}`}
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
      {total > 0 && (
        <div role="progressbar" aria-label="Hour logs reviewed" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}
          className="mt-4 h-1 overflow-hidden rounded-full bg-track">
          <div
            className={cn('h-full origin-left bg-primary', !last?.instant && 'transition-transform duration-travel ease-snappy')}
            style={{ transform: `scaleX(${done / total})` }}
          />
        </div>
      )}
      {/* Just the latest decision, in space kept for it, so the page below never moves. */}
      <div role="status" aria-label="Just reviewed" className="min-h-8">
        {last && (
          <p key={last.id} className={cn('mt-2 flex items-baseline gap-2 text-sm', !last.instant && 'transition-[opacity,translate] duration-travel ease-snappy starting:-translate-y-1 starting:opacity-0')}>
            <span className="min-w-0 flex-1 truncate font-semibold" dir="auto" title={last.name}>{last.name}</span>
            <span className={cn('shrink-0 tabular-nums', last.decision === 'sent back' ? 'text-destructive' : 'text-text-2')}>
              {hoursText(last.hours)} {last.decision}
            </span>
          </p>
        )}
      </div>
    </section>
  )
}
