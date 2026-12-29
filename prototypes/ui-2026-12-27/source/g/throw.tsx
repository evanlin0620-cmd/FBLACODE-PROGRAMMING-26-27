/* eslint-disable react-refresh/only-export-components */
/**
 * PROTOTYPE variant G: hour logs as a stack you deal with one at a time. Throw the top one right to approve, left to
 * send back (it comes back to the middle and asks why). Buttons and arrow keys do the same with the same movement.
 * A decision waits UNDO_MS, or until the next one, before it's sent, so a card can be caught in the air or undone.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { FormField } from '@/components/form'
import { api, type ApiError } from '@/lib/api'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtDay, fmtHours, hoursText } from '@/lib/format'
import { ACTION_ERROR, pendingCancels, refreshNavCounts } from '@/lib/hooks'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import { cn } from '@/lib/utils'
import { fieldErrors, reviewHoursSchema } from '@shared/schemas'
import type { HourLog } from '@shared/types'

type Decision = 'approved' | 'rejected'
interface Call { log: HourLog; decision: Decision; note: string }

const UNDO_MS = 6000

/** Decided but not sent yet. The count in the menu leaves these out. */
export const heldReviews = new Set<number>()

export interface Review {
  /** The logs still to decide, in order. */
  list: HourLog[]
  decide: (log: HourLog, decision: Decision, note?: string) => void
  undo: () => void
  /** Sends the latest decision now, before showing something it changes. */
  flush: () => void
  /** The latest decision, while it can still be undone. */
  last: Call | null
}

export function useReview(logs: readonly HourLog[] | undefined, reload: () => Promise<unknown>): Review {
  const [gone, setGone] = useState<ReadonlySet<number>>(new Set())
  const [last, setLast] = useState<Call | null>(null)
  const waiting = useRef<(Call & { timer: number }) | null>(null)
  const again = useRef(reload)
  const left = useRef(false)
  useLayoutEffect(() => {
    again.current = reload
  })
  const back = (id: number): void => setGone((g) => new Set([...g].filter((x) => x !== id)))

  const send = useCallback(async (): Promise<boolean> => {
    const w = waiting.current
    if (!w) return true
    waiting.current = null
    clearTimeout(w.timer)
    pendingCancels.delete(send)
    setLast((l) => (l?.log.id === w.log.id ? null : l))
    try {
      await api('hours.review', { ids: [w.log.id], decision: w.decision, note: w.note })
      return true
    } catch (e) {
      // The page change is dismissing ACTION_ERROR right now, and would take this message with it.
      toast.error((e as ApiError).message, left.current ? undefined : { id: ACTION_ERROR })
      return false
    } finally {
      heldReviews.delete(w.log.id)
      refreshNavCounts()
      // Once the fresh list is on screen it's gone for real; if sending failed, the card is back in the stack.
      void again.current().then(() => back(w.log.id))
    }
  }, [])
  // Leaving the page sends the last decision.
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
      void send()
    }
  }, [send])

  const decide = (log: HourLog, decision: Decision, note = ''): void => {
    void send()
    waiting.current = { log, decision, note, timer: window.setTimeout(() => void send(), UNDO_MS) }
    pendingCancels.add(send)
    heldReviews.add(log.id)
    setGone((g) => new Set(g).add(log.id))
    setLast({ log, decision, note })
    refreshNavCounts()
  }
  const undo = (): void => {
    const w = waiting.current
    if (!w) return
    waiting.current = null
    clearTimeout(w.timer)
    pendingCancels.delete(send)
    heldReviews.delete(w.log.id)
    back(w.log.id)
    setLast(null)
    refreshNavCounts()
  }
  return { list: (logs ?? []).filter((l) => !gone.has(l.id)), decide, undo, flush: () => void send(), last }
}

const side = (d: Decision): 1 | -1 => (d === 'approved' ? 1 : -1)

