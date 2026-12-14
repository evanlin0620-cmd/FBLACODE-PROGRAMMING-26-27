/**
 * Launches the production build on a throwaway, production-scale database (see seed-scale.mjs).
 * The folder lives in the OS temp dir and is named servehub-qa-*, so a real install is never touched.
 */
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MAIN = join(__dirname, '../../out/main/index.js')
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
  app
    .process()
    .stderr?.on(
      'data',
      (d: Buffer) => /error/i.test(String(d)) && errors.push(`main: ${String(d).trim()}`)
    )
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
