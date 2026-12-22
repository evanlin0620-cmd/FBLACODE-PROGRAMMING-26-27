/**
 * PROTOTYPE (variant D). The shift sheet as a shared-element moment: the row you clicked grows into the sheet
 * (FLIP: the panel starts at the row's rectangle and its `translate` / `scale` ease to rest), and closing shrinks
 * it back onto the row and fades into it. Drag-down still works and still hands off to the spring, so a flick
 * keeps going down instead of snapping back to the row. Only translate, scale and opacity move.
 * Copied from components/journey.tsx (ShiftSheet, WhoIsGoing); the tiles no longer stagger, the panel carries them.
 */
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { ArrowUpRight, User, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CalendarButton, TypeMark } from '@/components/activity'
import { SpotsRow } from '@/components/slots'
import { fmtDay, fmtRange } from '@/lib/format'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import { cn } from '@/lib/utils'
import type { Activity } from '@shared/types'

export const SHEET_CSS = `
.d-sheet { transform-origin: 0 0; animation: d-sheet-in var(--vt-shared) var(--ease-snappy) backwards; }
.d-sheet[data-leaving] { animation: d-sheet-out var(--vt-shared) var(--ease-snappy) forwards; }
.d-sheet-body { animation: d-fade var(--vt-arrive) var(--ease-snappy) calc(var(--vt-shared) * .2) backwards; }
.d-sheet[data-leaving] .d-sheet-body { animation: d-fade-out var(--vt-leave) var(--ease-snappy) forwards; }
.d-scrim { animation: d-fade var(--vt-move) var(--ease-snappy) backwards; }
.d-scrim[data-leaving] { animation: d-fade-out var(--vt-shared) var(--ease-snappy) forwards; }
@keyframes d-sheet-in {
  from { translate: var(--fx) var(--fy); scale: var(--sx) var(--sy); opacity: 0; }
  30% { opacity: 1; }
}
@keyframes d-sheet-out {
  30% { opacity: 1; }
  to { translate: var(--fx) var(--fy); scale: var(--sx) var(--sy); opacity: 0; }
}
@keyframes d-fade { from { opacity: 0; } }
@keyframes d-fade-out { to { opacity: 0; } }
`

