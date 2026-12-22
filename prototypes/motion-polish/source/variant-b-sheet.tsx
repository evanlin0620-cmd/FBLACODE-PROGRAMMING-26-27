/** A row opens into a sheet. The title is the fixed point while the surface grows. */
import { useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { ArrowUpRight, CalendarDays, MapPin, User, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CalendarButton, TypeMark } from '@/components/activity'
import { SpotsRow } from '@/components/slots'
import { fmtDay, fmtRange } from '@/lib/format'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import { motionMs } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { Activity } from '@shared/types'

export type Selection = { activity: Activity; trigger: HTMLButtonElement; keyboard: boolean }

export function PhysicalSheet({
  selection,
  select
}: {
  selection: Selection
  select: (next: Selection | null) => void
}): React.JSX.Element {
  const { activity: shown, trigger, keyboard } = selection
  const modal = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const motion = useRef<ReturnType<typeof sheetMotion> | null>(null)

  useLayoutEffect(() => {
    const controller = sheetMotion(
      modal.current!,
      panel.current!,
      scrim.current!,
      title.current!,
      trigger,
      () => select(null)
    )
    motion.current = controller
    return controller.dispose
  }, [trigger, select])

  // Reopening the same row on the way out retargets the existing springs.
  useLayoutEffect(() => {
    motion.current!.open(keyboard)
  }, [selection, keyboard])

  return createPortal(
    <dialog
      ref={modal}
      aria-labelledby="lift-title"
      className="paper-lift fixed inset-0 z-[60] m-0 flex h-full max-h-none w-full max-w-none items-end justify-center overflow-hidden bg-transparent p-4 text-foreground backdrop:bg-transparent [&:not([open])]:pointer-events-none"
      onCancel={(e) => {
        e.preventDefault()
        motion.current?.close()
      }}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key !== 'Tab') return
        const controls = e.currentTarget.querySelectorAll<HTMLElement>('button:enabled, a[href]')
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (first && last && e.target === (e.shiftKey ? first : last)) {
          e.preventDefault()
          ;(e.shiftKey ? last : first).focus()
        }
      }}
    >
      <div
        ref={scrim}
        className="absolute inset-0 will-change-opacity bg-[var(--slot-filled)] opacity-0 dark:bg-background"
        onClick={() => motion.current?.close()}
        aria-hidden
      />
      <div
        ref={panel}
        className="relative flex max-h-full will-change-transform w-full max-w-[560px] flex-col overflow-hidden rounded-3xl border bg-card opacity-0 shadow-2xl shadow-[var(--slot-filled)]/25 dark:shadow-background"
      >
        <div
          className="group touch-none select-none motion-safe:cursor-grab motion-safe:active:cursor-grabbing"
          onPointerDown={(e) => motion.current?.grab(e)}
          onPointerMove={(e) => motion.current?.move(e)}
          onPointerUp={(e) => motion.current?.release(e, false)}
          onLostPointerCapture={(e) => motion.current?.release(e, true)}
          onPointerCancel={(e) => motion.current?.release(e, true)}
        >
          <div className="flex justify-center pt-2.5 pb-1 motion-reduce:invisible" aria-hidden>
            <span className="h-1 w-10 rounded-full bg-input group-hover:bg-foreground" />
          </div>
          <div className="flex items-center gap-3 px-6 pt-2 pb-5">
            <TypeMark type={shown.type} size={46} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-2">{shown.type}</p>
              <h2
                ref={title}
                id="lift-title"
                className="text-xl leading-tight font-medium tracking-[-0.02em] [overflow-wrap:anywhere]"
              >
                {shown.title}
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full bg-muted hover:bg-track dark:hover:bg-track"
              aria-label="Close"
              onClick={() => motion.current?.close()}
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain pb-5">
          <dl className="mx-6 divide-y rounded-xl border text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="flex shrink-0 items-center gap-2 text-text-2">
                <CalendarDays aria-hidden className="size-4" />
                When
              </dt>
              <dd className="text-right font-medium tabular-nums">
                {fmtDay(shown.startAt)} · {fmtRange(shown.startAt, shown.endAt)}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 px-4 py-3">
              <dt className="flex shrink-0 items-center gap-2 text-text-2">
                <MapPin aria-hidden className="size-4" />
                Where
              </dt>
              <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{shown.location}</dd>
            </div>
          </dl>
          <WhoIsGoing a={shown} />
        </div>
        <div className="flex shrink-0 items-center gap-3 border-t bg-muted/40 px-6 py-4">
          <CalendarButton activityId={shown.id} size="default" className="flex-1" />
          <Button variant="ghost" asChild>
            <Link to={`/activities/${shown.id}`}>
              Full details <ArrowUpRight aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </dialog>,
    document.body
  )
}

