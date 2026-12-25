/**
 * UI exit gate: hard checks every screen and opened state must pass, at the 960x640 minimum and 1440x900,
 * light and dark, with motion ON (the opposite of the break sweep). Per state:
 * - errors: console errors and uncaught page errors
 * - overflow: the document or the app's main scroller wider than the window
 * - axe: WCAG 2.2 AA + best-practice violations of impact critical or serious
 * - focus: a keyboard-focused control that looks no different from unfocused (first 16 tab stops per route)
 * - layout-anim / paint-anim: an animation that moves a layout property (any animation), or a paint property
 *   (keyframe animations only; colour transitions on hover and focus are feedback, not movement)
 * - jank: Chrome's own frame reporter (the DevTools Frames track, read over CDP tracing): of the frames produced while
 *   something animates, more than 10% dropped. A main-thread render no longer counts once the motion is on the compositor.
 * Navigation is in-app (hash change), so page transitions run the way a person sees them.
 * Writes tests/qa/out/gate.json. `npm run test:gate`.
 */
import { test, expect, type CDPSession, type Page } from '@playwright/test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { call, settled, signIn, signOut, start, wanted } from './scale-app'

const OUT = join(__dirname, 'out')
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const CONFIGS = [
  { name: '960-light', width: 960, height: 640, dark: false },
  { name: '960-dark', width: 960, height: 640, dark: true },
  { name: '1440-light', width: 1440, height: 900, dark: false },
  { name: '1440-dark', width: 1440, height: 900, dark: true }
] as const

const VOLUNTEER = ['/dashboard', '/activities', '/activities/:a', '/shifts', '/hours', '/certificate', '/profile', '/notifications', '/help', '/account']
const ADMIN = ['/admin', '/admin/activities', '/admin/activities/new', '/admin/activities/:a', '/admin/approvals', '/admin/volunteers', '/admin/volunteers/:v', '/admin/reports', '/admin/certificates/:c', '/admin/outbox', '/admin/audit', '/admin/settings', '/notifications', '/account']

interface Finding {
  kind: string
  detail: string
}
interface AnimSeen {
  name: string
  target: string
  props: string[]
  transition: boolean
}

