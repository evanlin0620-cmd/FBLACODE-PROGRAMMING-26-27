/* eslint-disable react-refresh/only-export-components */
/**
 * Pulling a tab off a flyer to sign up.
 * The tab is a strip tucked under the flyer. It follows the pointer 1:1; once its hidden part is out (REACH) it comes
 * loose in your hand. Letting go of a loose tab signs you up; a short pull, pushing it back, Escape, a lost pointer and
 * a flick upwards all put it back. A click on it, and the Sign up button, play the same pull by themselves.
 */
import { useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { toast } from 'sonner'
import { refreshNavCounts, useMutation } from '@/lib/hooks'
import { leaveClashing, setLeaving } from '@/lib/leaving'
import { motionMs } from '@/lib/motion'
import { withViewTransition } from '@/lib/utils'
import { Spring, rubberband, velocityTracker } from '@/lib/spring'
import type { Activity } from '@shared/types'

/** How far a tab slides out before it's loose. */
const REACH = 52
const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

interface Strip {
  /** Pulls the tab loose by itself, for the button. Resolves once it's out. */
  out: () => Promise<void>
  /** Back under the flyer. */
  back: () => void
  /** Off to My shifts in the menu; resolves when it lands. */
  pocket: () => Promise<void>
}

export interface Pull {
  strip: RefObject<Strip | null>
  pending: boolean
  a: Activity
  /** `byHand`: the tab is already loose. */
  join: (byHand?: boolean) => Promise<void>
}

/** Signing up for one shift, shared by its flyer's tab and its button. Without a tab on screen it just signs up. */
export function usePull(a: Activity, onChange: () => Promise<unknown>): Pull {
  const m = useMutation('signups.join')
  const strip = useRef<Strip>(null)
  const joining = useRef(false)
  const join = async (byHand = false): Promise<void> => {
    if (joining.current) return // a double click: the first one is already on its way
    joining.current = true
    try {
      await joinOnce(byHand)
    } finally {
      joining.current = false
    }
  }
  const joinOnce = async (byHand: boolean): Promise<void> => {
    const s = strip.current
    const hadRoom = a.confirmed < a.capacity
    // The request leaves at once; the pull runs beside it, never in front of it.
    const [r] = await Promise.all([leaveClashing(a).then((ok) => (ok ? m.run({ activityId: a.id }) : undefined)), byHand ? undefined : s?.out()])
    if (!r) return s?.back()
    setLeaving(a.id, undefined) // signed up again after a cancel
    if (r.status === 'confirmed') {
      toast.success(`You’re signed up for ${a.title}.`, { description: 'A confirmation is in your notifications.' })
      void s?.pocket().then(refreshNavCounts) // the count in the menu rolls as the tab arrives
      if (!s) refreshNavCounts()
    } else {
      toast.success(`${hadRoom ? 'The last spot just went. ' : ''}You’re #${r.position} on the waitlist.`, { description: 'We’ll notify you if a spot opens.' })
      refreshNavCounts()
    }
    // With a tab, the pull is the movement; otherwise the list slides into its new order.
    if (s) await onChange()
    else withViewTransition(onChange)
  }
  return { strip, pending: m.pending, a, join }
}

/** The tab itself. Hidden from screen readers and the keyboard: the button beside it does the same. */
export function PullTab({ pull, height, emerges }: {
  pull: Pull
  height: number
  /** True when it replaces your own tab (you just cancelled): it slides out instead of being there. */
  emerges: RefObject<boolean>
}): React.JSX.Element {
  const [stage, setStage] = useState<'rest' | 'pulling' | 'loose'>('rest')
  const el = useRef<HTMLSpanElement>(null)
  const at = useRef({ pointer: -1, x0: 0, y0: 0, from: 0, pulled: 0, moved: 0, busy: false, stage: 'rest', vel: velocityTracker() })
  const springs = useRef<{ x: Spring; y: Spring; loose: Spring } | null>(null)
  /** How loose, 0 to 100: once off, the tab follows sideways too and tips a little in the hand. */
  const off = useRef(0)
  const wait = useRef<(() => void) | null>(null)

  const draw = (): void => {
    const s = springs.current
    const d = at.current
    if (!s || !el.current) return
    const y = s.y.x
    // Off at REACH; it has to go back a little further before it's held again, so it can't flicker at the edge.
    const now = y >= (d.stage === 'loose' ? REACH - 6 : REACH) ? 'loose' : d.pointer !== -1 ? 'pulling' : 'rest'
    if (now !== d.stage) {
      const flips = (now === 'loose') !== (d.stage === 'loose')
      d.stage = now // first: with reduced motion the spring below lands, and draws, before it returns
      if (flips) s.loose.to(now === 'loose' ? 100 : 0)
      setStage(now)
      el.current.closest('.flyer')?.toggleAttribute('data-held', now === 'loose')
    }
    const l = off.current / 100
    const held = Math.sign(s.x.x) * rubberband(Math.abs(s.x.x), 40) * 0.35
    const x = held + (s.x.x - held) * l
    const tip = l * (3 + Math.max(-9, Math.min(9, s.x.x * -0.05)))
    el.current.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tip}deg)`
    if (wait.current && y >= REACH + 14) {
      wait.current()
      wait.current = null
    }
  }

  useLayoutEffect(() => {
    const s = {
      x: new Spring(0, draw, 0.8, 0.3), // Apple's sheet: damping 0.8, response 0.3
      y: new Spring(0, draw, 0.8, 0.3),
      loose: new Spring(0, (v) => { off.current = v; draw() }, 0.7, 0.22)
    }
    springs.current = s
    if (emerges.current) {
      s.y.set(-height)
      s.y.to(0)
    }
    const flyer = el.current?.closest('.flyer')
    return () => {
      flyer?.removeAttribute('data-held')
      // Gone mid-pull (the list reloaded): the sign-up still has to finish and say so.
      wait.current?.()
      wait.current = null
      s.x.stop()
      s.y.stop()
      s.loose.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per tab; `emerges` is only how it arrives
  }, [])

  /** Never with speed downwards: a short flick would carry it past REACH by itself. */
  const home = (vx = 0, vy = 0): void => {
    springs.current?.x.to(0, { velocity: vx, damping: 1 })
    springs.current?.y.to(0, { velocity: Math.min(0, vy), damping: Math.abs(vy) > 300 ? 0.8 : 1 })
  }

  useImperativeHandle(pull.strip, () => ({
    out: () =>
      new Promise((done) => {
        at.current.busy = true
        wait.current = done
        springs.current?.y.to(REACH + 26, { damping: 1, response: 0.24, onRest: () => { wait.current?.(); wait.current = null } })
      }),
    back: () => {
      at.current.busy = false
      home()
    },
    pocket: async () => {
      const node = el.current
      const target = document.querySelector('[data-nav="/shifts"]')
      if (!node || !target || reduced()) return
      // The page scrolls inside a clipped box, so what flies is a copy on top of everything.
      const from = node.getBoundingClientRect()
      const to = target.getBoundingClientRect()
      const wrap = document.createElement('div')
      wrap.dataset.activity = pull.a.type
      wrap.setAttribute('aria-hidden', 'true')
      const copy = node.cloneNode(true) as HTMLElement
      copy.dataset.mine = '' // stamped as yours on the way
      copy.firstElementChild!.textContent = 'You’re in'
      const tip = node.style.transform.match(/rotate\([^)]*\)/)?.[0] ?? 'rotate(0deg)'
      Object.assign(copy.style, {
        position: 'fixed', inset: 'auto', zIndex: '60', pointerEvents: 'none', transform: '',
        width: `${node.offsetWidth}px`, height: `${node.offsetHeight}px`,
        left: `${(from.left + from.right - node.offsetWidth) / 2}px`, top: `${(from.top + from.bottom - node.offsetHeight) / 2}px`
      })
      wrap.append(copy)
      document.body.append(wrap)
      node.style.visibility = 'hidden'
      const dx = to.left + Math.min(to.width / 2, 40) - (from.left + from.right) / 2
      const dy = (to.top + to.bottom) / 2 - (from.top + from.bottom) / 2
      const flight = copy.animate(
        [
          { transform: `translate3d(0, 0, 0) ${tip}`, opacity: 1 },
          { opacity: 1, offset: 0.85 },
          { transform: `translate3d(${dx}px, ${dy}px, 0) rotate(0deg) scale(0.3)`, opacity: 0 }
        ],
        { duration: motionMs('pocket'), easing: getComputedStyle(node).getPropertyValue('--ease-glide'), fill: 'both' }
      )
      await flight.finished.catch(() => undefined)
      wrap.remove()
      // Still the same tab (someone else took the last spot): show it again.
      node.style.visibility = ''
      at.current.busy = false
    }
  }))

  /** Let go. `keep` false puts it back whatever happened. */
  const end = (keep: boolean): void => {
    const d = at.current
    if (d.pointer === -1) return
    d.pointer = -1
    const v = d.vel.get()
    // Loose, not flicked away, and pulled in this grab: catching a tab on its way back and letting go isn't a yes.
    if (keep && d.stage === 'loose' && d.pulled >= 12 && v > -400) {
      d.busy = true
      void pull.join(true)
      return
    }
    home(0, v)
    // A click on a tab at rest pulls it, the way the button does.
    if (keep && d.from < 3 && d.moved < 4) void pull.join()
    draw()
  }
  const endRef = useRef(end)
  useLayoutEffect(() => {
    endRef.current = end
  })
  // Escape, the window losing focus, or the page scrolling away under it puts a held tab back.
  useLayoutEffect(() => {
    const onEscape = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || at.current.pointer === -1) return
      e.preventDefault()
      e.stopPropagation()
      endRef.current(false)
    }
    const letGo = (): void => endRef.current(false)
    window.addEventListener('keydown', onEscape, true)
    window.addEventListener('blur', letGo)
    window.addEventListener('scroll', letGo, true)
    return () => {
      window.removeEventListener('keydown', onEscape, true)
      window.removeEventListener('blur', letGo)
      window.removeEventListener('scroll', letGo, true)
    }
  }, [])

  return (
    <span className="pull-tab" style={{ '--reach': `${REACH}px` } as CSSProperties} aria-hidden data-print-hide>
      <span
        ref={el}
        className="pull-strip"
        data-stage={stage}
        onPointerDown={(e) => {
          const d = at.current
          if (d.pointer !== -1 || d.busy || e.button !== 0) return
          e.preventDefault()
          const s = springs.current!
          // Caught wherever it is, even on its way back.
          d.pointer = e.pointerId
          d.x0 = e.clientX - s.x.x
          d.y0 = e.clientY - s.y.x
          d.from = s.y.x
          d.pulled = 0
          d.moved = 0
          s.x.stop()
          s.y.stop()
          d.vel.reset()
          e.currentTarget.setPointerCapture(e.pointerId)
          draw()
        }}
        onPointerMove={(e) => {
          const d = at.current
          if (e.pointerId !== d.pointer) return
          const y = e.clientY - d.y0
          d.vel.add(y)
          d.pulled = Math.max(d.pulled, y - d.from)
          d.moved = Math.max(d.moved, Math.abs(y - d.from), Math.abs(e.clientX - d.x0))
          springs.current!.x.set(e.clientX - d.x0)
          springs.current!.y.set(y < 0 ? -rubberband(-y, height) : y)
        }}
        onPointerUp={(e) => e.pointerId === at.current.pointer && end(true)}
        onPointerCancel={(e) => e.pointerId === at.current.pointer && end(false)}
        onLostPointerCapture={(e) => e.pointerId === at.current.pointer && end(false)}
      >
        <span className="grid place-items-center text-xs font-semibold whitespace-nowrap" style={{ height }}>
          {stage === 'loose' ? 'Let go to sign up' : stage === 'pulling' ? 'Keep pulling' : 'Pull to sign up'}
        </span>
      </span>
    </span>
  )
}