// Keep geometry reads out of the frame loop. Lift is a percentage, drag is a separate
// displacement in pixels so catching a partly lifted sheet keeps the grab point still.
function sheetMotion(
  modal: HTMLDialogElement,
  panel: HTMLElement,
  scrim: HTMLElement,
  title: HTMLElement,
  trigger: HTMLButtonElement,
  remove: () => void
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const response = motionMs('transition-duration-travel') / 1000
  const exit = motionMs('vt-arrive') / 1000
  const speed = velocityTracker()
  let pointer: number | null = null
  let start = 0
  let offset = 0
  let dx = 0
  let dy = 0
  let height = 0
  let instant = false
  const handle = panel.firstElementChild as HTMLElement

  function paint(): void {
    const p = lift.x / 100
    const y = drag.x
    const reveal = Math.max(0, Math.min(1, p)) * Math.max(0, 1 - Math.max(0, y) / height)
    if (!modal.open && reveal < 0.35) handle.style.pointerEvents = ''
    panel.style.transform = `translate3d(${dx * (1 - p)}px, ${dy * (1 - p) + y}px, 0) scale(${0.9 + p * 0.1})`
    panel.style.opacity = String(Math.min(1, reveal * 1.65))
    scrim.style.opacity = String(reveal * 0.52)
  }
  const lift = new Spring(0, paint, 1, response)
  const drag = new Spring(0, paint, 1, response)

  function engage(): void {
    modal.removeAttribute('aria-hidden')
    handle.style.pointerEvents = ''
    if (!modal.open) modal.showModal()
    panel.querySelector('button')?.focus({ preventScroll: true })
  }

  function open(keyboard: boolean): void {
    const initial = !height
    instant = keyboard
    engage()
    if (initial) {
      const from = trigger.getBoundingClientRect()
      const to = title.getBoundingClientRect()
      const card = panel.getBoundingClientRect()
      height = card.height
      dx = from.left - to.left
      dy = from.top + from.height / 2 - (to.top + to.height / 2)
      panel.style.transformOrigin = `${to.left - card.left}px ${to.top + to.height / 2 - card.top}px`
    }
    if ((initial && keyboard) || reduced.matches) {
      drag.set(0)
      lift.set(100)
    } else {
      if (drag.x || drag.v) drag.to(0)
      lift.to(100)
    }
  }

  function close(velocity?: number): void {
    if (!modal.open) return
    pointer = null
    // End native modality immediately. The outgoing picture stays painted in the
    // portal, with only its grab area hittable while the sheet is still visible.
    modal.close()
    trigger.focus({ preventScroll: true })
    modal.setAttribute('aria-hidden', 'true')
    handle.style.pointerEvents = 'auto'
    if (instant || reduced.matches) {
      remove()
      return
    }
    if (velocity !== undefined) {
      lift.stop()
      drag.to(height + Math.max(0, -dy * (1 - lift.x / 100)), {
        response: exit,
        velocity,
        onRest: remove
      })
    } else {
      if (drag.x || drag.v) drag.to(0, { response: exit })
      lift.to(0, { response: exit, onRest: remove })
    }
  }

  function preferenceChanged(): void {
    if (!reduced.matches) return
    pointer = null
    if (modal.open) {
      lift.set(100)
      drag.set(0)
    } else remove()
  }
  reduced.addEventListener('change', preferenceChanged)

  return {
    open,
    close,
    grab(e: React.PointerEvent): void {
      if (
        pointer !== null ||
        !e.isPrimary ||
        e.button !== 0 ||
        reduced.matches ||
        (e.target as Element).closest('button, a')
      )
        return
      e.preventDefault()
      lift.stop()
      drag.stop()
      if (!modal.open) engage()
      instant = false
      pointer = e.pointerId
      e.currentTarget.setPointerCapture(pointer)
      start = e.clientY
      offset = drag.x
      speed.reset()
      speed.add(offset)
    },
    move(e: React.PointerEvent): void {
      if (pointer !== e.pointerId) return
      const y = offset + e.clientY - start
      const next = y < 0 ? -rubberband(-y, height) : y
      speed.add(next)
      drag.set(next)
    },
    release(e: React.PointerEvent, cancelled: boolean): void {
      if (pointer !== e.pointerId) return
      pointer = null
      const v = cancelled ? 0 : speed.get()
      if (!cancelled && drag.x + project(v, 0.99) > height / 2) {
        close(v)
      } else {
        lift.to(100)
        drag.to(0, { velocity: v, damping: v ? 0.8 : 1 })
      }
    },
    dispose(): void {
      reduced.removeEventListener('change', preferenceChanged)
      lift.stop()
      drag.stop()
      modal.close()
    }
  }
}