/** One card. Its springs outlive every re-render, so a card in the air can be caught or called back without a jump. */
function Card({ depth, flying, from, busy, onRelease, onCatch, onGone, children }: {
  /** 0 is on top. */
  depth: number
  /** On its way out: right 1, left -1. */
  flying: 1 | -1 | null
  /** Comes in from this side: it was undone after it had left. */
  from: 1 | -1 | null
  /** Asking for a reason: it stays put. */
  busy: boolean
  onRelease: (to: 1 | -1) => void
  onCatch: () => boolean
  onGone: () => void
  children: ReactNode
}): React.JSX.Element {
  const el = useRef<HTMLElement>(null)
  const yes = useRef<HTMLSpanElement>(null)
  const no = useRef<HTMLSpanElement>(null)
  const springs = useRef<{ x: Spring; y: Spring } | null>(null)
  const d = useRef({ pointer: -1, x0: 0, y0: 0, tilt: 1, width: 420, v: 0, vel: velocityTracker() })
  const now = useRef({ flying, onGone, onRelease })
  useLayoutEffect(() => {
    now.current = { flying, onGone, onRelease }
  })

  const far = (): number => d.current.width + 80
  const limit = (): number => Math.min(130, d.current.width * 0.3)
  const draw = (): void => {
    const s = springs.current
    if (!s || !el.current) return
    const x = s.x.x
    const tip = Math.max(-14, Math.min(14, x * 0.03)) * d.current.tilt
    el.current.style.transform = `translate3d(${x}px, ${s.y.x}px, 0) rotate(${tip}deg)`
    // Fades only near the end of its way out, so the word on it can be read.
    const left = now.current.flying ? Math.max(0, Math.min(1, (far() - Math.abs(x)) / (far() * 0.45))) : 1
    el.current.style.opacity = String(left)
    yes.current!.style.opacity = String(Math.max(0, Math.min(1, x / limit())))
    no.current!.style.opacity = String(Math.max(0, Math.min(1, -x / limit())))
    if (now.current.flying && Math.abs(x) > far() * 0.96) {
      s.x.stop()
      s.y.stop()
      now.current.onGone()
    }
  }

  useLayoutEffect(() => {
    d.current.width = el.current!.offsetWidth
    springs.current = { x: new Spring(0, draw, 0.8, 0.32), y: new Spring(0, draw, 0.8, 0.32) }
    if (from) {
      springs.current.x.set(from * far())
      springs.current.x.to(0, { damping: 0.9 })
    }
    draw()
    const s = springs.current
    return () => {
      s.x.stop()
      s.y.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per card; `from` is only how it arrives
  }, [])

  const was = useRef(flying)
  useLayoutEffect(() => {
    if (was.current === flying) return
    was.current = flying
    const s = springs.current!
    if (flying) {
      // At least a firm push, so a button throws as well as a hand does. Reduced motion lands (and leaves) at once.
      const v = flying * Math.max(900, Math.abs(d.current.v))
      s.x.to(flying * (far() + 40), { velocity: v, damping: 1, response: 0.42 })
    } else if (d.current.pointer === -1) {
      s.x.to(0, { damping: 0.9 })
      s.y.to(0, { damping: 1 })
    }
    d.current.v = 0
  }, [flying])

  const end = (keep: boolean): void => {
    if (d.current.pointer === -1) return
    d.current.pointer = -1
    el.current?.removeAttribute('data-held')
    window.removeEventListener('keydown', onEscape, true)
    window.removeEventListener('blur', onBlur)
    const s = springs.current!
    const v = d.current.vel.get()
    // Decide from where it's heading; a card pulled back towards the middle is never thrown.
    const going = s.x.x + project(v, 0.99)
    if (keep && Math.abs(going) > limit() && Math.abs(s.x.x) > 24 && Math.sign(going) === Math.sign(s.x.x)) {
      const to = going > 0 ? 1 : -1
      d.current.v = v
      if (to === -1) s.x.to(0, { velocity: v * 0.3, damping: 1 }) // sending back needs a reason first
      now.current.onRelease(to)
      return
    }
    s.x.to(0, { velocity: v, damping: Math.abs(v) > 300 ? 0.8 : 1 })
    s.y.to(0, { damping: 1 })
  }
  const endRef = useRef(end)
  useLayoutEffect(() => {
    endRef.current = end
  })
  const onEscape = useRef((e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    endRef.current(false)
  }).current
  const onBlur = useRef((): void => endRef.current(false)).current
  useLayoutEffect(() => () => {
    window.removeEventListener('keydown', onEscape, true)
    window.removeEventListener('blur', onBlur)
  }, [onEscape, onBlur])

  const stamp = 'pointer-events-none absolute top-5 right-5 rounded-lg px-3 py-1 text-sm font-semibold opacity-0 shadow-[var(--lift-1)]'
  return (
    <div
      className={cn(
        'transition-transform duration-leave ease-snappy',
        depth === 0 ? 'relative' : 'absolute inset-0',
        flying && 'pointer-events-auto absolute inset-0'
      )}
      style={{ zIndex: flying ? 20 : 10 - depth, transform: `translateY(${depth * 15}px) scale(${1 - depth * 0.045})` }}
      aria-hidden={depth > 0 || flying !== null || undefined}
      inert={depth > 0}
    >
      <article
        ref={el}
        className={cn('c-log relative flex h-full min-h-56 flex-col p-6 select-none', depth === 0 && !busy && 'cursor-grab touch-pan-y data-held:cursor-grabbing')}
        onPointerDown={(e) => {
          if (d.current.pointer !== -1 || busy || depth > 0 || e.button !== 0) return
          if ((e.target as HTMLElement).closest('a, button, textarea, input, label')) return
          if (flying && !onCatch()) return
          const s = springs.current!
          d.current.pointer = e.pointerId
          d.current.width = e.currentTarget.offsetWidth
          d.current.x0 = e.clientX - s.x.x
          d.current.y0 = e.clientY - s.y.x
          // Held below its middle, a card swings the other way.
          const r = e.currentTarget.getBoundingClientRect()
          if (Math.abs(s.x.x) < 8) d.current.tilt = e.clientY > r.top + r.height * 0.6 ? -1 : 1
          s.x.stop()
          s.y.stop()
          d.current.vel.reset()
          e.currentTarget.setPointerCapture(e.pointerId)
          e.currentTarget.setAttribute('data-held', '')
          window.addEventListener('keydown', onEscape, true)
          window.addEventListener('blur', onBlur)
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== d.current.pointer) return
          const x = e.clientX - d.current.x0
          const y = e.clientY - d.current.y0
          d.current.vel.add(x)
          springs.current!.x.set(x)
          springs.current!.y.set(Math.sign(y) * rubberband(Math.abs(y), 90))
        }}
        onPointerUp={(e) => e.pointerId === d.current.pointer && end(true)}
        onPointerCancel={(e) => e.pointerId === d.current.pointer && end(false)}
        onLostPointerCapture={(e) => e.pointerId === d.current.pointer && end(false)}
      >
        <div className={cn('flex min-h-0 flex-1 flex-col', depth > 0 && 'invisible')}>{children}</div>
        <span ref={yes} className={cn(stamp, 'bg-success-bg text-success-fg')} aria-hidden>Approve</span>
        <span ref={no} className={cn(stamp, 'bg-warning-bg text-warning')} aria-hidden>Send back</span>
      </article>
    </div>
  )
}

