/** Motion tokens from assets/main.css, for motion timed in JS. CSS reads the same variables directly. */

const cache = new Map<string, number>()

/** A timing token (`--name: 45ms`) in milliseconds. Tokens never change at runtime, so each is read once. */
export function motionMs(name: string): number {
  let v = cache.get(name)
  if (v === undefined) {
    // The build rewrites 900ms as .9s, so read the unit.
    const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
    v = (parseFloat(raw) || 0) * (raw.endsWith('ms') ? 1 : 1000)
    cache.set(name, v)
  }
  return v
}

/** When the i-th item of a once-per-login sequence starts, in ms: `--<name>-start` plus i times `--<name>-gap`. */
export const step = (name: string, i = 0): number =>
  motionMs(`${name}-start`) + motionMs(`${name}-gap`) * i
