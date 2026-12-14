/**
 * Throwaway: launches the prototype build (app/out-proto, built with VITE_PROTOTYPE=1) like tests/e2e/app.ts does,
 * signs in as the example volunteer, and screenshots every pattern x palette (light), each palette dark on A, and 960x640.
 *   cd app && VITE_PROTOTYPE=1 npx electron-vite build --outDir out-proto && node ../prototypes/dashboard-palette/shoot.mjs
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

const app = await electron.launch({
  args: [join(app$, 'out-proto/main/index.js')],
  env: { ...process.env, SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'servehub-proto-')) }
})
const page = await app.firstWindow()
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
await page.setViewportSize({ width: 1280, height: 800 })
await page.evaluate(() => window.api.call('setup.example'))
await page.reload()
await page.getByRole('button', { name: /^Try as a volunteer/ }).click()
await page.getByRole('group', { name: 'Prototype switcher' }).waitFor()

const list = []
async function snap(name, label, { variant, palette, dark, size = [1280, 800], scroll = false }) {
  await page.setViewportSize({ width: size[0], height: size[1] })
  await page.evaluate((q) => (location.hash = `#/dashboard?${q}`), `variant=${variant}&palette=${palette}&dark=${dark ? 1 : 0}`)
  await page.waitForTimeout(1100) // stagger + count-ups settle
  if (scroll) { await page.evaluate(() => document.querySelector('#main')?.scrollTo(0, 1e5)); await page.waitForTimeout(300) }
  await page.screenshot({ path: join(OUT, `${name}.png`) })
  list.push({ file: `shots/${name}.png`, label, variant, palette, dark, size: size.join('x') })
  console.log(name)
}
for (const variant of ['A', 'B', 'C']) for (let p = 1; p <= 5; p++) await snap(`${variant}-p${p}-light`, `${variant} · P${p - 1} · light`, { variant, palette: p })
for (let p = 1; p <= 5; p++) await snap(`A-p${p}-dark`, `A · P${p - 1} · dark`, { variant: 'A', palette: p, dark: true })
for (const variant of ['B', 'C']) for (const p of [1, 3]) await snap(`${variant}-p${p}-dark`, `${variant} · P${p - 1} · dark`, { variant, palette: p, dark: true })
for (const variant of ['B', 'C']) for (const p of [1, 3]) await snap(`960-${variant}-p${p}-light`, `${variant} · P${p - 1} · light · 960x640`, { variant, palette: p, size: [960, 640] })
for (const variant of ['B', 'C']) await snap(`scrolled-${variant}-p1-light`, `${variant} · P0 · light · scrolled to the bottom`, { variant, palette: 1, scroll: true })
writeFileSync(join(here, 'shots.json'), JSON.stringify(list, null, 1))
await app.close()
