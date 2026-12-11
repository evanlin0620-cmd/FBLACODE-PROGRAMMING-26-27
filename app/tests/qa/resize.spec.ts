/**
 * Resizes the real window (not Playwright's emulated viewport) while the app is open, and checks every
 * screen reflows to the new size: the layout fills the window, nothing runs past it, nothing is clipped.
 * Also checks the window comes back at the size the person left it.
 */
import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page
} from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MAIN = join(__dirname, '../../out/main/index.js')
// The minimum, a small laptop, common desktops, a wide monitor, and an odd in-between size.
const SIZES = [
  [960, 640],
  [1366, 700],
  [1280, 800],
  [1920, 1040],
  [2560, 1380],
  [1111, 777]
] as const
const ROUTES = {
  volunteer: [
    '/dashboard',
    '/activities',
    '/shifts',
    '/hours',
    '/certificate',
    '/profile',
    '/notifications',
    '/help'
  ],
  admin: [
    '/admin',
    '/admin/activities',
    '/admin/approvals',
    '/admin/volunteers',
    '/admin/reports',
    '/admin/outbox',
    '/admin/audit',
    '/admin/settings'
  ]
}

const launch = (dir: string): Promise<ElectronApplication> =>
  electron.launch({
    args: [MAIN],
    env: { ...process.env, NODE_ENV: 'production', SERVEHUB_DATA_DIR: dir }
  })

/** Sets the window's content area (what the page gets) the way dragging its edge would. */
const resize = (app: ElectronApplication, w: number, h: number): Promise<void> =>
  app.evaluate(
    ({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]!.setContentSize(w!, h!),
    [w, h]
  )

/** Waits for the page to finish loading and lay out: no loading skeleton, then two painted frames. */
async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() => !document.querySelector('[role="status"][aria-label="Loading"]'))
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  )
}

/** Resizes, then waits until the page reports the new size and has laid out at it. */
async function resizeAndSettle(
  app: ElectronApplication,
  page: Page,
  w: number,
  h: number
): Promise<void> {
  await resize(app, w, h)
  await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [w, h], {
    timeout: 5000
  })
  await settle(page)
}

/** What doesn't fit the window right now. */
function problems(page: Page, w: number, h: number): Promise<string[]> {
  return page.evaluate(
    ([w, h]) => {
      const out: string[] = []
      if (innerWidth !== w || innerHeight !== h)
        out.push(`page is ${innerWidth}x${innerHeight}, window ${w}x${h}`)
      const doc = document.documentElement
      if (doc.scrollWidth > innerWidth)
        out.push(`page scrolls sideways (${doc.scrollWidth}px wide)`)
      const frame = document.querySelector('[data-app-frame]')?.getBoundingClientRect()
      if (
        frame &&
        (Math.abs(frame.width - innerWidth) > 1 || Math.abs(frame.height - innerHeight) > 1)
      )
        out.push(`app frame is ${Math.round(frame.width)}x${Math.round(frame.height)}`)
      const main = document.querySelector('main')?.getBoundingClientRect()
      if (main && Math.abs(main.right - innerWidth) > 1)
        out.push(`main ends at ${Math.round(main.right)}px`)
      for (const el of document.querySelectorAll('main *')) {
        const r = el.getBoundingClientRect()
        if (
          r.width < 2 ||
          el.closest(
            '[aria-hidden=true], [role=img], [data-slot=table-container], .overflow-x-auto'
          )
        )
          continue
        const text = [...el.childNodes].some(
          (n) => n.nodeType === 3 && (n.textContent ?? '').trim()
        )
        if (text && r.right > innerWidth + 1)
          out.push(`"${(el.textContent ?? '').trim().slice(0, 30)}" runs past the right edge`)
      }
      return out
    },
    [w, h]
  )
}

test('every screen reflows when the window is resized', async () => {
  test.setTimeout(300_000)
  const app = await launch(mkdtempSync(join(tmpdir(), 'servehub-qa-resize-')))
  const page = await app.firstWindow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() =>
    (window as unknown as { api: { call: (n: string) => Promise<unknown> } }).api.call(
      'setup.example'
    )
  )
  await page.reload()
  const found: string[] = []
  for (const [role, email, password] of [
    ['volunteer', 'maria@servehub.test', 'Volunteer2026'],
    ['admin', 'admin@servehub.test', 'ServeHub2026']
  ] as const) {
    await page.evaluate(() => void (location.hash = '#/login'))
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.waitForURL(role === 'admin' ? /#\/admin$/ : /#\/dashboard$/)
    for (const route of ROUTES[role]) {
      await page.evaluate((r) => void (location.hash = '#' + r), route)
      await settle(page)
      // Live: resize while the screen is open, as a person dragging the edge does.
      for (const [w, h] of SIZES) {
        await resizeAndSettle(app, page, w, h)
        for (const p of await problems(page, w, h)) found.push(`${route} at ${w}x${h}: ${p}`)
      }
    }
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
  }
  // The sign-in screen too.
  for (const [w, h] of SIZES) {
    await resizeAndSettle(app, page, w, h)
    for (const p of await problems(page, w, h)) found.push(`/login at ${w}x${h}: ${p}`)
  }
  // The minimum size holds: the window can't be dragged smaller than the layout supports.
  await resize(app, 600, 400)
  const min = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!.getContentSize()
  )
  if (min[0]! < 960 || min[1]! < 640)
    found.push(`window shrank to ${min.join('x')}, under the 960x640 minimum`)
  await app.close()
  expect(found).toEqual([])
})

test('the window reopens at the size and place the person left it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'servehub-qa-resize-'))
  let app = await launch(dir)
  await app.firstWindow()
  const first = await app.evaluate(({ BrowserWindow, screen }) => {
    const win = BrowserWindow.getAllWindows()[0]!
    return { bounds: win.getBounds(), area: screen.getDisplayMatching(win.getBounds()).workArea }
  })
  // A first launch fits the screen it opens on.
  expect(first.bounds.width).toBeLessThanOrEqual(first.area.width)
  expect(first.bounds.height).toBeLessThanOrEqual(first.area.height)

  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!.setBounds({ x: 40, y: 30, width: 1111, height: 700 })
  )
  await app.close()
  app = await launch(dir)
  await app.firstWindow()
  expect(
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.getBounds())
  ).toEqual({ x: 40, y: 30, width: 1111, height: 700 })

  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.maximize())
  await app.close()
  app = await launch(dir)
  await app.firstWindow()
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isMaximized())
    )
    .toBe(true)
  await app.close()
})
