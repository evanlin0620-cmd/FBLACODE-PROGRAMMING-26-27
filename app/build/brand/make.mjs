/* eslint-disable @typescript-eslint/explicit-function-return-type -- a plain Node script, not app code */
// Turnout brand masters, "Room for one more" (2026-12-23): four ink tally bars of different heights, like people
// standing together, and the fifth stroke rising across them in civic green, in its own paper channel. The fifth is you.
// Run `node build/brand/make.mjs` to regenerate the SVG masters, then `npx electron build/brand/render.cjs` for the
// PNG/ICO/ICNS icons. components/brand-mark.tsx draws the same geometry; keep the numbers in step.
import { writeFileSync } from 'node:fs'

// Each bar is [x of its centre, top]; all stand on y 228, 30 wide with 20 gaps and round ends. The sweep is 32 wide in
// a 64 channel, so 16 units of paper show on each side: that keeps the bars apart when small or photocopied.
export const BARS = [
  [53, 48],
  [103, 28],
  [153, 46],
  [203, 20]
]
export const FOOT = 228
export const BAR = { w: 30, wReversed: 28 } // light on dark reads heavier, so reversed bars thin by 2
export const SWEEP = 'M25 153Q128 141 231 78'
export const SWEEP_W = 32
export const CHANNEL = 64
export const INK = '#1f1b16'
export const GREEN = '#1d6a42'
export const PAPER = '#fbf8f1'

const bars = (w) =>
  BARS.map(([x, top]) => `<path d="M${x} ${top + 15}V${FOOT - 15}" stroke-width="${w}"/>`).join('')
const sweep = (stroke, width) =>
  `<path d="${SWEEP}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`
/** The mark on a 256 grid: `bar` and `stroke` colours, optional rounded tile behind it at 82% scale. */
export const svg = ({ bar = INK, stroke = GREEN, tile = null, reversed = false } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><title>Turnout</title>` +
  `<defs><mask id="channel" maskUnits="userSpaceOnUse"><rect width="256" height="256" fill="#fff"/>${sweep('#000', CHANNEL)}</mask></defs>` +
  (tile
    ? `<rect width="256" height="256" rx="56" fill="${tile}"/><g transform="translate(128 128) scale(0.82) translate(-128 -128)">`
    : '') +
  `<g mask="url(#channel)" stroke="${bar}" stroke-linecap="round">${bars(reversed ? BAR.wReversed : BAR.w)}</g>${sweep(stroke, SWEEP_W)}` +
  (tile ? '</g>' : '') +
  `</svg>\n`

/**
 * The 16 px icon. Bars and gaps sit on whole pixels (16 units each), so they stay sharp where the mark above blurs,
 * and it fills the tile. Too stiff to use larger.
 */
const SMALL_SWEEP = 'M24 152Q124 140 224 96'
const small =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><title>Turnout</title>` +
  `<defs><mask id="channel" maskUnits="userSpaceOnUse"><rect width="256" height="256" fill="#fff"/><path d="${SMALL_SWEEP}" fill="none" stroke="#000" stroke-width="64" stroke-linecap="round"/></mask></defs>` +
  `<rect width="256" height="256" rx="56" fill="${PAPER}"/><path mask="url(#channel)" fill="${INK}" d="M32 48h32v176H32zM80 16h32v208H80zM128 48h32v176h-32zM176 16h32v208h-32z"/>` +
  `<path d="${SMALL_SWEEP}" fill="none" stroke="${GREEN}" stroke-width="32" stroke-linecap="round"/></svg>\n`

const dir = new URL('.', import.meta.url)
writeFileSync(new URL('turnout-mark.svg', dir), svg())
writeFileSync(new URL('turnout-mark-mono.svg', dir), svg({ stroke: INK }))
writeFileSync(
  new URL('turnout-mark-reversed.svg', dir),
  svg({ bar: '#efe9df', stroke: '#74cf98', reversed: true })
)
writeFileSync(new URL('turnout-icon.svg', dir), svg({ tile: PAPER }))
writeFileSync(new URL('turnout-icon-small.svg', dir), small)
console.log(
  'wrote turnout-mark.svg, turnout-mark-mono.svg, turnout-mark-reversed.svg, turnout-icon.svg, turnout-icon-small.svg'
)
