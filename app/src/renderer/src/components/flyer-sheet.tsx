/**
 * One shift as a flyer that rises over the page. It
 * runs on lib/spring.ts: it follows the pointer 1:1, can be caught mid-flight, and a flick decides
 * where it goes. Escape, the X and the scrim do the same without a drag.
 */
import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WhoIsGoing } from '@/components/who-is-going'
import { fmtRange } from '@/lib/format'
import { Spring, project, rubberband, velocityTracker } from '@/lib/spring'
import type { Activity } from '@shared/types'
import { DateMark, FlyerPrint, TearTabs, spotsText, standing, useFlight } from '@/components/kit'

/** While the sheet is up the app behind is inert and the scrim takes clicks; leaving, both pass through at once. */
function setModal(scrim: HTMLElement | null, on: boolean): void {
  const root = document.getElementById('root')
  if (root) root.inert = on
  scrim?.classList.toggle('pointer-events-none', !on)
}

const height = (el: HTMLElement | null): number => el?.offsetHeight ?? 480
const away = (el: HTMLElement | null): number => height(el) + 64 // past the window's edge from where it floats

export function FlyerSheet({
  activity,
  onClose,
  children,
  actions
}: {
  activity: Activity | null
  /** Clear `activity` here and put the focus back on what opened it. */
  onClose: () => void
  /** Under the place: why it's suggested, the volunteer's plan. */
  children?: ReactNode
  /** Buttons beside Shift details. Call `close` before anything that reloads the page behind. */
  actions?: (close: () => void) => ReactNode
}): React.JSX.Element | null {
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const spring = useRef<Spring | null>(null)
  // `pointer` is the one pointer that owns the drag; a second finger or pen is ignored until it lets go.
  const drag = useRef({ pointer: -1, startY: 0, startPos: 0, vel: velocityTracker() })
  const closing = useRef(false)
  // The sheet stays up while it animates away after the parent clears `activity`, so it keeps its own copies.
  const [shown, setShown] = useState<{ a: Activity; children: ReactNode; actions: typeof actions } | null>(null)
  if (activity && activity !== shown?.a) setShown({ a: activity, children, actions })
  const onCloseRef = useRef(onClose)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
  })
  const fly = useFlight()

  const close = useCallback((velocity?: number) => {
    if (!spring.current || closing.current) return
    closing.current = true
    setModal(scrim.current, false)
    onCloseRef.current()
    // Exits are quicker than entrances and never overshoot.
    spring.current.to(away(panel.current), {
      velocity,
      damping: 1,
      response: 0.22,
      onRest: () => {
        closing.current = false
        setShown(null)
      }
    })
  }, [])

  const id = shown?.a.id
  useLayoutEffect(() => {
    if (id === undefined || !panel.current) return
    closing.current = false
    const h = height(panel.current) // read once: a read after each transform write would force layout every frame
    const apply = (y: number): void => {
      if (!panel.current || !scrim.current) return
      panel.current.style.transform = `translateY(${y}px)`
      scrim.current.style.opacity = String(Math.max(0, 1 - y / h) * 0.6)
    }
    spring.current = new Spring(away(panel.current), apply, 0.8, 0.3) // Apple's sheet: damping 0.8, response 0.3
    spring.current.to(0, { damping: 1 })
    closeButton.current?.focus()
    setModal(scrim.current, true)
    const onKey = (e: KeyboardEvent): void => {
      if (closing.current || !panel.current) return
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      // Tab cycles inside the sheet; with the app behind inert, focus would otherwise fall out to the page body.
      const items = [...panel.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')]
      const first = items[0]
      const last = items[items.length - 1]
      const at = document.activeElement
      if (!first || !last) return
      if (e.shiftKey ? at === first || !panel.current.contains(at) : at === last || !panel.current.contains(at)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    window.addEventListener('keydown', onKey)
    const s = scrim.current
    return () => {
      window.removeEventListener('keydown', onKey)
      spring.current?.stop()
      setModal(s, false)
    }
  }, [id, close])

  if (!shown) return null

  const onPointerDown = (e: PointerEvent): void => {
    const d = drag.current
    if (d.pointer !== -1 || e.button !== 0 || (e.target as HTMLElement).closest('a, button')) return
    d.pointer = e.pointerId
    d.startY = e.clientY
    d.startPos = spring.current!.x
    spring.current!.stop()
    if (closing.current) {
      // Caught on its way out: it's a modal again.
      closing.current = false
      setModal(scrim.current, true)
    }
    d.vel.reset()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent): void => {
    const d = drag.current
    if (e.pointerId !== d.pointer) return
    let y = d.startPos + e.clientY - d.startY
    if (y < 0) y = -rubberband(-y, height(panel.current)) // pulling up past the top resists
    spring.current!.set(y)
    d.vel.add(y)
  }
  const onPointerUp = (e: PointerEvent): void => {
    const d = drag.current
    if (e.pointerId !== d.pointer) return
    d.pointer = -1
    const v = d.vel.get()
    // Decide from where the flick is going, not where the pointer let go.
    if (spring.current!.x + project(v, 0.99) > height(panel.current) / 2) close(v)
    else spring.current!.to(0, { velocity: v, damping: Math.abs(v) > 300 ? 0.8 : 1, response: 0.3 })
  }
  const onPointerCancel = (e: PointerEvent): void => {
    if (e.pointerId !== drag.current.pointer) return
    drag.current.pointer = -1
    spring.current!.to(0, { damping: 1 })
  }

  const { a } = shown
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div ref={scrim} className="absolute inset-0 bg-black opacity-0" onClick={() => close()} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="flyer-title"
        tabIndex={-1}
        className="absolute inset-x-6 bottom-10 mx-auto max-h-[calc(100vh-4rem)] max-w-[34rem] touch-pan-y cursor-grab overflow-y-auto overscroll-contain outline-none active:cursor-grabbing"
        style={{ transform: 'translateY(120%)' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <article data-activity={a.type} className="flyer">
          <div className="paper px-7 pt-3 pb-6">
            <FlyerPrint type={a.type} />
            <span className="mx-auto block h-1.5 w-11 rounded-full bg-current opacity-40" aria-hidden />
            <div className="mt-4 flex items-start justify-between gap-4">
              <DateMark stamp={a.startAt} size="7rem" className="pt-1" />
              <Button ref={closeButton} variant="ghost" size="icon" className="-mt-1 -mr-3" aria-label="Close" onClick={() => close()}>
                <X className="size-5" />
              </Button>
            </div>
            <h2 id="flyer-title" className="mt-7 text-3xl leading-none font-bold tracking-tight [overflow-wrap:anywhere]">{a.title}</h2>
            <p className="mt-3 text-base font-semibold tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
            <p className="text-base [overflow-wrap:anywhere]">{a.location}</p>
            {shown.children && <div className="mt-3 text-sm">{shown.children}</div>}
            <WhoIsGoing a={a} sheet />
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">
                {standing(a) && <span className="block">{standing(a)}</span>}
                {spotsText(a)}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" asChild>
                  <Link to={`/activities/${a.id}`} onClick={(e) => fly(e, `/activities/${a.id}`, a)}>Shift details</Link>
                </Button>
                {/* eslint-disable-next-line react-hooks/refs -- only the buttons call close */}
                {shown.actions?.(close)}
              </div>
            </div>
          </div>
          <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={40} />
        </article>
      </div>
    </div>,
    document.body
  )
}
