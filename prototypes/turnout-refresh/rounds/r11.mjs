// Round 11: the round 10 body with three arm tips, plus the optical-alignment pass.
// Run `node r11.mjs` from this folder. Writes r11-*.svg and rounds-11.html.
import { readFileSync, writeFileSync } from 'node:fs'
const f = (n) => +n.toFixed(1)
const P = (x, y) => `${f(x)} ${f(y)}`
// Round 10's arm: upper edge leaves the shoulder at P1, lower edge returns to Q, both at 38.4°.
const P1 = [106, 117], u = [72 / Math.hypot(72, 57), -57 / Math.hypot(72, 57)], n = [-u[1], u[0]]
const at = (s, t) => [P1[0] + s * u[0] + t * n[0], P1[1] + s * u[1] + t * n[1]]
const W = 42 // round 10's arm was 44.6 wide against a 41 body; it now tapers 44.6 → 42 so the diagonal doesn't outweigh the upright (rule 5)
const SHOULDER = 'M24 94c30 0 59 9 82 23' // ends at P1
const BODY = 'L150 139c-18 15-25 33-25 57v19c0 5-3 8-8 8H84v-30c0-17 3-31 9-45-18-11-40-17-61-18-5 0-8-3-8-8Z'
const tips = {
  // Full round end: the hand repeats the head's circle.
  palm: (s = 120) => `L${P(...at(s, 0))}A${W / 2} ${W / 2} 0 0 1 ${P(...at(s, W))}`,
  // Square end, cut perpendicular: reads as a stroke of the old tally.
  stroke: (s = 134) => `L${P(...at(s, 0))}L${P(...at(s, W))}`,
  // Square end with 11-unit corners: the stroke, softened to match the body's 8-unit foot radius.
  soft: (s = 136, r = 11) => `L${P(...at(s - r, 0))}A${r} ${r} 0 0 1 ${P(...at(s, r))}L${P(...at(s, W - r))}A${r} ${r} 0 0 1 ${P(...at(s - r, W))}`,
}
const R10 = 'M24 94c30 0 59 9 82 23l72-57c14-11 29-18 45-21 5-1 8 2 7 7-3 22-13 40-32 55l-48 38c-18 15-25 33-25 57v19c0 5-3 8-8 8H84v-30c0-17 3-31 9-45-18-11-40-17-61-18-5 0-8-3-8-8Z'
const R10_SMALL = 'M16 98c32 0 61 9 84 23l79-61c16-12 34-18 57-21-1 27-13 47-35 64l-50 39c-19 15-25 33-25 56v27H79v-34c0-17 3-29 8-42-19-10-41-15-71-16Z'
const HEAD = { cx: 104, cy: 55, r: 24 }
const marks = {
  r10: { d: R10, head: HEAD, label: 'Round 10 (baseline)', note: 'Curved sides meet in a point: the leaf.' },
  palm: { d: SHOULDER + tips.palm() + BODY, head: HEAD, label: 'Palm', note: 'Round end. Friendly; two circles risk reading as two heads.' },
  stroke: { d: SHOULDER + tips.stroke() + BODY, head: HEAD, label: 'Stroke', note: 'Square cut. Nods to the tally; harsh against the soft body.' },
  soft: { d: SHOULDER + tips.soft() + BODY, head: HEAD, label: 'Soft stroke', note: 'Square cut, corners rounded to the foot’s radius.' },
}
// Optic rule 2 (centre by eye): the figure is box-centred but its ink centroid sits ~11 units high, so it floats.
// Rule 3 (overshoot) pulls the other way: the round head should reach slightly past the flat foot's margin.
// Unshifted the margins are top 31 / bottom 33.5; 2 down gives 33 / 31.5, which trades most of the overshoot
// for centring. Horizontally the soft tip already reaches 2 units further right than round 10, so no x shift.
const OPTICAL = 'translate(0 2)'
// Rule 6 (irradiation): light-on-graphite reads heavier, so the reversed mark is eroded ~1 unit per side.
// shortcut: done with a background-coloured stroke for the comparison; offset the real path before production.
const ERODE = 2
const svg = ({ d, head }, { fill = '#15803d', transform = '', title = 'Turnout', erode } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="${title}"><title>${title}</title>` +
  `<g fill="${fill}"${transform ? ` transform="${transform}"` : ''}${erode ? ` stroke="${erode}" stroke-width="${ERODE}" paint-order="normal"` : ''}>` +
  `<circle cx="${head.cx}" cy="${head.cy}" r="${head.r}"/><path d="${d}"/></g></svg>`
for (const k of ['palm', 'stroke', 'soft']) writeFileSync(`r11-${k}.svg`, svg(marks[k], { title: `Turnout, Count me in, ${marks[k].label}` }) + '\n')
writeFileSync('r11-soft-optical.svg', svg(marks.soft, { transform: OPTICAL, title: 'Turnout, Count me in, optically centred' }) + '\n')

// Inline drawing for the comparison page (currentColor, so each panel sets its own colour).
const inl = (m, size, o = {}) => svg(m, { fill: 'currentColor', ...o }).replace('<svg ', `<svg width="${size}" height="${size}" aria-hidden="true" `).replace(/<title>.*?<\/title>/, '').replace(/ role="img" aria-label="[^"]*"/, '')
const small = { d: R10_SMALL, head: { cx: 99, cy: 48, r: 26 } }
const font = readFileSync('rounds-8-10.html', 'utf8').match(/@font-face\{[^}]+\}/)[0]
const keys = ['r10', 'palm', 'stroke', 'soft']
const card = (k) => `<article><div class="tile">${inl(marks[k], 120)}</div><h3>${marks[k].label}</h3><p>${marks[k].note}</p>
<div class="row paper">${inl(marks[k], 26)}<b>Turnout</b><span>${inl(marks[k], 16)}</span></div>
<div class="row dark">${inl(marks[k], 26)}<b>Turnout</b><span>${inl(marks[k], 16)}</span></div></article>`
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Turnout round 11</title>
<style>${font}*{box-sizing:border-box}body{margin:0;font-family:Geist,system-ui,sans-serif;color:var(--foreground,#211e1a)}svg{display:block;flex-shrink:0}
main{display:grid;gap:12px}.micro{font:600 10px/1.4 Geist,system-ui;letter-spacing:.1em;text-transform:uppercase;opacity:.7;margin-bottom:8px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}article{border-radius:12px;background:#f7f4ee;color:#211e1a;padding:12px}
.tile{display:grid;place-items:center;background:#fff;border-radius:8px;padding:8px;color:#15803d}h3{margin:10px 0 2px;font-size:14px}p{margin:0 0 10px;font-size:11.5px;line-height:1.45;color:#584f43;min-height:50px}
.row{display:flex;align-items:center;gap:6px;border-radius:8px;padding:8px 10px;margin-top:6px}.row b{font-size:19px;font-weight:520;letter-spacing:-.04em}.row span{margin-left:auto}
.paper{background:#fff;color:#211e1a}.dark{background:#171717;color:#eee}.dark svg{color:#3fbf74}
section{border-radius:12px;padding:16px;background:#f0f0ec;color:#353b35}.pair{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:center;font-size:11px}
.pair div{border-radius:8px;padding:12px 6px;display:grid;justify-items:center;gap:6px}.box{background:#fff;color:#15803d;outline:1px dashed #c9c4bb}
.ink{background:#fff;color:#111}.rev{background:#111;color:#fff}
@media(max-width:620px){.grid,.pair{grid-template-columns:1fr 1fr}}</style><main>
<div><div class="micro">Round 11 · only the arm tip changes</div><div class="grid">${keys.map(card).join('')}</div></div>
<section><div class="micro">Optical pass on Soft stroke (rules 2, 3, 6)</div><div class="pair">
<div class="box">${inl(marks.soft, 96)}Box-centred<br>(centroid 12 high)</div>
<div class="box">${inl(marks.soft, 96, { transform: OPTICAL })}Shifted 2 down</div>
<div class="rev">${inl(marks.soft, 96, { transform: OPTICAL })}White, same path<br>(looks heavier)</div>
<div class="rev">${inl(marks.soft, 96, { transform: OPTICAL, erode: '#111' })}White, eroded 1 unit</div>
</div></section></main></html>`
writeFileSync('rounds-11.html', html)
console.log('wrote', keys.length - 1, 'variants + optical')
