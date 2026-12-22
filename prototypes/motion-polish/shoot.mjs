/**
 * PROTOTYPE judge harness, throwaway. For one variant of the volunteer-home prototype, at 1440x900 and 960x640 in
 * light and dark: signs in (the welcome entrance), opens the shift sheet, and records page errors, horizontal
 * overflow, axe critical/serious violations, every animated property (layout = fail, paint keyframes = flagged),
 * dropped frames, and screenshots. Then 10x slowed keyframe strips of the entrance, sheet open and sheet close.
 *   cd app && npx electron-vite build --mode prototype --outDir out-proto-b && node ../prototypes/motion-polish/shoot.mjs B out-proto-b
 * Writes prototypes/motion-polish/shots/<X>-*.png, frames/<X>/*.png and results-<X>.json.
 * The variant's shift-sheet opener must have an accessible name ending in ", shift details".
 */
import { createRequire } from 'node:module'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const app$ = join(here, '../../app')
const req = createRequire(join(app$, 'package.json'))
const { _electron: electron, chromium } = req('@playwright/test')
const AXE = readFileSync(req.resolve('axe-core/axe.min.js'), 'utf8')
const X = process.argv[2] ?? 'A'
const build = process.argv[3] ?? 'out-proto'
const SHOTS = join(here, 'shots')
const FRAMES = join(here, 'frames', X)
mkdirSync(SHOTS, { recursive: true })
mkdirSync(FRAMES, { recursive: true })

function record(ms) {
  const desc = (a) => {
    const t = a.effect?.target
    if (!t) return '?'
    const cls = typeof t.className === 'string' ? t.className.split(/\s+/).slice(0, 3).join('.') : ''
    return `${t.tagName.toLowerCase()}${cls ? '.' + cls : ''}${a.effect?.pseudoElement ?? ''}`
  }
  const props = (a) => {
    if ('transitionProperty' in a) return [a.transitionProperty]
    const frames = a.effect?.getKeyframes() ?? []
    const skip = new Set(['offset', 'computedOffset', 'easing', 'composite'])
    const keys = new Set(frames.flatMap((f) => Object.keys(f)).filter((k) => !skip.has(k)))
    return [...keys].filter((k) => frames.length < 2 || new Set(frames.map((f) => String(f[k]))).size > 1)
  }
  return new Promise((resolve) => {
    const seen = new Map()
    const times = []
    const t0 = performance.now()
    const tick = (t) => {
      const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
      for (const a of running) {
        const name = a.animationName ?? ('transitionProperty' in a ? 'transition' : 'script')
        const p = props(a)
        const key = name + desc(a) + p.join()
        if (!seen.has(key)) seen.set(key, { name, target: desc(a), props: p, transition: 'transitionProperty' in a })
      }
      times.push({ t, running: running.length > 0 })
      if (t - t0 < ms) requestAnimationFrame(tick)
      else {
        const all = times.slice(1).map((x, i) => x.t - times[i].t)
        const idle = [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] || 16.7
        const deltas = times.slice(1).flatMap((x, i) => (x.running && times[i].running ? [x.t - times[i].t] : []))
        resolve({ deltas, idle, anims: [...seen.values()] })
      }
    }
    requestAnimationFrame(tick)
  })
}
const COMPOSITE = /^(opacity|transform|translate|scale|rotate)$/
const LAYOUT = /^(width|height|min-|max-|top|left|right|bottom|inset|margin|padding|gap|row-gap|column-gap|grid|flex|font-size|line-height|letter-spacing|border(-top|-left|-right|-bottom)?-width|all)/
function judge(r) {
  const out = []
  for (const a of r.anims)
    for (const raw of a.props)
      for (const p of raw.split(/,\s*/)) {
        const prop = p.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
        if (COMPOSITE.test(prop)) continue
        if (LAYOUT.test(prop)) out.push(`layout-anim: ${prop} on ${a.target} (${a.name})`)
        else if (!a.transition) out.push(`paint-anim: ${prop} on ${a.target} (${a.name})`)
      }
  const interval = Math.min(r.idle, 16.7)
  const dropped = r.deltas.reduce((n, d) => n + Math.max(0, Math.round(d / interval) - 1), 0)
  const worst = Math.max(0, ...r.deltas)
  if (r.deltas.length >= 4 && (dropped / (dropped + r.deltas.length) > 0.05 || worst > interval * 3))
    out.push(`jank: ${dropped} dropped of ${dropped + r.deltas.length} frames, worst ${Math.round(worst)}ms`)
  return out
}

const app = await electron.launch({
  args: [join(app$, build, 'main/index.js')],
  env: { ...process.env, SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'servehub-proto-')), NODE_ENV: 'production' }
})
const page = await app.firstWindow()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.setViewportSize({ width: 1440, height: 900 })
await page.evaluate(() => window.api.call('setup.example'))
await page.reload()
await page.getByRole('heading', { name: 'Sign in' }).waitFor()

