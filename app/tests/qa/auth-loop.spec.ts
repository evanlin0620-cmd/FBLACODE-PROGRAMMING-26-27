/**
 * The first-run, sign-in and sign-up flow, judged by fixed rules. Each config starts from nothing: a new
 * data folder and a new Electron profile, so there is no saved login, cookie or storage.
 * Writes tests/qa/out/auth/report.json and one screenshot per screen for the visual judge.
 * Run: npx electron-vite build && npx playwright test -c playwright.qa.config.ts auth-loop
 */
import { _electron as electron, expect, test, type Page } from '@playwright/test'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const OUT = join(__dirname, 'out', 'auth')
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const CONFIGS = [
  { name: '960-light', width: 960, height: 640, scheme: 'light' },
  { name: '960-dark', width: 960, height: 640, scheme: 'dark' },
  { name: '1440-light', width: 1440, height: 900, scheme: 'light' },
  { name: '1440-dark', width: 1440, height: 900, scheme: 'dark' }
] as const

interface Screen {
  config: string
  screen: string
  errors: string[]
  axe: { id: string; impact: string; help: string; targets: string[] }[]
  clipped: string[]
  overlaps: string[]
  offscreen: string[]
  tiny: string[]
  faintBorders: string[]
  noFocusRing: string[]
}

/** Rules that need the live DOM: clipped text, overlapping controls, content past the window, tiny text. */
async function domChecks(
  page: Page
): Promise<Pick<Screen, 'clipped' | 'overlaps' | 'offscreen' | 'tiny' | 'faintBorders'>> {
  return page.evaluate(() => {
    const label = (el: Element): string =>
      `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`
    const visible = (el: Element): boolean => {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      return (
        r.width > 1 &&
        r.height > 1 && // 1px boxes are screen-reader-only text
        s.visibility !== 'hidden' &&
        s.opacity !== '0'
      )
    }
    // Pictures (role=img) and aria-hidden visuals with a screen-reader copy are judged as images, not text.
    const all = [...document.querySelectorAll('body *')].filter(
      (el) => visible(el) && !el.closest('[role=img], [aria-hidden=true]')
    )
    const ownText = (el: Element): boolean =>
      [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim())
    const clipped = all
      .filter((el) => {
        const s = getComputedStyle(el)
        const hides = /hidden|clip/.test(s.overflowX) || /hidden|clip/.test(s.overflowY)
        return (
          hides &&
          ownText(el) &&
          (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        )
      })
      .map(label)
    const controls = all.filter((el) =>
      el.matches('a[href], button, input, select, textarea, [role=button]')
    )
    const overlaps: string[] = []
    for (let i = 0; i < controls.length; i++)
      for (let j = i + 1; j < controls.length; j++) {
        const [a, b] = [controls[i]!, controls[j]!]
        if (a.contains(b) || b.contains(a)) continue
        // A button placed inside a field on purpose (show password) shares the field's wrapper.
        if (
          a.parentElement === b.parentElement &&
          [a, b].some((e) => e.matches('input')) &&
          [a, b].some((e) => getComputedStyle(e).position === 'absolute')
        )
          continue
        const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()]
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left)
        const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top)
        if (w > 2 && h > 2)
          overlaps.push(
            `${label(a)} [${Math.round(p.left)},${Math.round(p.top)} ${Math.round(p.width)}x${Math.round(p.height)}] x ${label(b)} [${Math.round(q.left)},${Math.round(q.top)} ${Math.round(q.width)}x${Math.round(q.height)}] ${b.getAttribute('aria-label') ?? ''}`
          )
      }
    // A toast covering a control hides it from the person using the form.
    for (const t of document.querySelectorAll('[data-sonner-toast]'))
      for (const el of controls) {
        if (t.contains(el)) continue
        const [p, q] = [t.getBoundingClientRect(), el.getBoundingClientRect()]
        if (
          Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 &&
          Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2
        )
          overlaps.push(`toast "${(t.textContent ?? '').trim().slice(0, 30)}" covers ${label(el)}`)
      }
    const offscreen = [
      ...(document.documentElement.scrollWidth > innerWidth
        ? [`page is ${document.documentElement.scrollWidth}px wide`]
        : []),
      ...all
        .filter((el) => ownText(el) && el.getBoundingClientRect().right > innerWidth + 1)
        .map(label)
    ]
    const tiny = all
      .filter((el) => ownText(el) && parseFloat(getComputedStyle(el).fontSize) < 12)
      .map((el) => `${label(el)} ${getComputedStyle(el).fontSize}`)
    // WCAG 1.4.11: a field's edge needs 3:1 against what is behind it (axe doesn't check non-text contrast).
    // The canvas turns any CSS color (oklch included) into sRGB.
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const rgb = (c: string): number[] => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = c
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data]
    }
    const lum = ([r, g, b]: number[]): number =>
      [r!, g!, b!]
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
    const behind = (el: Element): string => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const bg = getComputedStyle(p).backgroundColor
        if (rgb(bg)[3]! > 250) return bg
      }
      return 'white'
    }
    const faintBorders = all
      .filter((el) => el.matches('input:not([type=checkbox]):not([type=radio]), textarea, select'))
      .flatMap((el) => {
        // Translucent borders are blended over what is behind them, as the eye sees them.
        const [line, back] = [rgb(getComputedStyle(el).borderTopColor), rgb(behind(el))]
        const k = line[3]! / 255
        const seen = [0, 1, 2].map((i) => line[i]! * k + back[i]! * (1 - k))
        const [a, b] = [lum(seen), lum(back)]
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        return ratio < 3 ? [`${label(el)} border ${ratio.toFixed(2)}:1`] : []
      })
    return { clipped, overlaps, offscreen, tiny, faintBorders }
  })
}

