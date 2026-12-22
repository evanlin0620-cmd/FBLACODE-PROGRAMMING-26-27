/**
 * Keyframe strips for the motion rubric. Slows the document timeline 10x over CDP, triggers each state
 * transition in the built app, screenshots at even steps, and lays the frames out left to right, top to bottom.
 * JS-timed parts (count-ups, staggers scheduled with setTimeout) are NOT slowed, so they land early in a strip.
 *   cd app && npx electron-vite build && node ../prototypes/motion-polish/frames.mjs [tag]
 * Writes prototypes/motion-polish/frames/<tag>/<transition>.png (tag defaults to "current").
 */
import { createRequire } from 'node:module'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const app$ = join(here, '../../app')
const req = createRequire(join(app$, 'package.json'))
const { _electron: electron, chromium } = req('@playwright/test')
const tag = process.argv[2] ?? 'current'
const OUT = join(here, 'frames', tag)
mkdirSync(OUT, { recursive: true })

const app = await electron.launch({
  args: [join(app$, 'out/main/index.js')],
  env: { ...process.env, SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'servehub-frames-')), NODE_ENV: 'production' }
})
const page = await app.firstWindow()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.setViewportSize({ width: 1440, height: 900 })
await page.evaluate(() => window.api.call('setup.example'))
await page.reload()
await page.getByRole('heading', { name: 'Sign in' }).waitFor()
const cdp = await page.context().newCDPSession(page)
await cdp.send('Animation.enable')

const SLOW = 10
const shots = {}
/** Runs `act`, then takes `n` screenshots `every` real ms apart (every/SLOW ms of animation time). */
async function strip(name, act, { n = 10, every = 350 } = {}) {
  await page.waitForTimeout(300)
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
  await page.waitForTimeout(400)
  shots[name] = frames
}
const go = (r) => page.evaluate((r) => (location.hash = r), r)
const signIn = async (email, pw) => {
  await go('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(pw)
}

await strip('01-login-errors', () => page.getByRole('button', { name: 'Sign in' }).click(), { n: 6 })
await strip('02-signup-open', () => go('/signup'), { n: 6 })
await strip('03-signup-pick', () => page.getByRole('button', { name: /^(Pick|Join waitlist for) .+ on / }).first().click())
await signIn('maria@servehub.test', 'Volunteer2026')
await strip('04-volunteer-home-entrance', () => page.getByRole('button', { name: 'Sign in' }).click(), { n: 12, every: 500 })
await strip('05-shift-sheet-open', () => page.getByRole('button', { name: /, shift details$/ }).first().click())
await strip('06-shift-sheet-close', () => page.keyboard.press('Escape'), { n: 6 })
await strip('07-page-change-browse', () => go('/activities'), { n: 8 })
await strip('08-account-menu-open', () => page.getByRole('button', { name: /^Account menu/ }).click(), { n: 6 })
await page.keyboard.press('Escape')
await strip('09-page-change-hours', () => go('/hours'), { n: 6 })
await strip('10-certificate', () => go('/certificate'), { n: 10, every: 450 })
await page.getByRole('button', { name: /^Account menu/ }).click()
await page.getByRole('menuitem', { name: 'Log out' }).click()
await signIn('admin@servehub.test', 'ServeHub2026')
await strip('11-admin-impact-entrance', () => page.getByRole('button', { name: 'Sign in' }).click(), { n: 12, every: 600 })
const approve = page.getByRole('button', { name: /^Approve/ }).first()
if (await approve.count()) await strip('12-impact-review-approve', () => approve.click(), { n: 10 })
await go('/admin/approvals')
await page.waitForTimeout(800)
await strip('13-send-back-dialog', () => page.getByRole('button', { name: /^Send back / }).first().click(), { n: 8 })
await page.keyboard.press('Escape')
await go('/admin/activities/new')
await page.waitForTimeout(800)
await strip('14-more-options-expand', () => page.getByRole('button', { name: /More options/ }).click(), { n: 8 })
await app.close()

// Lay each strip out: 4 frames a row, each labelled with its animation time.
const b = await chromium.launch({ channel: 'msedge' })
const p = await b.newPage({ viewport: { width: 1600, height: 600 } })
for (const [name, frames] of Object.entries(shots)) {
  const cells = frames
    .map((f) => `<figure><img src="data:image/png;base64,${f.png.toString('base64')}"><figcaption>${f.ms} ms</figcaption></figure>`)
    .join('')
  await p.setContent(
    `<style>body{margin:0;background:#888;display:grid;grid-template-columns:repeat(4,400px);gap:2px;font:12px sans-serif}figure{margin:0;position:relative}img{width:400px;display:block}figcaption{position:absolute;left:4px;top:4px;background:#000c;color:#fff;padding:1px 5px;border-radius:3px}</style>${cells}`
  )
  await p.screenshot({ path: join(OUT, `${name}.png`), fullPage: true })
}
await b.close()
writeFileSync(join(OUT, 'errors.json'), JSON.stringify(errors, null, 2))
console.log(Object.keys(shots).length, 'strips in', OUT, errors.length ? `ERRORS: ${errors.length}` : '')
