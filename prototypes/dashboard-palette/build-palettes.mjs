/**
 * Throwaway: derives every main.css token for 4 candidate palettes (P1-P4) from the design-database seeds, nudging shades
 * until each text pair is 4.5:1 and each UI edge 3:1, then writes app/src/renderer/src/dev/prototype/prototype-palettes.ts.
 * P0 is read straight from main.css so the baseline can't drift.   node prototypes/dashboard-palette/build-palettes.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { ratio, parse, check } from '../../app/src/renderer/src/dev/prototype/prototype-contrast.ts'

const CSS = '../../app/src/renderer/src/assets/main.css'
const OUT = '../../app/src/renderer/src/dev/prototype/prototype-palettes.ts'
const here = new URL('.', import.meta.url)

// ---- colour helpers ----
const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const rgbOf = (c) => parse(c).rgb
const mix = (a, b, t) => {
  const x = rgbOf(a), y = rgbOf(b)
  return hex(x.map((v, i) => v * (1 - t) + y[i] * t))
}
function toHsl(c) {
  const [r, g, b] = rgbOf(c).map((v) => v / 255)
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function fromHsl([h, s, l]) {
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return hex([f(0) * 255, f(8) * 255, f(4) * 255])
}
/** Moves `c` along lightness (toward black if dir<0, white if dir>0) until it reaches `need` against every surface. */
function ensure(c, surfaces, need, dir) {
  let [h, s, l] = toHsl(c)
  for (let i = 0; i < 400; i++) {
    const cur = fromHsl([h, s, l])
    if (surfaces.every((b) => ratio(cur, b) >= need)) return cur
    l += dir * 0.005
    if (l < 0 || l > 1) break
  }
  return dir < 0 ? '#000000' : '#ffffff'
}
const alpha = (c, a) => `rgb(${rgbOf(c).map(Math.round).join(' ')} / ${a})`
/** The faintest ink alpha whose edge reaches 3:1 on every surface. */
function edge(ink, surfaces) {
  for (let a = 0.2; a <= 1; a += 0.01) {
    const v = alpha(ink, a.toFixed(2))
    if (surfaces.every((b) => ratio(v, b) >= 3.02)) return v
  }
  return alpha(ink, 1)
}

