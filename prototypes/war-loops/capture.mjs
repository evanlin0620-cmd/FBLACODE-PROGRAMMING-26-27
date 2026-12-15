// Captures the source: Turnout's sign-in screen in the real app (Electron's Chromium), at three sizes.
// Writes source/<size>.png (settled), source/<size>-t<ms>.png (motion frames) and spec.json.
// Run from anywhere: node prototypes/war-loops/capture.mjs   (needs a built app: cd app && npx electron-vite build)
import { createRequire } from 'node:module'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SIZES, FRAMES, SLOW, describePage } from './shared.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '../../app')
const { _electron: electron } = createRequire(join(APP, 'package.json'))('@playwright/test')

const app = await electron.launch({
  args: [join(APP, 'out/main/index.js')],
  env: { ...process.env, NODE_ENV: 'production', SERVEHUB_DATA_DIR: mkdtempSync(join(tmpdir(), 'warloops-')) }
})
const page = await app.firstWindow()
await page.evaluate(() => window.api.call('setup.example'))
// Below the app's 960x640 minimum too, to record how the screen behaves on tablet and phone widths.
await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setMinimumSize(320, 480))
const cdp = await page.context().newCDPSession(page)

const spec = { source: 'Turnout sign-in screen (#/login), example organization', engine: 'Electron ' + (await app.evaluate(() => process.versions.chrome)), sizes: {} }
for (const [name, [w, h]] of Object.entries(SIZES)) {
  await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0].setContentSize(w, h), [w, h])
  await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [w, h])
  // Motion: replay the entrance slowed down, so each frame lands near its moment.
  await cdp.send('Animation.enable')
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW })
  await page.evaluate(() => { location.hash = '#/login'; location.reload() })
  await page.waitForSelector('h1, h2')
  const t0 = Date.now()
  const animations = new Map()
  for (const t of FRAMES) {
    const wait = t * SLOW - (Date.now() - t0)
    if (wait > 0) await page.waitForTimeout(wait)
    await page.screenshot({ path: join(HERE, 'source', `${name}-t${t}.png`) })
    for (const a of await page.evaluate(() => window.__anims ? window.__anims() : [])) animations.set(a.key, a)
    const found = await page.evaluate(() =>
      document.getAnimations().map((a) => {
        const el = a.effect?.target
        const t = a.effect?.getTiming()
        const label = el ? el.tagName.toLowerCase() + (el.textContent?.trim().slice(0, 30) ? ` "${el.textContent.trim().slice(0, 30)}"` : '') + ` .${String(el.className?.baseVal ?? el.className).split(' ').filter((c) => c.startsWith('animate-')).join('.')}` : '?'
        return { key: (a.animationName ?? a.transitionProperty) + '|' + label, name: a.animationName ?? 'transition:' + a.transitionProperty, target: label, duration: t?.duration, delay: t?.delay, easing: t?.easing, iterations: t?.iterations, fill: t?.fill }
      })
    )
    for (const a of found) if (!animations.has(a.key)) animations.set(a.key, a)
  }
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: join(HERE, 'source', `${name}.png`) })
  spec.sizes[name] = { width: w, height: h, animations: [...animations.values()].map(({ key, ...a }) => a), ...(await describePage(page)) }
}
writeFileSync(join(HERE, 'spec.json'), JSON.stringify(spec, null, 1))
await app.close()
console.log('captured', Object.keys(spec.sizes).join(', '))
