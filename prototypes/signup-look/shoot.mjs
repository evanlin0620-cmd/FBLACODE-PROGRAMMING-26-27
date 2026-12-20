/**
 * PROTOTYPE judge harness, throwaway. Walks each sign-up-look variant from its first screen to done on a throwaway data
 * folder, screenshotting every stage at 1280x800 and 960x640 in light and dark. A variant marks its primary action at
 * each stage with `data-proto-next`; fields labelled Full name / Email / Password are filled before clicking it.
 * Also records page errors, horizontal overflow, and whether the primary action is on screen without scrolling.
 *   cd app && npx electron-vite build --mode prototype --outDir out-proto-a && node ../prototypes/signup-look/shoot.mjs A out-proto-a
 */
import { createRequire } from 'node:module'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const app$ = join(here, '../../app')
const { _electron: electron } = createRequire(join(app$, 'package.json'))('@playwright/test')
const OUT = join(here, 'shots')
mkdirSync(OUT, { recursive: true })
const only = process.argv[2]
const build = process.argv[3] ?? 'out-proto'

const app = await electron.launch({
  args: [join(app$, build, 'main/index.js')],
  env: { ...process.env, SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'servehub-proto-')) }
})
const page = await app.firstWindow()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.evaluate(() => window.api.call('setup.example'))
await page.reload()
await page.getByRole('heading', { name: 'Sign in' }).waitFor()

const report = {}
for (const key of ['A', 'B', 'C']) {
  if (only && key !== only) continue
  for (const theme of ['light', 'dark']) {
    for (const [w, h] of [[1280, 800], [960, 640]]) {
      const tag = `${key}-${theme}-${w}`
      const r = (report[tag] = { stages: 0, foldMisses: [], overflow: false, done: false })
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate((k) => (location.hash = `#/signup?variant=${k}&run=${Date.now()}`), key)
      await page.evaluate((d) => document.documentElement.classList.toggle('dark', d), theme === 'dark')
      await page.waitForTimeout(700)
      for (let stage = 1; stage <= 8; stage++) {
        if (await page.getByText('Prototype: nothing was saved').isVisible()) { r.done = true; break }
        const next = page.locator('[data-proto-next]:visible').first()
        if (!(await next.count())) break
        for (const [label, value] of [['Full name', 'Test Person'], ['Email', 'test.person@example.com'], ['Password', 'Volunteer2026']]) {
          const f = page.getByLabel(label, { exact: true })
          if ((await f.count()) && (await f.first().isVisible())) await f.first().fill(value)
        }
        // A stage whose primary action waits on answers (the plan): answer travel and company first.
        if (await next.isDisabled()) {
          for (const label of ['Bus', 'A friend']) {
            const opt = page.getByRole('button', { name: label, exact: true }).or(page.getByRole('radio', { name: label, exact: true }))
            if (await opt.first().isVisible().catch(() => false)) await opt.first().click()
          }
        }
        await page.screenshot({ path: join(OUT, `${tag}-${stage}.png`) })
        const box = await next.boundingBox()
        if (!box || box.y + box.height > h) r.foldMisses.push(stage)
        r.overflow ||= await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
        r.stages = stage
        await next.click()
        await page.waitForTimeout(900)
      }
      r.done ||= await page.getByText('Prototype: nothing was saved').isVisible()
    }
  }
}
report.errors = errors
writeFileSync(join(here, `results${only ? '-' + only : ''}.json`), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
await app.close()