/** Tabs through the page and lists focused controls that show no visible focus indicator. */
async function focusChecks(page: Page): Promise<string[]> {
  const missing: string[] = []
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const s = getComputedStyle(el)
      const ring =
        (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'
      return {
        ring,
        label: `${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}"`
      }
    })
    if (r && !r.ring) missing.push(r.label)
  }
  return [...new Set(missing)]
}

test('auth flow passes the exit checklist at every size and mode, from a fresh install', async () => {
  test.setTimeout(600_000)
  mkdirSync(OUT, { recursive: true })
  const screens: Screen[] = []
  const flow: string[] = []

  for (const c of CONFIGS) {
    const dir = mkdtempSync(join(tmpdir(), 'servehub-qa-auth-'))
    const app = await electron.launch({
      args: [join(__dirname, '../../out/main/index.js')],
      env: { ...process.env, NODE_ENV: 'production', SERVEHUB_DATA_DIR: dir }
    })
    const errors: string[] = []
    const page = await app.firstWindow()
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`))
    await page.setViewportSize({ width: c.width, height: c.height })
    await page.emulateMedia({ colorScheme: c.scheme, reducedMotion: 'reduce' })
    // A new install is light on purpose (first run is always light); dark is a choice made in the account menu,
    // so the dark configs pick it there after setup, the way a person would, and the screens after that are dark.
    const isDark = (): Promise<boolean> =>
      page.evaluate(() => document.documentElement.classList.contains('dark'))
    flow.push(
      ...((await page.evaluate(() => document.visibilityState)) === 'visible'
        ? []
        : [`${c.name}: window reports hidden (toast timers pause)`])
    )

    const capture = async (screen: string, focus = false): Promise<void> => {
      // Let entrance motion finish (endless ones, like a spinner, never do) before the picture.
      await page.waitForFunction(() =>
        document
          .getAnimations()
          .every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity)
      )
      await page.screenshot({ path: join(OUT, `${c.name}-${screen}.png`) })
      const broken = await page.evaluate(() =>
        [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => `broken image ${i.src}`)
      )
      await page.evaluate(AXE)
      const axe = await page.evaluate(async () => {
        const r = await (
          window as unknown as {
            axe: {
              run: (
                c: Document,
                o: object
              ) => Promise<{
                violations: {
                  id: string
                  impact: string
                  help: string
                  nodes: { target: string[] }[]
                }[]
              }>
            }
          }
        ).axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
          }
        })
        return r.violations
          .filter((v) => v.impact === 'critical' || v.impact === 'serious')
          .map((v) => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            targets: v.nodes.map((n) => n.target.join(' ')).slice(0, 4)
          }))
      })
      screens.push({
        config: c.name,
        screen,
        errors: [...errors.splice(0), ...broken],
        axe,
        ...(await domChecks(page)),
        noFocusRing: focus ? await focusChecks(page) : []
      })
    }
    const step = async (name: string, fn: () => Promise<void>): Promise<void> => {
      try {
        await fn()
      } catch (e) {
        flow.push(`${c.name}: ${name} FAILED: ${(e as Error).message.split('\n')[0]}`)
        throw e
      }
    }

    // 1. First run: set up the organization.
    await step('welcome loads', () =>
      expect(page.getByRole('heading', { name: 'Set up your organization' })).toBeVisible()
    )
    await capture('1-welcome', true)
    await step('welcome validates', async () => {
      await page.getByRole('button', { name: 'Create organization' }).click()
      await expect(page.getByText(/required|enter/i).first()).toBeVisible()
    })
    await capture('2-welcome-errors')
    await step('welcome creates the org', async () => {
      await page.getByLabel('Organization name').fill('Eastside Food Shelf')
      await page.getByLabel('Your name').fill('Sam Rivera')
      await page.getByLabel('Email').fill('sam@eastside.test')
      await page.getByLabel('Password', { exact: true }).fill('Password1')
      await page.getByLabel('Confirm password').fill('Password1')
      await page.getByRole('button', { name: 'Create organization' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Nothing planned yet' })).toBeVisible()
    })
    const logOut = async (): Promise<void> => {
      await page
        .getByRole('button', { name: /account|Sam Rivera|SR/i })
        .first()
        .click()
      await page.getByRole('menuitem', { name: 'Log out' }).click()
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
    }
    if (c.scheme === 'dark')
      await step('choose the dark theme', async () => {
        await page.getByRole('button', { name: /^Account menu/ }).click()
        // A click on a submenu trigger can race its hover-open; ArrowRight opens it every time.
        await page.getByRole('menuitem', { name: 'Theme' }).focus()
        await page.keyboard.press('ArrowRight')
        await page.getByRole('menuitemradio', { name: 'Dark' }).click()
        await page.keyboard.press('Escape')
        await expect.poll(isDark).toBe(true)
      })
    await step('log out', logOut)
    await step('theme holds after sign-out', async () =>
      expect.poll(isDark).toBe(c.scheme === 'dark')
    )

    // 2. Sign in: wrong password, then right.
    await capture('3-login', true)
    await step('login rejects a wrong password', async () => {
      await page.getByLabel('Email').fill('sam@eastside.test')
      await page.getByLabel('Password', { exact: true }).fill('wrong-password')
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page.getByText(/match an account/).first()).toBeVisible()
    })
    await capture('4-login-error')
    await step('login succeeds', async () => {
      await page.getByLabel('Password', { exact: true }).fill('Password1')
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page.getByRole('heading', { level: 1, name: 'Nothing planned yet' })).toBeVisible()
    })
    await step('log out again', logOut)

    // 3. Sign up as a volunteer.
    await step('open sign-up', async () => {
      await page.getByRole('link', { name: 'Create an account' }).click()
      // Sign-up opens on the shift list; the account-only path skips the shift and keeps the default goal.
      await page.getByRole('button', { name: 'Create an account without a shift' }).click()
      await page.getByRole('button', { name: 'Set my goal' }).click()
      await expect(page.getByLabel('Full name')).toBeVisible()
      // Regression: the sign-in error toast used to follow people here and cover the Password field at 960.
      await expect(page.getByText('match an account')).toHaveCount(0)
    })
    await capture('5-signup', true)
    await step('sign-up validates', async () => {
      await page.getByRole('button', { name: /^Create account/ }).click()
      await expect(page.getByText(/required|enter/i).first()).toBeVisible()
    })
    await capture('6-signup-errors')
    await step('sign-up creates the account', async () => {
      await page.getByLabel('Full name').fill('Test Person')
      await page.getByLabel('Email').fill('test.person@example.com')
      await page.getByLabel('Password', { exact: true }).fill('abcdefg1')
      await page.getByRole('button', { name: /^Create account/ }).click()
      await expect(page).toHaveURL(/#\/dashboard/)
    })
    await capture('7-landed')
    await app.close()
  }

  const failing = screens.filter(
    (s) =>
      s.errors.length +
        s.axe.length +
        s.clipped.length +
        s.overlaps.length +
        s.offscreen.length +
        s.tiny.length +
        s.faintBorders.length +
        s.noFocusRing.length >
      0
  )
  writeFileSync(
    join(OUT, 'report.json'),
    JSON.stringify({ flow, failing, screens: screens.length }, null, 2)
  )
  expect(flow, 'every flow step works').toEqual([])
  expect(failing, 'every screen passes the checklist').toEqual([])
})
