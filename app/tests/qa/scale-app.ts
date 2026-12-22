/**
 * Launches the production build on a throwaway, production-scale database (see seed-scale.mjs).
 * The folder lives in the OS temp dir and is named servehub-qa-*, so a real install is never touched.
 */
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// The stress build has its own folder, so it can't be left behind and mistaken for the real app.
const MAIN = join(
  __dirname,
  '../..',
  process.env.npm_lifecycle_event === 'test:breaks' ? 'out-stress' : 'out',
  'main/index.js'
)

/** `ONLY=approvals npm run test:breaks` (or test:gate) measures just the states whose name matches. */
export const wanted = (state: string): boolean =>
  !process.env.ONLY || new RegExp(process.env.ONLY, 'i').test(state)

type Api = {
  api: {
    call: (n: string, i?: unknown) => Promise<{ ok: boolean; data?: unknown; error?: unknown }>
  }
}

export interface Session {
  app: ElectronApplication
  page: Page
  /** console errors and uncaught page errors seen since launch */
  errors: string[]
}

export async function start(dataDir: string): Promise<Session> {
  const app = await electron.launch({
    // Linux CI containers have no GPU; without this flag Chromium logs GPU start-up errors that the error check counts.
    args: [MAIN, ...(process.platform === 'linux' ? ['--disable-gpu'] : [])],
    env: { ...process.env, SERVEHUB_DATA_DIR: dataDir, NODE_ENV: 'production' }
  })
  const page = await app.firstWindow()
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  app.process().stderr?.on('data', (d: Buffer) => {
    for (const line of String(d).split('\n')) {
      if (!/error/i.test(line)) continue
      // Chromium's own log line, seen twice (2026-12-21) in full sweeps while Help was loading, and never in 9 runs of
      // Help alone. The page was right both times and no app code is involved, so it's printed but doesn't fail the run.
      if (line.includes('rejected by interface blink.mojom.WidgetHost'))
        console.log('Chromium, not counted:', line)
      else errors.push(`main: ${line.trim()}`)
    }
  })
  await page.setViewportSize({ width: 1280, height: 800 })
  return { app, page, errors }
}

/** A fresh throwaway folder holding the example organization grown to production scale. */
export async function seededDir(): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'servehub-qa-'))
  const { app, page } = await start(dir)
  await page.evaluate(() => (window as unknown as Api).api.call('setup.example'))
  await app.close()
  execFileSync(process.execPath, [join(__dirname, 'seed-scale.mjs'), join(dir, 'servehub.db')], {
    stdio: 'inherit'
  })
  return dir
}

export const call = (
  page: Page,
  name: string,
  input?: unknown
): Promise<{ ok: boolean; data?: unknown; error?: unknown }> =>
  page.evaluate(([n, i]) => (window as unknown as Api).api.call(n as string, i), [
    name,
    input
  ] as const)

/** Waits until the screen has its data: no loading skeleton left, and nothing in the DOM changed for 150 ms. */
export const settled = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((done, fail) => {
        const start = performance.now()
        let last = start
        const obs = new MutationObserver(() => (last = performance.now()))
        obs.observe(document, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true
        })
        const check = (): void => {
          const now = performance.now()
          const loading =
            !document.querySelector('main') || document.querySelector('[data-slot="skeleton"]')
          if (!loading && now - last >= 150) done()
          else if (now - start > 10_000) fail(new Error(`${location.hash} never settled`))
          else return void setTimeout(check, 25)
          obs.disconnect()
        }
        check()
      })
  )

/** Logs out the way a person does: account menu, Log out. */
export async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Account menu for/ }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await page.getByRole('heading', { name: 'Sign in' }).waitFor()
}

export async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.evaluate(() => (location.hash = '#/login'))
  await page
    .getByLabel('Email')
    .fill(email, { timeout: 10_000 })
    .catch(async (e) => {
      await page.screenshot({ path: join(__dirname, 'out', 'signin-failure.png') })
      throw new Error(
        `sign-in form missing at ${page.url()}: ${(await page.locator('body').innerText()).slice(0, 300)}\n${e}`
      )
    })
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForFunction(() => !location.hash.includes('login'))
}