/** Runs in the page: records every running animation and the frame times until `ms` passes. */
function record(ms: number): Promise<{ deltas: number[]; idle: number; anims: AnimSeen[] }> {
  const desc = (a: Animation): string => {
    const t = (a.effect as KeyframeEffect | null)?.target as Element | null
    const pseudo = (a.effect as KeyframeEffect | null)?.pseudoElement ?? ''
    if (!t) return '?'
    const cls = typeof t.className === 'string' ? t.className.split(/\s+/).slice(0, 3).join('.') : ''
    return `${t.tagName.toLowerCase()}${cls ? '.' + cls : ''}${pseudo}`
  }
  const props = (a: Animation): string[] => {
    if ('transitionProperty' in a) return [(a as CSSTransition).transitionProperty]
    const frames = (a.effect as KeyframeEffect | null)?.getKeyframes() ?? []
    const skip = new Set(['offset', 'computedOffset', 'easing', 'composite'])
    const keys = new Set(frames.flatMap((f) => Object.keys(f)).filter((k) => !skip.has(k)))
    // A property that holds one value in every keyframe isn't moving (view-transition groups of the same size).
    return [...keys].filter((k) => frames.length < 2 || new Set(frames.map((f) => String(f[k]))).size > 1)
  }
  return new Promise((resolve) => {
    const seen = new Map<string, AnimSeen>()
    const times: { t: number; running: boolean }[] = []
    const t0 = performance.now()
    const tick = (t: number): void => {
      const running = document
        .getAnimations()
        .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
      for (const a of running) {
        const name = 'animationName' in a ? (a as CSSAnimation).animationName : 'transitionProperty' in a ? 'transition' : 'script'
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

function judgeMotion(r: { deltas: number[]; idle: number; anims: AnimSeen[] }): Finding[] {
  const out: Finding[] = []
  for (const a of r.anims)
    for (const raw of a.props)
      for (const p of raw.split(/,\s*/)) {
        const prop = p.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
        if (COMPOSITE.test(prop)) continue
        if (LAYOUT.test(prop)) out.push({ kind: 'layout-anim', detail: `${prop} on ${a.target} (${a.name})` })
        else if (!a.transition) out.push({ kind: 'paint-anim', detail: `${prop} on ${a.target} (${a.name})` })
      }
  return out
}

interface FrameReport {
  state: string
  affects_smoothness?: boolean
  has_compositor_animation?: boolean
  has_main_animation?: boolean
}
/** States where Chrome reported enough animated frames to judge. Without them the jank check passes having seen nothing. */
let framesJudged = 0

/** Chrome's per-frame verdicts (PipelineReporter) while `act` runs and for `ms` after: dropped frames among animated ones. */
async function frames(cdp: CDPSession, act: () => Promise<unknown>, ms: number): Promise<Finding[]> {
  const events: { name: string; ph: string; args?: { frame_reporter?: FrameReport } }[] = []
  const onData = (e: { value: typeof events }): void => void events.push(...e.value)
  // Playwright's CDPSession types only list its own events; tracing events arrive all the same.
  const ev = cdp as unknown as { on: (e: string, f: (x: never) => void) => void; off: (e: string, f: (x: never) => void) => void; once: (e: string, f: () => void) => void }
  ev.on('Tracing.dataCollected', onData)
  const done = new Promise<void>((r) => ev.once('Tracing.tracingComplete', r))
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-devtools.timeline.frame', 'cc'] } })
  await act()
  await new Promise((r) => setTimeout(r, ms))
  await cdp.send('Tracing.end')
  await done
  ev.off('Tracing.dataCollected', onData)
  const animated = events
    .filter((e) => e.name === 'PipelineReporter' && e.ph === 'b' && e.args?.frame_reporter)
    .map((e) => e.args!.frame_reporter!)
    .filter((f) => f.has_compositor_animation || f.has_main_animation)
  const dropped = animated.filter((f) => f.state === 'STATE_DROPPED' && f.affects_smoothness).length
  if (animated.length >= 6) framesJudged++
  return animated.length >= 6 && dropped / animated.length > 0.1
    ? [{ kind: 'jank', detail: `${dropped} of ${animated.length} animated frames dropped` }]
    : []
}

async function axe(page: Page): Promise<Finding[]> {
  await page.evaluate(AXE)
  const v = await page.evaluate(async () => {
    type Axe = { run: (c: Document, o: object) => Promise<{ violations: { id: string; impact: string; help: string; nodes: { target: string[] }[] }[] }> }
    const r = await (window as unknown as { axe: Axe }).axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }
    })
    return r.violations
      .filter((x) => x.impact === 'critical' || x.impact === 'serious')
      .map((x) => `${x.id} (${x.impact}): ${x.help} @ ${x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
  })
  return v.map((detail) => ({ kind: 'axe', detail }))
}

async function overflow(page: Page): Promise<Finding[]> {
  const r = await page.evaluate(() => {
    const doc = document.documentElement.scrollWidth - innerWidth
    const main = document.querySelector('[data-app-frame] main')
    const failed = document.body.innerText.includes('load this page.')
    return { doc, main: main ? main.scrollWidth - main.clientWidth : 0, failed }
  })
  return [
    ...(r.failed ? [{ kind: 'load-failed', detail: 'the error panel is showing' }] : []),
    ...(r.doc > 0 ? [{ kind: 'overflow', detail: `document ${r.doc}px wider than the window` }] : []),
    ...(r.main > 1 ? [{ kind: 'overflow', detail: `main scroller ${r.main}px wider` }] : [])
  ]
}

/** Tabs through the first stops and compares each control focused against the same control blurred. */
async function focus(page: Page): Promise<Finding[]> {
  const out: Finding[] = []
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  const seen = new Set<string>()
  for (let i = 0; i < 16; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(async () => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      // Painted, and any focus transition on the control or its wrapper finished.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const running = [el, el.parentElement].flatMap((e) => e?.getAnimations() ?? []).filter((a) => a.effect?.getTiming().iterations !== Infinity)
      await Promise.all(running.map((a) => a.finished.catch(() => {})))
      const look = (): string => {
        const pick = (e: Element): string => {
          const s = getComputedStyle(e)
          return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine, s.color].join('|')
        }
        // Rings drawn on a wrapper (a field group, a label around a checkbox) count too.
        return pick(el) + pick(el.parentElement ?? el)
      }
      const on = look()
      el.blur()
      const off = look()
      el.focus()
      return { same: on === off, label: `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"` }
    })
    if (!r || seen.has(r.label)) continue
    seen.add(r.label)
    if (r.same) out.push({ kind: 'focus', detail: `no visible focus on ${r.label}` })
  }
  await page.keyboard.press('Escape')
  return out
}

test('UI exit gate: errors, overflow, axe, focus, motion @gate', async () => {
  test.setTimeout(30 * 60_000)
  mkdirSync(OUT, { recursive: true })
  const rows: { config: string; state: string; findings: Finding[] }[] = []

  for (const c of CONFIGS) {
    const s = await start(mkdtempSync(join(tmpdir(), 'servehub-qa-gate-')))
    const { page } = s
    const cdp = await page.context().newCDPSession(page)
    await page.setViewportSize({ width: c.width, height: c.height })
    await call(page, 'setup.example')
    await page.evaluate((d) => localStorage.setItem('servehub-theme-v3', d ? 'dark' : 'light'), c.dark)
    // Twice: each run starts on an empty profile, and the first paint fills Chromium's shader cache (a ~40 ms stall at
    // 1440 that happens once per install, not per launch). The second load is what a returning volunteer sees.
    for (let i = 0; i < 2; i++) {
      await page.reload()
      await page.getByRole('heading', { name: 'Sign in' }).waitFor()
    }

    let errorsSeen = 0 // errors between two checks count toward the next one, so none goes unreported
    let certificate = ''
    let skipped: string | null = null
    /** Measures one state. `open` brings up what the route alone doesn't show: a dialog, sheet, menu or errors. */
    const check = async (state: string, route: string | null, open?: (p: Page) => Promise<unknown>, tabs = false): Promise<void> => {
      if (!wanted(`${c.name} ${state}`)) {
        skipped = route ?? skipped
        return
      }
      if (!route && skipped) {
        // This state opens on a route that ONLY left out.
        await page.evaluate((r) => (location.hash = r), skipped)
        await settled(page)
      }
      skipped = null
      const rec = page.evaluate(record, 1400)
      await page.waitForTimeout(30)
      const findings: Finding[] = []
      findings.push(
        ...(await frames(cdp, async () => {
          if (route) await page.evaluate((r) => (location.hash = r), route)
          if (open) await open(page).catch((e) => findings.push({ kind: 'state', detail: `could not open: ${String(e).slice(0, 140)}` }))
        }, 1400))
      )
      findings.push(...judgeMotion(await rec))
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 5000 }).catch(() => findings.push({ kind: 'state', detail: 'animations still running after 5 s' }))
      findings.push(...(await overflow(page)), ...(await axe(page)))
      if (tabs) findings.push(...(await focus(page)))
      if (open) await page.keyboard.press('Escape')
      findings.push(...s.errors.slice(errorsSeen).map((detail) => ({ kind: 'error', detail })))
      errorsSeen = s.errors.length
      rows.push({ config: c.name, state, findings })
    }

    await check('/login', null, undefined, true)
    await check('/login errors', null, (p) => p.getByRole('button', { name: 'Sign in' }).click())
    await check('/signup', '/signup', undefined, true)
    await check('/signup pick', null, (p) => p.getByRole('button', { name: /^(Pick|Join waitlist for) .+ on / }).first().click({ timeout: 3000 }))
    for (const [role, email, password, routes] of [
      ['volunteer', 'maria@servehub.test', 'Volunteer2026', VOLUNTEER],
      ['admin', 'admin@servehub.test', 'ServeHub2026', ADMIN]
    ] as const) {
      await page.evaluate(() => (location.hash = '/login'))
      await signIn(page, email, password)
      const acts = (await call(page, 'activities.list', role === 'admin' ? { includePast: true } : {})).data as { id: number }[]
      const vols = role === 'admin' ? ((await call(page, 'volunteers.search', { q: 'maria' })).data as { userId: number }[]) : []
      if (role === 'volunteer') certificate = ((await call(page, 'certificates.issue')).data as { code: string }).code
      for (const r of routes) {
        const route = r.replace(':a', String(acts[0].id)).replace(':v', String(vols[0]?.userId)).replace(':c', certificate)
        await check(`${role} ${r}`, route, undefined, true)
      }
      const menu = (p: Page): Promise<unknown> => p.getByRole('button', { name: /^Account menu/ }).click()
      if (role === 'volunteer') {
        await check('volunteer /dashboard', '/dashboard')
        await check('volunteer shift sheet', null, (p) => p.getByRole('button', { name: /, shift details$/ }).first().click({ timeout: 3000 }))
        await check('volunteer /hours', '/hours')
        await check('volunteer hours errors', null, async (p) => {
          await p.getByRole('combobox', { name: 'Shift' }).click({ timeout: 3000 })
          await p.getByRole('option').first().click()
          await p.getByLabel('Hours worked').fill('9')
          await p.getByRole('button', { name: 'Send for approval' }).click()
        })
        await check('volunteer account menu', null, menu)
        // Card to page: the type band flies into the activity page (a shared-element view transition).
        await check('volunteer /activities', '/activities')
        await check('volunteer card to page', null, (p) => p.locator('main a[href*="/activities/"]').first().click({ timeout: 3000 }))
        await check('volunteer /activities', '/activities')
        await check('volunteer sign-up toast', null, (p) => p.getByRole('button', { name: /^(Sign up|Join waitlist) for / }).first().click({ timeout: 3000 }))
      } else {
        await check('admin /admin/approvals', '/admin/approvals')
        await check('admin send-back dialog', null, async (p) => {
          await p.getByRole('button', { name: /^Send back / }).first().click({ timeout: 3000 })
          await p.getByRole('dialog').getByRole('button', { name: 'Send back' }).click()
        })
        await check('admin /admin/activities/new', '/admin/activities/new')
        await check('admin new activity errors', null, (p) => p.getByRole('button', { name: 'Create activity' }).click())
        await check('admin account menu', null, menu)
        await check('admin more options', null, (p) => p.getByRole('button', { name: /More options/ }).click({ timeout: 3000 }))
        await check('admin /admin', '/admin')
        await check('admin review approve', null, (p) => p.getByRole('button', { name: /^Approve/ }).first().click({ timeout: 3000 }))
      }
      await page.evaluate((r) => (location.hash = r), role === 'admin' ? '/admin' : '/dashboard')
      await signOut(page)
    }
    if (s.errors.length > errorsSeen) rows.push({ config: c.name, state: 'signing out', findings: s.errors.slice(errorsSeen).map((detail) => ({ kind: 'error', detail })) })
    await s.app.close()
  }

  writeFileSync(join(OUT, 'gate.json'), JSON.stringify(rows.filter((r) => r.findings.length), null, 2))
  const by: Record<string, number> = {}
  for (const r of rows) for (const f of r.findings) by[f.kind] = (by[f.kind] ?? 0) + 1
  console.log('gate findings by kind:', JSON.stringify(by), 'states:', rows.length, 'with frames judged:', framesJudged)
  expect(rows.length, 'states measured (does ONLY match any?)').toBeGreaterThan(0)
  // A partial run can open the same route twice in a row, which moves nothing.
  if (!process.env.ONLY) expect(framesJudged, 'states with enough animated frames to judge jank (normally all)').toBeGreaterThan(rows.length / 2)
  // Paint-only keyframes are reported for the motion review but don't fail the gate on their own.
  const hard = rows.reduce((n, r) => n + r.findings.filter((f) => f.kind !== 'paint-anim').length, 0)
  expect(hard, 'gate findings (see tests/qa/out/gate.json)').toBe(0)
})
