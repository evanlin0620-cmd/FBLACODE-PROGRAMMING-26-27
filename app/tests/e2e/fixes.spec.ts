import { expect, test, type Page } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { launch } from './app'

async function signIn(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Try as a volunteer/ }).click()
  await expect(page.getByRole('region', { name: 'Your agenda' })).toBeVisible()
}

test('saved certificate has white page margins', async () => {
  const { app, page } = await launch()
  try {
    const path = test.info().outputPath('certificate.pdf')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
    }, path)
    await signIn(page)
    await page.getByRole('link', { name: 'My hours' }).click()
    await page.getByRole('link', { name: 'Get my certificate' }).click()
    await page.getByRole('button', { name: 'Create certificate' }).click()
    await page.getByRole('button', { name: 'Save as PDF' }).click()
    await expect.poll(() => existsSync(path)).toBe(true)
    const pdf = readFileSync(path, 'latin1')
    // Chromium omits a white sheet, so the first fill is either the paper or the inset document.
    const id = pdf.match(/\/Contents (\d+) 0 R/)![1]
    const stream = pdf.split('\n' + id + ' 0 obj')[1].split('stream\n')[1]
    const content = inflateSync(Buffer.from(stream, 'latin1')).toString('latin1')
    const firstFill = content.match(/([\d.]+ [\d.]+ [\d.]+) rg\n\/G\d+ gs\n0 0 [\d.]+ [\d.]+ re\nf/)
    expect(firstFill?.[1]).toBe('1 1 1')
  } finally {
    await app.close()
  }
})

const shift = 'Thanksgiving Meal Prep'
const confirmed = (page: Page) =>
  page.getByRole('region', { name: 'Your agenda' }).getByRole('button', { name: `${shift}, shift details` })

async function cancelShift(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await signIn(page)
  await expect(confirmed(page)).toBeVisible()
  await page.getByRole('link', { name: 'My shifts', exact: true }).click()
  await page.getByRole('button', { name: `Cancel sign-up for ${shift}` }).click()
  await expect(page.getByRole('button', { name: `Undo: keep ${shift}` })).toBeVisible()
}

test('logging out during Undo saves the cancellation', async () => {
  const { app, page } = await launch()
  try {
    await cancelShift(page)
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await signIn(page)
    await expect(confirmed(page)).toHaveCount(0)
  } finally {
    await app.close()
  }
})

test('a cancellation that fails while logging out is not lost silently', async () => {
  const { app, page } = await launch()
  try {
    await cancelShift(page)
    // The shift starts before the cancel is sent, so the backend refuses it.
    await app.evaluate(() => {
      const now = Date.now
      Date.now = () => now() + 60 * 86_400_000
      const Real = Date
      globalThis.Date = class extends Real {
        constructor(...args: []) {
          if (args.length) super(...args)
          else super(Real.now())
        }
      } as DateConstructor
    })
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await expect(page.getByText('Could not log out. Try again.')).toBeVisible()
    // The menu is still open.
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  } finally {
    await app.close()
  }
})

test('Dashboard updates when a cancellation finishes after navigation', async () => {
  const { app, page } = await launch()
  try {
    await cancelShift(page)
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page.getByRole('region', { name: 'Your agenda' })).toBeVisible()
    await expect(confirmed(page)).toHaveCount(0, { timeout: 8000 })
  } finally {
    await app.close()
  }
})

test('Ctrl with + and - changes the text size, and 0 resets it', async () => {
  const { app } = await launch()
  try {
    const press = (keyCode: string): Promise<number> =>
      app.evaluate(async ({ BrowserWindow }, key) => {
        const { webContents } = BrowserWindow.getAllWindows()[0]
        webContents.sendInputEvent({ type: 'keyDown', keyCode: key, modifiers: ['control'] })
        await new Promise((done) => setTimeout(done, 100))
        return webContents.getZoomFactor()
      }, keyCode)
    expect(await press('=')).toBeGreaterThan(1)
    for (let i = 0; i < 12; i++) await press('=')
    expect(await press('=')).toBeCloseTo(1.44, 2)
    expect(await press('-')).toBeLessThan(1.4)
    expect(await press('0')).toBe(1)
    expect(await press('-')).toBeLessThan(1)
  } finally {
    await app.close()
  }
})

test('opening Turnout twice keeps to one window', async () => {
  const { app } = await launch()
  try {
    const [exe, dataDir] = await app.evaluate(({ app }) => [process.execPath, app.getPath('userData')])
    const second = spawn(exe, [join(__dirname, '../../out/main/index.js')], {
      env: { ...process.env, SERVEHUB_DATA_DIR: dataDir }
    })
    let ended = false
    second.on('exit', () => (ended = true))
    await expect.poll(() => ended, { timeout: 10_000 }).toBe(true)
    expect(app.windows()).toHaveLength(1)
  } finally {
    await app.close()
  }
})