export function DSheet({
  activity,
  from,
  onClose
}: {
  activity: Activity | null
  /** The row the sheet grows out of and returns to. */
  from: React.RefObject<HTMLElement | null>
  onClose: () => void
}): React.JSX.Element | null {
  const wrap = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const spring = useRef<Spring | null>(null)
  const drag = useRef({ active: false, startY: 0, startPos: 0, vel: velocityTracker() })
  const gone = useRef(false)
  const [shown, setShown] = useState<Activity | null>(null)
  const [leaving, setLeaving] = useState(false)
  if (activity && activity !== shown) {
    setShown(activity)
    setLeaving(false)
  }
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })

  const height = (): number => panel.current?.offsetHeight ?? 480

  /** Point the open/close keyframes at the row: where it sits relative to the panel's resting place. */
  const aim = useCallback((): void => {
    const el = panel.current
    if (!el) return
    const set = (v: Record<string, string>): void => Object.entries(v).forEach(([k, x]) => el.style.setProperty(k, x))
    set({ '--fx': '0px', '--fy': '0px', '--sx': '1', '--sy': '1' }) // measure the resting rectangle
    const p = el.getBoundingClientRect()
    const r = from.current?.isConnected ? from.current.getBoundingClientRect() : null
    const y = spring.current?.x ?? 0
    if (r && r.width && r.bottom > 0 && r.top < innerHeight)
      set({
        '--fx': `${r.left - p.left}px`,
        '--fy': `${r.top - (p.top - y)}px`,
        '--sx': String(r.width / p.width),
        '--sy': String(r.height / p.height)
      })
    else set({ '--fy': '24px' }) // the row is gone or off screen: a short rise instead
  }, [from])

  /** Nothing waits for the exit: the app is usable and focus is back on the row the moment it starts. */
  const letGo = useCallback((): boolean => {
    if (gone.current) return false
    gone.current = true
    const root = document.getElementById('root')
    if (root) root.inert = false
    if (wrap.current) wrap.current.style.pointerEvents = 'none'
    onCloseRef.current()
    return true
  }, [])

  const close = useCallback(() => {
    if (!letGo()) return
    aim()
    setLeaving(true)
  }, [letGo, aim])

  useLayoutEffect(() => {
    if (!shown || !panel.current) return
    gone.current = false
    aim()
    const h = height()
    const apply = (y: number): void => {
      if (!panel.current || !scrim.current) return
      panel.current.style.transform = `translateY(${y}px)`
      scrim.current.style.opacity = String(Math.max(0, 1 - y / h) * 0.55)
    }
    spring.current = new Spring(0, apply, 0.8, 0.3)
    panel.current.focus()
    const root = document.getElementById('root')
    if (root) root.inert = true
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      spring.current?.stop()
      if (root) root.inert = false
    }
  }, [shown, close, aim])

  if (!shown) return null

  const fling = (v: number): void => {
    if (!letGo()) return
    spring.current!.to(height() + 24, { velocity: v, onRest: () => setShown(null) })
  }
  const onPointerDown = (e: React.PointerEvent): void => {
    if (e.button !== 0 || gone.current || (e.target as HTMLElement).closest('a, button')) return
    const d = drag.current
    d.active = true
    d.startY = e.clientY
    d.startPos = spring.current!.x
    spring.current!.stop()
    d.vel.reset()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent): void => {
    const d = drag.current
    if (!d.active) return
    let y = d.startPos + e.clientY - d.startY
    if (y < 0) y = -rubberband(-y, height())
    spring.current!.set(y)
    d.vel.add(y)
  }
  const onPointerUp = (): void => {
    const d = drag.current
    if (!d.active) return
    d.active = false
    const v = d.vel.get()
    if (spring.current!.x + project(v, 0.99) > height() / 2) fling(v)
    else spring.current!.to(0, { velocity: v, damping: 0.8, response: 0.3 })
  }

  return createPortal(
    <div ref={wrap} className="fixed inset-0 z-50">
      <div
        ref={scrim}
        data-leaving={leaving || undefined}
        className="d-scrim absolute inset-0 bg-black"
        style={{ opacity: 0.55 }}
        onClick={close}
        aria-hidden
      />
      <div
        key={shown.id}
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        data-leaving={leaving || undefined}
        className="d-sheet absolute inset-x-0 bottom-0 mx-auto max-h-[90vh] w-full max-w-[560px] touch-pan-y overflow-y-auto rounded-t-3xl border border-b-0 bg-card text-foreground outline-none"
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && e.animationName === 'd-sheet-out') setShown(null)
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="d-sheet-body">
          <div className="flex touch-none justify-center pt-2.5 pb-1" aria-hidden>
            <span className="h-1 w-10 rounded-full bg-track" />
          </div>
          <div className="flex items-start gap-3 px-6 pt-3">
            <TypeMark type={shown.type} size={40} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-text-2">{shown.type}</p>
              <h2 id="sheet-title" className="text-xl leading-tight font-medium">
                {shown.title}
              </h2>
            </div>
            <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Close" onClick={close}>
              <X />
            </Button>
          </div>
          <dl className="mx-6 mt-5 divide-y rounded-xl border text-sm">
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">When</dt>
              <dd className="text-right tabular-nums">
                {fmtDay(shown.startAt)} · {fmtRange(shown.startAt, shown.endAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Where</dt>
              <dd className="truncate text-right">{shown.location}</dd>
            </div>
          </dl>
          <Going a={shown} />
          <div className="flex flex-wrap gap-2 px-6 pt-5 pb-7">
            <CalendarButton activityId={shown.id} size="default" className="flex-1" />
            <Button variant="ghost" asChild>
              <Link to={`/activities/${shown.id}`} onClick={close}>
                Full details <ArrowUpRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

/** The sign-up sheet at full size: a tile per spot, "You" on yours, taken spots filled, "Open" on the rest. */
function Going({ a }: { a: Activity }): React.JSX.Element {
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
        <h3 id="going-title" className="text-sm font-medium">
          Who&rsquo;s going
        </h3>
        <p className="font-mono text-xs text-text-2 tabular-nums">
          {open ? `${open} of ${a.capacity} spots open` : `Full · ${a.capacity} of ${a.capacity}`}
        </p>
      </div>
      <ul
        className="grid grid-cols-[repeat(10,2.75rem)] gap-1.5"
        aria-label={`${a.confirmed} of ${a.capacity} spots taken${mine ? ', one of them yours' : ''}`}
      >
        {tiles.map((t, i) => (
          <li
            key={i}
            aria-hidden
            className={cn(
              'grid size-11 place-items-center rounded-md text-xs',
              t === 'you' && 'bg-primary font-medium text-primary-foreground',
              t === 'taken' && 'bg-[var(--slot-filled)]/12 text-[var(--slot-filled)]',
              t === 'open' && 'border border-dashed border-input text-muted-foreground'
            )}
          >
            {t === 'you' ? 'You' : t === 'taken' ? <User className="size-[18px]" strokeWidth={1.75} /> : 'Open'}
          </li>
        ))}
      </ul>
      <p className={cn('mt-2 text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
    </section>
  )
}