const settle = () =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 5000 }).catch(() => {})
const axe = async () => {
  await page.evaluate(AXE)
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })
    return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.help} @ ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
  })
}
const overflow = () =>
  page.evaluate(() => {
    const m = document.querySelector('[data-app-frame] main')
    const d = document.documentElement.scrollWidth - innerWidth
    const s = m ? m.scrollWidth - m.clientWidth : 0
    return d > 0 || s > 1 ? `document +${d}px, main +${s}px` : null
  })
const signIn = async () => {
  await page.evaluate((x) => { sessionStorage.setItem('proto-variant', x); location.hash = '/login' }, X)
  await page.getByLabel('Email').fill('maria@servehub.test')
  await page.getByLabel('Password').fill('Volunteer2026')
}
const signOut = async () => {
  await page.getByRole('button', { name: /^Account menu for/ }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await page.getByRole('heading', { name: 'Sign in' }).waitFor()
}
const opener = () => page.getByRole('button', { name: /, shift details$/ }).first()

const report = {}
for (const theme of ['light', 'dark'])
  for (const [w, h] of [[1440, 900], [960, 640]]) {
    const tag = `${X}-${theme}-${w}`
    const r = (report[tag] = { motion: [], axe: [], overflow: [], errors: [] })
    const before = errors.length
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate((t) => localStorage.setItem('servehub-theme-v3', t), theme)
    await page.reload()
    await signIn()
    let rec = page.evaluate(record, 1600)
    await page.getByRole('button', { name: 'Sign in' }).click()
    r.motion.push(...judge(await rec).map((f) => `entrance ${f}`))
    await settle()
    await page.screenshot({ path: join(SHOTS, `${tag}-home.png`) })
    r.axe.push(...(await axe()).map((f) => `home ${f}`))
    const o1 = await overflow()
    if (o1) r.overflow.push(`home ${o1}`)
    if (await opener().count()) {
      rec = page.evaluate(record, 1200)
      await opener().click()
      r.motion.push(...judge(await rec).map((f) => `sheet-open ${f}`))
      await settle()
      await page.screenshot({ path: join(SHOTS, `${tag}-sheet.png`) })
      r.axe.push(...(await axe()).map((f) => `sheet ${f}`))
      rec = page.evaluate(record, 900)
      await page.keyboard.press('Escape')
      r.motion.push(...judge(await rec).map((f) => `sheet-close ${f}`))
      await settle()
    } else r.motion.push('no shift-sheet opener found')
    // Below the fold at the minimum size: the agenda scrolled to its end.
    if (w === 960) {
      await page.evaluate(() => document.querySelector('[data-app-frame] main')?.scrollTo(0, 99999))
      await page.waitForTimeout(300)
      await page.screenshot({ path: join(SHOTS, `${tag}-home-end.png`) })
    }
    r.errors.push(...errors.slice(before))
    await signOut()
  }

// Slowed strips at 1440 light.
await page.setViewportSize({ width: 1440, height: 900 })
await page.evaluate(() => localStorage.setItem('servehub-theme-v3', 'light'))
await page.reload()
const cdp = await page.context().newCDPSession(page)
await cdp.send('Animation.enable')
const SLOW = 10
const strips = {}
const strip = async (name, act, n = 10, every = 350) => {
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
  const frames = []
  const t0 = Date.now()
  await act()
  for (let i = 0; i < n; i++) {
    const wait = t0 + i * every - Date.now()
    if (wait > 0) await page.waitForTimeout(wait)
    frames.push({ ms: Math.round((Date.now() - t0) / SLOW), png: await page.screenshot() })
  }
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
  await settle()
  strips[name] = frames
}
await signIn()
await strip('entrance', () => page.getByRole('button', { name: 'Sign in' }).click(), 12, 500)
if (await opener().count()) {
  await strip('sheet-open', () => opener().click())
  await strip('sheet-close', () => page.keyboard.press('Escape'), 6)
}
await app.close()

const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage({ viewport: { width: 1600, height: 600 } })
for (const [name, frames] of Object.entries(strips)) {
  const cells = frames.map((f) => `<figure><img src="data:image/png;base64,${f.png.toString('base64')}"><figcaption>${f.ms} ms</figcaption></figure>`).join('')
  await p.setContent(`<style>body{margin:0;background:#888;display:grid;grid-template-columns:repeat(4,400px);gap:2px;font:12px sans-serif}figure{margin:0;position:relative}img{width:400px;display:block}figcaption{position:absolute;left:4px;top:4px;background:#000c;color:#fff;padding:1px 5px;border-radius:3px}</style>${cells}`)
  await p.screenshot({ path: join(FRAMES, `${name}.png`), fullPage: true })
}
await b.close()
writeFileSync(join(here, `results-${X}.json`), JSON.stringify(report, null, 2))
const bad = Object.values(report).reduce((n, r) => n + r.axe.length + r.overflow.length + r.errors.length + r.motion.filter((m) => !m.includes('paint-anim')).length, 0)
console.log(`${X}: ${bad} hard findings; see results-${X}.json, shots/${X}-*, frames/${X}/`)
