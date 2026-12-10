/* eslint-disable @typescript-eslint/explicit-function-return-type -- a plain Node script, not app code */
// Turnout brand masters, "Counted in" (2026-12-10): four ink tally bars and the fifth stroke drawn across them in
// civic green, riding in its own paper channel. Four counted; the fifth is you, completing the count.
// Run `node build/brand/make.mjs` to regenerate the SVG masters, then `npx electron build/brand/render.cjs` for the
// PNG/ICO/ICNS icons. components/brand-mark.tsx draws the same geometry; keep the numbers in step.
import { writeFileSync } from 'node:fs'

// Optics (from the Optic rules review): bars 28 with 18 gaps, centred (45 margins), 3-unit corners. The stroke runs
// through the centre at about 28 degrees; the channel is 40 so 8 units of paper show on each side of the 24 stroke.
export const BARS = [45, 91, 137, 183]
export const BAR = { w: 28, wReversed: 26, y: 44, h: 168, r: 3 } // reversed (light on dark) bars thin by 2 (irradiation)
export const STROKE = { x1: 30, y1: 181, x2: 226, y2: 75, w: 24, channel: 40 }
export const INK = '#1f1b16'
export const GREEN = '#1d6a42'
export const PAPER = '#fbf8f1'

const bars = (w) =>
  BARS.map(
    (x) =>
      `<rect x="${x + (BAR.w - w) / 2}" y="${BAR.y}" width="${w}" height="${BAR.h}" rx="${BAR.r}"/>`
  ).join('')
const line = (stroke, width) =>
  `<line x1="${STROKE.x1}" y1="${STROKE.y1}" x2="${STROKE.x2}" y2="${STROKE.y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`
/** The mark on a 256 grid: `bar` and `stroke` colours, optional rounded tile behind it at 82% scale. */
export const svg = ({ bar = INK, stroke = GREEN, tile = null, reversed = false } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><title>Turnout</title>` +
  `<defs><mask id="channel" maskUnits="userSpaceOnUse"><rect width="256" height="256" fill="#fff"/>${line('#000', STROKE.channel)}</mask></defs>` +
  (tile
    ? `<rect width="256" height="256" rx="56" fill="${tile}"/><g transform="translate(128 128) scale(0.82) translate(-128 -128)">`
    : '') +
  `<g mask="url(#channel)" fill="${bar}">${bars(reversed ? BAR.wReversed : BAR.w)}</g>${line(stroke, STROKE.w)}` +
  (tile ? '</g>' : '') +
  `</svg>\n`

const dir = new URL('.', import.meta.url)
writeFileSync(new URL('turnout-mark.svg', dir), svg())
writeFileSync(new URL('turnout-mark-mono.svg', dir), svg({ stroke: INK }))
writeFileSync(
  new URL('turnout-mark-reversed.svg', dir),
  svg({ bar: '#efe9df', stroke: '#74cf98', reversed: true })
)
writeFileSync(new URL('turnout-icon.svg', dir), svg({ tile: PAPER }))
console.log(
  'wrote turnout-mark.svg, turnout-mark-mono.svg, turnout-mark-reversed.svg, turnout-icon.svg'
)