// ---- P0: read main.css ----
const css = readFileSync(new URL(CSS, here), 'utf8')
const block = (sel) => {
  const body = new RegExp(`${sel}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(css)[1]
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+?);/g)].map((m) => [m[1], m[2].trim()]))
}
const p0 = { light: block(':root'), dark: block('\\.dark') }
delete p0.light.radius
p0.light['proto-accent'] = p0.light.primary
p0.light['proto-accent-foreground'] = '#ffffff'
p0.dark['proto-accent'] = p0.dark.primary
p0.dark['proto-accent-foreground'] = p0.dark['primary-foreground']

// ---- P1-P4 ----
const WHITE = '#ffffff'
function build(seed) {
  const { bg, fg, primary, accent, second, hue, darkSat } = seed
  // ---------- light ----------
  const B = bg
  const C = mix(bg, WHITE, 0.72)
  const P = ensure(primary, [WHITE, B, C], 4.5, -1)
  const muted = mix(B, fg, 0.07)
  const sidebarBg = mix(B, fg, 0.045)
  const text2 = ensure(mix(fg, B, 0.2), [B, C, muted], 7, -1)
  const mutedFg = ensure(mix(fg, B, 0.42), [B, C, muted, sidebarBg], 4.5, -1)
  const acc = ensure(accent, [WHITE, B, C], 4.5, -1)
  const warnBg = '#f8e5c0'
  const S = seed.success ?? P
  const successBg = mix(S, WHITE, 0.86)
  const paper = mix(B, WHITE, 0.55)
  const L = {
    background: B,
    foreground: fg,
    card: C,
    'card-foreground': fg,
    popover: C,
    'popover-foreground': fg,
    primary: P,
    'primary-foreground': WHITE,
    secondary: muted,
    'secondary-foreground': fg,
    muted,
    'muted-foreground': mutedFg,
    accent: mix(B, fg, 0.1),
    'accent-foreground': fg,
    destructive: ensure('#b42318', [B, C], 4.5, -1),
    warning: ensure('#94470a', [warnBg, C], 4.5, -1),
    'warning-bg': warnBg,
    'success-bg': successBg,
    'success-fg': ensure(mix(S, '#000000', 0.45), [successBg], 7, -1),
    border: alpha(fg, 0.12),
    input: edge(fg, [B, C]),
    ring: ensure(P, [B, C], 3, -1),
    'chart-1': P,
    'chart-2': ensure(second, [C], 3, -1),
    'chart-3': ensure(accent, [C], 3, -1),
    'chart-4': ensure('#9333ea', [C], 3, -1),
    'chart-5': ensure('#64748b', [C], 3, -1),
    sidebar: sidebarBg,
    'sidebar-foreground': fg,
    'sidebar-primary': P,
    'sidebar-primary-foreground': WHITE,
    'sidebar-accent': C,
    'sidebar-accent-foreground': fg,
    'sidebar-border': alpha(fg, 0.12),
    'sidebar-ring': P,
    track: mix(B, fg, 0.12),
    'text-2': text2,
    paper,
    'paper-ink': fg,
    'paper-ink-2': ensure(mix(fg, paper, 0.28), [paper], 4.5, -1),
    'slot-filled': mix(fg, B, 0.1),
    'slot-open': mix(B, fg, 0.14),
    'pending-a': mix(P, C, 0.65),
    'pending-b': C,
    'proto-accent': acc,
    'proto-accent-foreground': WHITE
  }
  // ---------- dark ----------
  const dk = (l, s = darkSat) => fromHsl([hue, s, l])
  const dB = dk(0.075), dC = dk(0.105), dPop = dk(0.13), dSec = dk(0.135), dSide = dk(0.075)
  const dFg = dk(0.92, 0.25)
  const bright = (c, l) => { const [h, s] = toHsl(c); return fromHsl([h, Math.min(s, 0.6), l]) }
  const dP = ensure(bright(P, 0.62), [dB, dC, dPop], 4.5, +1)
  const dPf = ensure(dk(0.07, 0.45), [dP], 4.5, -1)
  const dWarnBg = '#33270f'
  const dS = seed.success ? ensure(bright(seed.success, 0.6), [dB, dC], 4.5, +1) : dP
  const dSuccessBg = mix(dB, dS, 0.14)
  const dAcc = ensure(bright(acc, 0.62), [dB, dC], 4.5, +1)
  const dText2 = ensure(dk(0.78, 0.15), [dB, dC, dSec], 7, +1)
  const dPaper = dk(0.095)
  const D = {
    background: dB,
    foreground: dFg,
    card: dC,
    'card-foreground': dFg,
    popover: dPop,
    'popover-foreground': dFg,
    primary: dP,
    'primary-foreground': dPf,
    secondary: dSec,
    'secondary-foreground': dFg,
    muted: dSec,
    'muted-foreground': ensure(dk(0.62, 0.12), [dB, dC, dSec], 4.5, +1),
    accent: dk(0.155),
    'accent-foreground': dFg,
    destructive: ensure('#f07a6a', [dB, dC], 4.5, +1),
    warning: ensure('#e5ad52', [dWarnBg, dC], 4.5, +1),
    'warning-bg': dWarnBg,
    'success-bg': dSuccessBg,
    'success-fg': ensure(mix(dS, WHITE, 0.45), [dSuccessBg], 7, +1),
    border: alpha(dFg, 0.09),
    input: edge(dFg, [dB, dC]),
    ring: dP,
    'chart-1': dP,
    'chart-2': ensure(mix(second, WHITE, 0.4), [dC], 3, +1),
    'chart-3': ensure(mix(accent, WHITE, 0.25), [dC], 3, +1),
    'chart-4': ensure('#b48ad6', [dC], 3, +1),
    'chart-5': ensure('#8c8c8c', [dC], 3, +1),
    sidebar: dSide,
    'sidebar-foreground': dFg,
    'sidebar-primary': dP,
    'sidebar-primary-foreground': dPf,
    'sidebar-accent': dk(0.14),
    'sidebar-accent-foreground': dFg,
    'sidebar-border': alpha(dFg, 0.09),
    'sidebar-ring': dP,
    track: dk(0.17),
    'text-2': dText2,
    paper: dPaper,
    'paper-ink': dFg,
    'paper-ink-2': ensure(dk(0.7, 0.15), [dPaper], 4.5, +1),
    'slot-filled': dk(0.85, 0.2),
    'slot-open': dk(0.22),
    'pending-a': mix(dB, dP, 0.38),
    'pending-b': dC,
    'proto-accent': dAcc,
    'proto-accent-foreground': ensure(dk(0.07, 0.4), [dAcc], 4.5, -1)
  }
  return { light: L, dark: D }
}

const defs = [
  {
    id: 'P0', n: 1, name: 'Community Hall', note: 'Current tokens, unchanged', seeds: 'main.css',
    tokens: p0
  },
  {
    id: 'P1', n: 2, name: 'Organic Biophilic', note: 'Green + amber', seeds: 'primary #15803D, secondary #22C55E, accent #D97706, bg #F0FDF4 (warmed), fg #14532D',
    tokens: build({ bg: mix('#F0FDF4', '#f3eee4', 0.4), fg: '#14532D', primary: '#15803D', second: '#22C55E', accent: '#D97706', hue: 140, darkSat: 0.22 })
  },
  {
    id: 'P2', n: 3, name: 'Compassion blue + action orange', note: 'Cyan + orange', seeds: 'primary #0891B2, accent #EA580C, bg #ECFEFF, fg #164E63',
    tokens: build({ bg: '#ECFEFF', fg: '#164E63', primary: '#0891B2', second: '#0891B2', accent: '#EA580C', success: '#15803d', hue: 195, darkSat: 0.3 })
  },
  {
    id: 'P3', n: 4, name: 'Teal focus + action orange', note: 'Teal + orange', seeds: 'primary #0D9488, accent #EA580C, bg #F0FDFA, fg #134E4A',
    tokens: build({ bg: '#F0FDFA', fg: '#134E4A', primary: '#0D9488', second: '#0284c7', accent: '#EA580C', hue: 175, darkSat: 0.28 })
  },
  {
    id: 'P4', n: 5, name: 'Civic blue + service green', note: 'Blue + green', seeds: 'primary #1E40AF, accent #16A34A, bg #EFF6FF, fg #1E3A8A',
    tokens: build({ bg: '#EFF6FF', fg: '#1E3A8A', primary: '#1E40AF', second: '#0284c7', accent: '#16A34A', success: '#15803d', hue: 222, darkSat: 0.3 })
  }
]

// ---- report + write ----
let bad = 0
for (const d of defs) {
  for (const mode of ['light', 'dark']) {
    const fails = check(d.tokens[mode]).filter((c) => !c.pass)
    bad += fails.length
    console.log(`${d.id} ${mode}: ${fails.length ? fails.map((f) => `${f.label} ${f.got.toFixed(2)}<${f.need}`).join('; ') : 'all pass'}`)
  }
}
const ts = `/**
 * THROWAWAY prototype data, generated by prototypes/dashboard-palette/build-palettes.mjs (do not edit by hand).
 * Every token main.css defines, light and dark, for five palettes, plus --proto-accent (the action colour the prototype
 * variants use; the app has no such token). Values are nudged until text pairs reach 4.5:1 and UI edges 3:1.
 */
import type { Tokens } from './prototype-contrast'

export interface ProtoPalette {
  id: string
  /** The 1-5 key that picks it. */
  key: number
  name: string
  note: string
  seeds: string
  light: Tokens
  dark: Tokens
}

export const PALETTES: ProtoPalette[] = ${JSON.stringify(defs.map((d) => ({ id: d.id, key: d.n, name: d.name, note: d.note, seeds: d.seeds, light: d.tokens.light, dark: d.tokens.dark })), null, 2)}
`
writeFileSync(new URL(OUT, here), ts)
console.log(bad ? `${bad} failing pairs` : 'every pair passes')
