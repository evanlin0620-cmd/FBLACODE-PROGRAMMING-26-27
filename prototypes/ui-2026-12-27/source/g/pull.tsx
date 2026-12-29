/* eslint-disable react-refresh/only-export-components */
/**
 * PROTOTYPE variant G: pulling a tab off a flyer to sign up.
 * The tab is a strip tucked under the flyer. It follows the pointer 1:1; once its hidden part is out (REACH) it comes
 * loose in your hand. Only letting go of a loose tab signs you up: a tap, a short pull, pushing it back, Escape, a lost
 * pointer and a flick upwards all put it back. The Sign up button plays the same pull by itself.
 */
import { useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { SignupButton } from '@/components/activity'
import { closedLabel } from '@/lib/format'
import { refreshNavCounts, useMutation } from '@/lib/hooks'
import { motionMs } from '@/lib/motion'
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
  strip: React.RefObject<Strip | null>
  pending: boolean
  a: Activity
  onChange: () => Promise<unknown>
  /** `byHand`: the tab is already loose. */
  join: (byHand?: boolean) => Promise<void>
}

/** One flyer's sign-up, shared by its tab and its button. */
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
    // The request leaves at once; the pull runs beside it, never in front of it.
    const [r] = await Promise.all([m.run({ activityId: a.id }), byHand ? undefined : s?.out()])
    if (!r) return s?.back()
    if (r.status === 'confirmed') {
      toast.success(`You’re signed up for ${a.title}.`, { description: 'A confirmation is in your notifications.' })
      void s?.pocket().then(refreshNavCounts) // the count in the menu rolls as the tab arrives
      if (!s) refreshNavCounts()
    } else {
      toast.success(`You’re #${r.position} on the waitlist.`, { description: 'We’ll notify you if a spot opens.' })
      refreshNavCounts()
    }
    await onChange()
  }
  return { strip, pending: m.pending, a, onChange, join }
}

/** Sign up, join the waitlist, cancel, or why you can't: whatever this volunteer can do about this shift. */
export function SignUp({ pull, size = 'default' }: { pull: Pull; size?: 'default' | 'sm' }): React.JSX.Element {
  const { a } = pull
  const box = useRef<HTMLSpanElement>(null)
  const open = !a.mySignup && !closedLabel(a) && a.confirmed < a.capacity
  return (
    <span ref={box} className="inline-flex">
      {open ? (
        <Button
          size={size}
          className="c-join"
          aria-label={`Sign up for ${a.title}`}
          pending={pull.pending}
          onClick={async () => {
            await pull.join()
            // Sign up became Cancel: keep a keyboard user where they were.
            if (document.activeElement === document.body) box.current?.querySelector('button')?.focus({ preventScroll: true })
          }}
        >
          Sign up
        </Button>
      ) : (
        <SignupButton activity={a} onChange={pull.onChange} size={size} />
      )}
    </span>
  )
}

/** The tab itself. Hidden from screen readers and the keyboard: the button beside it does the same. */
export function PullTab({ pull, height, emerge }: { pull: Pull; height: number; emerge: boolean }): React.JSX.Element {
  const [stage, setStage] = useState<'rest' | 'pulling' | 'loose'>('rest')
  return (
    <span className="c-pull" style={{ '--reach': `${REACH}px` } as CSSProperties} aria-hidden data-print-hide>
      <StripEl ref={pull.strip} pull={pull} height={height} emerge={emerge} stage={stage} setStage={setStage} />
    </span>
  )
}

function StripEl({ ref, pull, height, emerge, stage, setStage }: {
  ref: Ref<Strip>
  pull: Pull
  height: number
  emerge: boolean
  stage: 'rest' | 'pulling' | 'loose'
  setStage: (s: 'rest' | 'pulling' | 'loose') => void
}): React.JSX.Element {
  const el = useRef<HTMLSpanElement>(null)
  const at = useRef({ pointer: -1, x0: 0, y0: 0, from: 0, pulled: 0, busy: false, stage: 'rest', vel: velocityTracker() })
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
      el.current.closest('.c-poster')?.toggleAttribute('data-held', now === 'loose')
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
      x: new Spring(0, draw, 0.8, 0.3), // A's sheet: damping 0.8, response 0.3
      y: new Spring(0, draw, 0.8, 0.3),
      loose: new Spring(0, (v) => { off.current = v; draw() }, 0.7, 0.22)
    }
    springs.current = s
    if (emerge) {
      s.y.set(-height)
      s.y.to(0)
    }
    const flyer = el.current?.closest('.c-poster')
    return () => {
      flyer?.removeAttribute('data-held')
      s.x.stop()
      s.y.stop()
      s.loose.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per tab; `emerge` is only how it arrives
  }, [])

  /** Never with speed downwards: a short flick would carry it past REACH by itself. */
  const home = (vx = 0, vy = 0): void => {
    springs.current?.x.to(0, { velocity: vx, damping: 1 })
    springs.current?.y.to(0, { velocity: Math.min(0, vy), damping: Math.abs(vy) > 300 ? 0.8 : 1 })
  }

  useImperativeHandle(ref, () => ({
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
      wrap.dataset.poster = pull.a.type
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
        { duration: motionMs('g-pocket'), easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'both' }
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
    window.removeEventListener('keydown', onEscape, true)
    window.removeEventListener('blur', onBlur)
    const s = springs.current!
    const v = d.vel.get()
    // Loose, not flicked away, and pulled in this grab: catching a tab on its way back and letting go isn't a yes.
    if (keep && d.stage === 'loose' && d.pulled >= 12 && v > -400) {
      d.busy = true
      void pull.join(true)
      return
    }
    // A tap: the tab bobs, to show it's something to pull.
    if (keep && s.y.x < 3 && Math.abs(s.x.x) < 3) s.y.to(0, { velocity: 260, damping: 0.6, response: 0.3 })
    else home(0, v)
    draw()
  }
  const onEscape = useRef((e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    endRef.current(false)
  }).current
  const onBlur = useRef((): void => endRef.current(false)).current
  const endRef = useRef(end)
  useLayoutEffect(() => {
    endRef.current = end
  })
  useLayoutEffect(() => () => {
    window.removeEventListener('keydown', onEscape, true)
    window.removeEventListener('blur', onBlur)
  }, [onEscape, onBlur])

  return (
    <span
      ref={el}
      className="c-strip"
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
        s.x.stop()
        s.y.stop()
        d.vel.reset()
        e.currentTarget.setPointerCapture(e.pointerId)
        window.addEventListener('keydown', onEscape, true)
        window.addEventListener('blur', onBlur)
        draw()
      }}
      onPointerMove={(e) => {
        const d = at.current
        if (e.pointerId !== d.pointer) return
        const y = e.clientY - d.y0
        d.vel.add(y)
        d.pulled = Math.max(d.pulled, y - d.from)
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
  )
}