function Face({ log }: { log: HourLog }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[log.activityType]
  return (
    <>
      <div className="flex items-start gap-3" data-poster={log.activityType}>
        <span className="c-paper c-block grid size-11 shrink-0 place-items-center"><Icon className="size-6" strokeWidth={1.5} aria-hidden /></span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold [overflow-wrap:anywhere]">{log.activityTitle}</p>
          <p className="text-text-2">{fmtDay(log.date)}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-end gap-x-5 gap-y-3 pt-6">
        <p className="shrink-0">
          <span className="c-num text-[4.25rem] tabular-nums">{fmtHours(log.hours)}</span>
          <span className="ml-2 text-sm font-semibold">{log.hours === 1 ? 'hour' : 'hours'}</span>
        </p>
        <div className="max-w-full min-w-min flex-1 pb-0.5 text-right">
          <h2 className="c-title break-words">
            <Link to={`/admin/volunteers/${log.userId}`} draggable={false} className="hover:underline">{log.volunteerName}</Link>
          </h2>
        </div>
      </div>
      {log.note && <p className="mt-4 line-clamp-3 text-sm text-text-2 [overflow-wrap:anywhere]" title={log.note}>“{log.note}”</p>}
    </>
  )
}

/** Asked on the card itself, so nobody loses sight of which hours they're sending back. */
function Why({ log, onSend, onKeep }: { log: HourLog; onSend: (note: string) => void; onKeep: () => void }): React.JSX.Element {
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    const r = reviewHoursSchema.safeParse({ ids: [log.id], decision: 'rejected', note })
    if (!r.success) return setError(fieldErrors(r.error).note)
    onSend(r.data.note)
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-1 flex-col select-text"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        onKeep()
      }}
    >
      <FormField label={`Why send back ${log.volunteerName}’s ${hoursText(log.hours)}?`} hint="They see your reason and can log the hours again." error={error}>
        {(p) => (
          <Textarea {...p} autoFocus rows={2} maxLength={500} value={note} placeholder="The sign-in sheet shows 2 hours, not 3"
            onChange={(e) => { setNote(e.target.value); setError(undefined) }} />
        )}
      </FormField>
      <div className="mt-auto flex justify-end gap-2 pt-4">
        <Button type="button" variant="ghost" onClick={onKeep}>Keep reviewing</Button>
        <Button type="submit">Send back</Button>
      </div>
    </form>
  )
}

const noRepeat = (e: React.KeyboardEvent): void => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
}