function WhoIsGoing({ a }: { a: Activity }): React.JSX.Element {
  const open = Math.max(0, a.capacity - a.confirmed)
  const mine = a.mySignup === 'confirmed'
  const status = mine
    ? 'Your spot is confirmed.'
    : `You’re #${a.myWaitlistPosition ?? '?'} on the waitlist. You’ll get the first spot that opens.`
  if (a.capacity > 40) {
    return (
      <section aria-label="Who's going" className="mx-6 mt-5 space-y-2">
        <SpotsRow confirmed={a.confirmed} capacity={a.capacity} waitlisted={a.waitlisted} />
        <p className={cn('text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
      </section>
    )
  }
  const tiles: ('you' | 'taken' | 'open')[] = [
    ...(mine ? ['you' as const] : []),
    ...Array.from({ length: a.confirmed - (mine ? 1 : 0) }, () => 'taken' as const),
    ...Array.from({ length: open }, () => 'open' as const)
  ]
  return (
    <section aria-labelledby="going-title" className="mx-6 mt-5">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 id="going-title" className="text-base font-medium">
          Who&rsquo;s going
        </h3>
        <p className="font-mono text-xs text-text-2 tabular-nums">
          {open ? `${open} of ${a.capacity} spots open` : `Full · ${a.capacity} of ${a.capacity}`}
        </p>
      </div>
      <ul
        className="grid grid-cols-10 gap-1.5"
        aria-label={`${a.confirmed} of ${a.capacity} spots taken${mine ? ', one of them yours' : ''}`}
      >
        {tiles.map((t, i) => (
          <li
            key={i}
            aria-hidden
            className={cn(
              'grid aspect-square place-items-center rounded-lg text-xs',
              t === 'you' && 'bg-primary font-medium text-primary-foreground',
              // A light wash of the slot colour: taken spots read as filled without three dark blocks beside "You".
              t === 'taken' && 'bg-[var(--slot-filled)]/12 text-[var(--slot-filled)]',
              t === 'open' && 'border border-dashed border-input text-muted-foreground'
            )}
          >
            {t === 'you' ? (
              'You'
            ) : t === 'taken' ? (
              <User aria-hidden className="size-[18px]" strokeWidth={1.75} />
            ) : (
              'Open'
            )}
          </li>
        ))}
      </ul>
      <p className={cn('mt-2 text-sm', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
    </section>
  )
}