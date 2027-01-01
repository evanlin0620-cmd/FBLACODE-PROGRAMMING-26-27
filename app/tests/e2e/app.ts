/**
 * Launches the built app with its own throwaway data folder, so tests never touch a real database.
 * A fresh install opens on first-run setup; most tests start from the example organization instead.
 */
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function launch({ example = true } = {}): Promise<{ app: ElectronApplication; page: Page }> {
  const dataDir = mkdtempSync(join(tmpdir(), 'servehub-e2e-'))
  const app = await electron.launch({
    args: [join(__dirname, '../../out/main/index.js')],
    executablePath: process.env.TURNOUT_APP, // a packaged app to test instead of out/
    env: { ...process.env, SERVEHUB_DATA_DIR: dataDir }
  })
  const page = await app.firstWindow()
  await page.setViewportSize({ width: 1280, height: 800 })
  if (example) {
    const loaded = await page.evaluate(() => (window as unknown as { api: { call: (n: string) => Promise<unknown> } }).api.call('setup.example'))
    await page.reload()
    // A fresh install moves to setup by itself; if it got there before the reload, the reload stays there.
    await page.evaluate(() => void (window.location.hash = '#/login'))
    await page.getByRole('heading', { name: 'Sign in' }).waitFor({ timeout: 15_000 }).catch(async (e: Error) => {
      const shown = await page.evaluate(() => `${document.visibilityState}, ${document.readyState}: ${document.body.innerText}`)
      throw new Error(`${e.message}\nExample: ${JSON.stringify(loaded)}. At ${page.url()}, ${shown}`)
    })
  }
  return { app, page }
}

export async function shot(page: Page, name: string): Promise<Buffer> {
  // Let entrances settle first, or the picture catches panels mid-fade. Endless animations (spinners) are skipped.
  await page
    .waitForFunction(
      () =>
        document
          .getAnimations()
          .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
      undefined,
      { timeout: 3000 }
    )
    .catch(() => {})
  return page.screenshot({ path: join(__dirname, 'screenshots', `${name}.png`) })
}