export function ThrowStack({ review, list = review.list, className }: {
  review: Review
  /** The logs to deal from, when a search narrows them. */
  list?: HourLog[]
  className?: string
}): React.JSX.Element {
  const [flying, setFlying] = useState<{ log: HourLog; to: 1 | -1 }[]>([])
  const [asking, setAsking] = useState<number | null>(null)
  const [undone, setUndone] = useState<{ id: number; from: 1 | -1 } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const top = list[0]
  const ask = asking !== null && asking === top?.id

  const go = (log: HourLog, decision: Decision, note?: string): void => {
    setUndone(null)
    setAsking(null)
    setFlying((f) => [...f.filter((x) => x.log.id !== log.id), { log, to: side(decision) }])
    review.decide(log, decision, note)
    if (list.length < 2) box.current?.focus({ preventScroll: true }) // the buttons go with the last card
  }
  const land = (id: number): void => setFlying((f) => f.filter((x) => x.log.id !== id))
  const undo = (): void => {
    if (!review.last) return
    const { log, decision } = review.last
    setUndone({ id: log.id, from: side(decision) })
    land(log.id)
    review.undo()
    box.current?.focus({ preventScroll: true })
  }
  const release = (log: HourLog, to: 1 | -1): void => (to === 1 ? go(log, 'approved') : setAsking(log.id))

  const air = flying.filter((f) => !list.some((l) => l.id === f.log.id))
  const cards = [
    ...air.map((f) => ({ log: f.log, depth: 0, to: f.to as 1 | -1 | null })),
    ...list.slice(0, 3).map((log, depth) => ({ log, depth, to: null as 1 | -1 | null }))
  ]
  const said = review.last && `${review.last.decision === 'approved' ? 'Approved' : 'Sent back'} ${hoursText(review.last.log.hours)} for ${review.last.log.volunteerName}.`

  return (
    <div
      ref={box}
      role="group"
      aria-label="Hours to check, one at a time"
      aria-describedby={top ? 'stack-hint' : undefined}
      tabIndex={-1}
      className={cn('min-w-0 outline-none', className)}
      onKeyDown={(e) => {
        if (e.repeat || !top || ask || (e.target as HTMLElement).closest('a, textarea, input')) return
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          go(top, 'approved')
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setAsking(top.id)
        }
      }}
    >
      <div
        className={'relative mb-9 min-h-56 rounded-[1.125rem]'}
        tabIndex={top && !ask ? 0 : undefined}
        role={top ? 'group' : undefined}
        aria-label={top ? `${hoursText(top.hours)} for ${top.volunteerName}, ${top.activityTitle}` : undefined}
      >
        {!top && (
          <div className="grid min-h-56 place-content-center rounded-[1.125rem] border-2 border-dashed p-6 text-center">
            <p className="c-title">{review.list.length > 0 ? 'Nobody else matches' : 'All hours are checked'}</p>
            <p className="mt-1 text-sm text-text-2">
              {review.list.length > 0 ? 'Clear the search to see the rest.' : 'New ones land here when a volunteer sends them.'}
            </p>
          </div>
        )}
        {cards.map(({ log, depth, to }) => (
          <Card
            key={log.id}
            depth={depth}
            flying={to}
            from={undone?.id === log.id ? undone.from : null}
            busy={ask && depth === 0 && !to}
            onRelease={(dir) => release(log, dir)}
            onCatch={() => {
              if (review.last?.log.id !== log.id) return false // already sent
              land(log.id)
              review.undo()
              return true
            }}
            onGone={() => land(log.id)}
          >
            {ask && depth === 0 && !to ? (
              <Why
                log={log}
                onSend={(note) => { go(log, 'rejected', note); box.current?.focus({ preventScroll: true }) }}
                onKeep={() => { setAsking(null); box.current?.focus({ preventScroll: true }) }}
              />
            ) : (
              <Face log={log} />
            )}
          </Card>
        ))}
      </div>
      {top && (
        <div className={cn('grid grid-cols-2 gap-3', ask && 'invisible')}>
          <Button variant="outline" size="lg" onClick={() => setAsking(top.id)} onKeyDown={noRepeat} aria-label={`Send back ${top.volunteerName}’s hours`}>
            Send back
          </Button>
          <Button size="lg" onClick={(e) => {
            if (e.detail < 2) go(top, 'approved') // the second half of a double click would decide the next log unseen
          }} onKeyDown={noRepeat} aria-label={`Approve ${hoursText(top.hours)} for ${top.volunteerName}`}>
            Approve
          </Button>
        </div>
      )}
      <div className="mt-3 flex min-h-8 items-center justify-between gap-3 text-sm text-text-2">
        <p role="status" className="min-w-0 [overflow-wrap:anywhere]">{said}</p>
        {said ? (
          <Button variant="ghost" size="sm" className="shrink-0 font-semibold text-foreground" onClick={undo}>Undo</Button>
        ) : (
          top && <p id="stack-hint" className={cn('w-full text-center text-balance', ask && 'invisible')}>Swipe right to approve, left to send back. Arrow keys work too.</p>
        )}
      </div>
    </div>
  )
}
