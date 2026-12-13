// Throwaway: builds index.html (contact sheet) from shots.json and the palette data.
import { readFileSync, writeFileSync } from 'node:fs'
import { PALETTES } from '../../app/src/renderer/src/dev/prototype/prototype-palettes.ts'
import { check } from '../../app/src/renderer/src/dev/prototype/prototype-contrast.ts'
const shots = JSON.parse(readFileSync(new URL('shots.json', import.meta.url), 'utf8'))
const find = (f) => shots.find((s) => s.file === `shots/${f}.png`)
const fig = (s) => `<figure><a href="${s.file}"><img src="${s.file}" loading="lazy" alt="${s.label}"></a><figcaption>${s.label}</figcaption></figure>`
const names = ['Current', 'Bento', 'Agenda']
const KEYS = ['background', 'card', 'foreground', 'primary', 'proto-accent', 'text-2', 'muted-foreground', 'success-fg', 'success-bg', 'input', 'ring']
const swatch = (c) => `<span class="sw" style="background:${c}" title="${c}"></span>`
const rows = PALETTES.map((p) => {
  const cell = (m) => {
    const r = check(p[m])
    const ok = r.filter((c) => c.pass).length
    const low = r.reduce((a, b) => (b.got / b.need < a.got / a.need ? b : a))
    return `<td><b class="${ok === r.length ? 'ok' : 'bad'}">${ok === r.length ? '✓' : '✗'} ${ok}/${r.length}</b><br><small>tightest: ${low.label} ${low.got.toFixed(2)} (needs ${low.need})</small></td>`
  }
  const hexes = (m) => `<td class="hex">${KEYS.map((k) => `<span>${swatch(p[m][k])}${k.replace('proto-accent', 'action')} <code>${p[m][k]}</code></span>`).join('')}</td>`
  return `<tr><th>P${p.key - 1}<br>${p.name}<br><small>${p.seeds}</small></th>${cell('light')}${hexes('light')}${cell('dark')}${hexes('dark')}</tr>`
}).join('')
const matrix = [0, 1, 2].map((v) => `<h3>${'ABC'[v]} · ${names[v]}</h3><div class="row5">${[1, 2, 3, 4, 5].map((p) => fig(find(`${'ABC'[v]}-p${p}-light`))).join('')}</div>`).join('')
const darkA = `<div class="row5">${[1, 2, 3, 4, 5].map((p) => fig(find(`A-p${p}-dark`))).join('')}</div>`
const darkBC = `<div class="row4">${['B-p1-dark', 'B-p3-dark', 'C-p1-dark', 'C-p3-dark'].map((f) => fig(find(f))).join('')}</div>`
const small = `<div class="row4">${['960-B-p1-light', '960-B-p3-light', '960-C-p1-light', '960-C-p3-light'].map((f) => fig(find(f))).join('')}</div>`
const scrolled = `<div class="row4">${['scrolled-B-p1-light', 'scrolled-C-p1-light'].map((f) => fig(find(f))).join('')}</div>`
writeFileSync(new URL('index.html', import.meta.url), `<!doctype html><meta charset="utf-8"><title>Turnout: dashboard palette × pattern prototype</title>
<style>
body{font:15px/1.45 system-ui,sans-serif;margin:0;padding:24px 32px;background:#18181b;color:#e4e4e7}
h1{font-size:22px;margin:0 0 4px}h2{margin:40px 0 8px;font-size:18px;border-top:1px solid #3f3f46;padding-top:16px}h3{margin:16px 0 6px;font-size:15px;color:#a1a1aa}
p{max-width:80ch;color:#a1a1aa}code{font:12px ui-monospace,monospace;color:#d4d4d8}small{color:#a1a1aa}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #3f3f46;padding:8px;vertical-align:top;text-align:left}th{width:190px}
.ok{color:#6ee7b7}.bad{color:#fca5a5}.hex span{display:inline-block;width:215px;margin:1px 0}.sw{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #71717a;vertical-align:-2px;margin-right:6px}
.row5{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.row4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
figure{margin:0}img{width:100%;border:1px solid #3f3f46;border-radius:6px;display:block}figcaption{margin-top:4px;font-size:12px;color:#a1a1aa}
</style>
<h1>Dashboard: palette × pattern</h1>
<p>Throwaway prototype, never shipped. P0 is the current Community Hall tokens; P1–P4 are the database seeds with shades nudged to WCAG AA. Patterns: A is the current page, B is Bento, C is Agenda. Click a shot for full size. The pill at the bottom of each shot is the prototype switcher, not part of the design. The activity-type band colours are fixed hex in the app, so they do not change with the palette.</p>
<h2>Palettes and contrast</h2>
<table><tr><th>Palette</th><th>Light AA</th><th>Light values</th><th>Dark AA</th><th>Dark values</th></tr>${rows}</table>
<h2>Every pattern × palette, light, 1280×800</h2>${matrix}
<h2>Every palette in dark, pattern A</h2>${darkA}
<h2>B and C in dark (P0 and P2)</h2>${darkBC}
<h2>Smallest window, 960×640 (B and C, P0 and P2)</h2>${small}
<h2>B and C scrolled to the bottom (P0)</h2>${scrolled}
`)
console.log('ok')
