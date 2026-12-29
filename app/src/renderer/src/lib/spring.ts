/**
 * A small spring for things you can grab: the flyer sheet and the tab you pull to sign up.
 * Tuned with Apple's two numbers (damping ratio and response, from "Designing Fluid Interfaces") instead of
 * mass and stiffness. It always re-targets from where it is and how fast it's moving, so an animation can be
 * caught and thrown again mid-flight without a jump. With reduced motion it lands at once.
 */

const reduced = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export class Spring {
  x: number
  v = 0
  private target: number
  private raf = 0
  constructor(
    x: number,
    private onUpdate: (x: number) => void,
    public damping = 1,
    public response = 0.4
  ) {
    this.x = x
    this.target = x
  }

  to(
    target: number,
    opts: { velocity?: number; damping?: number; response?: number; onRest?: () => void } = {}
  ): void {
    this.target = target
    if (opts.velocity !== undefined) this.v = opts.velocity
    if (reduced()) {
      this.set(target)
      opts.onRest?.()
      return
    }
    const response = opts.response ?? this.response
    const k = ((2 * Math.PI) / response) ** 2
    const c = (4 * Math.PI * (opts.damping ?? this.damping)) / response
    let last = performance.now()
    cancelAnimationFrame(this.raf)
    const tick = (now: number): void => {
      let dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240) // small steps keep a stiff spring stable
        this.v += (-k * (this.x - this.target) - c * this.v) * h
        this.x += this.v * h
        dt -= h
      }
      if (Math.abs(this.v) < 0.5 && Math.abs(this.x - this.target) < 0.25) {
        this.set(this.target)
        opts.onRest?.()
        return
      }
      this.onUpdate(this.x)
      this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  set(x: number): void {
    cancelAnimationFrame(this.raf)
    this.x = x
    this.target = x
    this.v = 0
    this.onUpdate(x)
  }

  stop(): void {
    cancelAnimationFrame(this.raf)
  }
}

/** Where a flick would come to rest, using scroll-style exponential deceleration (Apple's projection). */
export const project = (velocity: number, rate = 0.998): number =>
  ((velocity / 1000) * rate) / (1 - rate)

/** Resistance that grows the further something is pulled past an edge. */
export const rubberband = (over: number, dimension: number, c = 0.55): number =>
  (over * dimension * c) / (dimension + c * Math.abs(over))

/** Pointer speed in px/s from the last 80ms of movement. A pause before letting go reads as zero. */
export function velocityTracker(clock: () => number = () => performance.now()): {
  reset: () => void
  add: (x: number) => void
  get: () => number
} {
  let samples: { t: number; x: number }[] = []
  const fresh = (): void => {
    const t = clock()
    samples = samples.filter((s) => t - s.t < 80)
  }
  return {
    reset: () => void (samples = []),
    add: (x) => {
      samples.push({ t: clock(), x })
      fresh()
    },
    get: () => {
      fresh()
      if (samples.length < 2) return 0
      const a = samples[0]!
      const b = samples[samples.length - 1]!
      return b.t === a.t ? 0 : ((b.x - a.x) / (b.t - a.t)) * 1000
    }
  }
}
