/**
 * Throwaway judge harness: launches the prototype build on a throwaway data folder, walks each onboarding variant
 * from first screen to done, screenshots every step at 1280x800 and 960x640, and counts the inputs it took to reach
 * a chosen shift. Build first (mode "prototype" turns the ?variant= switcher on):
 *   cd app && npx electron-vite build --mode prototype --outDir out-proto && node ../prototypes/onboarding/shoot.mjs [A|B|C]
 */
import { createRequire } from 'node:module'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const app$ = join(here, '../../app')
const { _electron: electron } = createRequire(join(app$, 'package.json'))('@playwright/test')
const OUT = join(here, 'shots')
mkdirSync(OUT, { recursive: true })
const only = process.argv[2]
const walks = (await import('./walks.mjs')).default

const app = await electron.launch({
  args: [join(app$, 'out-proto/main/index.js')],
  env: { ...process.env, SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'servehub-proto-')) }
})
const page = await app.firstWindow()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.evaluate(() => window.api.call('setup.example'))
await page.reload()
await page.getByRole('heading', { name: 'Sign in' }).waitFor()

const results = existsSync(join(here, 'results.json')) ? JSON.parse(readFileSync(join(here, 'results.json'), 'utf8')) : {}
for (const [key, walk] of Object.entries(walks)) {
  if (only && key !== only) continue
  for (const [w, h] of [[1280, 800], [960, 640]]) {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate((k) => (location.hash = `#/signup?variant=${k}&run=${Date.now()}`), key)
    await page.waitForTimeout(600)
    let inputs = 0, step = 0, toShift = null
    const t = {
      page,
      // Every click/keypress the person makes counts as one input.
      click: async (loc) => { await loc.click(); inputs++ },
      press: async (k) => { await page.keyboard.press(k); inputs++ },
      fill: async (loc, v) => { await loc.fill(v); inputs++ },
      shiftChosen: () => { toShift ??= inputs },
      shot: async (label) => {
        await page.waitForTimeout(450)
        await page.screenshot({ path: join(OUT, `${key}-${w}-${String(++step).padStart(2, '0')}-${label}.png`) })
      }
    }
    try {
      await walk(t)
      await page.getByText('Prototype: nothing was saved').waitFor({ timeout: 3000 })
      await t.shot('done')
      const state = await page.locator('pre').textContent()
      results[`${key}@${w}`] = { ok: true, inputsToShift: toShift, inputsToDone: inputs, steps: step, state: JSON.parse(state) }
    } catch (e) {
      await t.shot('FAILED')
      results[`${key}@${w}`] = { ok: false, error: String(e.message).split('\n')[0], inputs, steps: step }
    }
    console.log(key, w, JSON.stringify({ ...results[`${key}@${w}`], state: undefined }))
  }
}
if (errors.length) console.log('PAGE ERRORS', errors)
writeFileSync(join(here, 'results.json'), JSON.stringify(results, null, 1))
await app.close()
