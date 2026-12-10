// Round 12: Soft stroke made production-shaped and tried in the Community Hall palette the app now uses.
// - the optical shift (2 down) is baked into the coordinates instead of a transform
// - a matching small drawing for 20 px and under, with the same square soft end (round 10's small one kept the leaf tip)
// - judged where the mark will actually live: paper sidebar, charcoal sidebar, app icon tiles, certificate, small sizes,
//   each beside the shipping tally in the same slot
// Run `node r12.mjs` from this folder. Writes r12-*.svg and rounds-12.html.
import { readFileSync, writeFileSync } from 'node:fs'
const f = (n) => +n.toFixed(1)

// An arm from the shoulder joint P1 at the given angle, W wide at the end, with a square end and r-rounded corners.
function soft({ P1, dir, W, s, r }) {
  const len = Math.hypot(...dir), u = [dir[0] / len, dir[1] / len], n = [-u[1], u[0]]
  const at = (a, b) => `${f(P1[0] + a * u[0] + b * n[0])} ${f(P1[1] + a * u[1] + b * n[1])}`
  return `L${at(s - r, 0)}A${r} ${r} 0 0 1 ${at(s, r)}L${at(s, W - r)}A${r} ${r} 0 0 1 ${at(s - r, W)}`
}
const DY = 2 // Optic rule 2, measured in round 11: the figure's ink sits ~11 units high in its box
const big = {
  head: { cx: 104, cy: 55 + DY, r: 24 },
  d: `M24 ${94 + DY}c30 0 59 9 82 23` + soft({ P1: [106, 117 + DY], dir: [72, -57], W: 42, s: 136, r: 11 }) +
    `L150 ${139 + DY}c-18 15-25 33-25 57v19c0 5-3 8-8 8H84v-30c0-17 3-31 9-45-18-11-40-17-61-18-5 0-8-3-8-8Z`,
}
// The small drawing: heavier arm and body, bigger head gap, same square soft end so 20 px and 32 px read as one mark.
const small = {
  head: { cx: 99, cy: 48, r: 26 },
  d: 'M16 98c32 0 61 9 84 23' + soft({ P1: [100, 121], dir: [79, -61], W: 46, s: 150, r: 12 }) +
    'L151 142c-19 15-25 33-25 56v27H79v-34c0-17 3-29 8-42-19-10-41-15-71-16Z',
}
const tally = {
  d: readFileSync('../../../app/build/brand/turnout-mark.svg', 'utf8').match(/ d="([^"]+)"/)[1],
  dSmall: readFileSync('../../../app/build/brand/turnout-mark-small.svg', 'utf8').match(/ d="([^"]+)"/)[1],
}
const shape = (m) => `<circle cx="${m.head.cx}" cy="${m.head.cy}" r="${m.head.r}"/><path d="${m.d}"/>`
const file = (m, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="#1d6a42" role="img" aria-label="${title}"><title>${title}</title>${shape(m)}</svg>\n`
writeFileSync('r12-count-me-in.svg', file(big, 'Turnout, Count me in'))
writeFileSync('r12-count-me-in-small.svg', file(small, 'Turnout, Count me in, small drawing'))

// Irradiation (Optic rule 6): light-on-dark reads heavier, so reversed uses erode ~1 unit per side.
// shortcut: a stroke in the tile/background colour, fine for this comparison; offset the real path before production.
const mark = (size, { tile, erode, which = 'new' } = {}) => {
  const isSmall = size <= 20
  const inner = which === 'tally' ? `<path d="${isSmall ? tally.dSmall : tally.d}"/>` : shape(isSmall ? small : big)
  const g = erode ? `<g stroke="${erode}" stroke-width="2">${inner}</g>` : inner
  const body = tile ? `<rect width="256" height="256" rx="56" fill="${tile}"/><g transform="translate(128 128) scale(0.66) translate(-128 -128)">${g}</g>` : g
  return `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${body}</svg>`
}
const font = readFileSync('rounds-8-10.html', 'utf8').match(/@font-face\{[^}]+\}/)[0]
const P = { paper: '#f3eee4', card: '#fffcf5', sidebar: '#ece5d8', ink: '#1f1b16', ink2: '#6a6054', green: '#1d6a42', charcoal: '#161412', darkInk: '#efe9df', darkGreen: '#74cf98', cert: '#fbf8f1' }
// Optic rule 1: the open figure looks lighter than the solid tally at the same size, so the lockup draws it 10% larger.
const brandRow = (which, dark) => `<div class="brand">${mark(which === 'new' ? 26 : 24, { which, erode: dark ? P.charcoal : null })}<div><b>Turnout</b><small>Riverside Community Partners</small></div></div>`
const sizes = (which) => `<div class="sizes">${[64, 32, 20, 16].map((s) => mark(s, { which })).join('')}</div>`
const tiles = (which) => `<div class="tiles">
  <figure>${mark(96, { which, tile: P.green, erode: P.green }).replace('fill="currentColor"', `fill="${P.cert}"`)}${mark(32, { which, tile: P.green }).replace('fill="currentColor"', `fill="${P.cert}"`)}<figcaption>Green tile</figcaption></figure>
  <figure>${mark(96, { which, tile: P.card }).replace('fill="currentColor"', `fill="${P.green}"`)}${mark(32, { which, tile: P.card }).replace('fill="currentColor"', `fill="${P.green}"`)}<figcaption>Paper tile</figcaption></figure>
  <figure>${mark(96, { which, tile: P.charcoal, erode: P.charcoal }).replace('fill="currentColor"', `fill="${P.darkGreen}"`)}${mark(32, { which, tile: P.charcoal }).replace('fill="currentColor"', `fill="${P.darkGreen}"`)}<figcaption>Charcoal tile</figcaption></figure></div>`
const column = (which, label) => `<section><h2>${label}</h2>
  <div class="ctx light">${brandRow(which)}</div>
  <div class="ctx dark">${brandRow(which, true)}</div>
  <div class="ctx cert"><div class="certhead">${mark(26, { which })}<div><b>Riverside Community Partners</b><small>via Turnout</small></div></div></div>
  <div class="ctx light">${sizes(which)}</div>
  ${tiles(which)}</section>`
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Turnout round 12</title>
<style>${font}*{box-sizing:border-box}body{margin:0;font-family:Geist,system-ui,sans-serif}svg{display:block;flex-shrink:0}
main{display:grid;grid-template-columns:1fr 1fr;gap:12px}section{border-radius:12px;background:${P.paper};color:${P.ink};padding:14px;display:grid;gap:8px}
h2{margin:0 0 2px;font-size:13px;font-weight:500;color:${P.ink2}}.ctx{border-radius:8px;padding:12px 14px}
.light{background:${P.sidebar};color:${P.ink}}.dark{background:${P.charcoal};color:${P.darkInk}}.cert{background:${P.cert};color:${P.green};outline:1px solid rgb(31 27 22/.15);outline-offset:-4px}
.brand,.certhead{display:flex;align-items:center;gap:9px;line-height:1.2}.brand b{display:block;font-size:15px;font-weight:500;letter-spacing:-.01em}.brand small{display:block;font-size:12px;opacity:.7}
.certhead b{display:block;font-size:14px;font-weight:500;color:${P.ink}}.certhead small{display:block;font-size:11px;color:${P.ink2}}
.sizes{display:flex;align-items:center;gap:18px;color:${P.ink}}.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
figure{margin:0;display:grid;justify-items:center;gap:6px;background:${P.card};border-radius:8px;padding:10px 4px}figcaption{font-size:11px;color:${P.ink2}}
@media(max-width:620px){main{grid-template-columns:1fr}}</style>
<main>${column('new', 'Round 12 · Count me in, soft end')}${column('tally', 'Shipping · tally mark')}</main></html>`
writeFileSync('rounds-12.html', html)
console.log('wrote r12-count-me-in.svg, r12-count-me-in-small.svg, rounds-12.html')
