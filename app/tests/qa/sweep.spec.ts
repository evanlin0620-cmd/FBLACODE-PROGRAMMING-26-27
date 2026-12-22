/**
 * Route sweep at production scale: every route, as each role, at 1280x800 and the 960x640 minimum.
 * Records per route: load time, console/page errors, horizontal overflow, and a screenshot (tests/qa/out/).
 * Also times every read API call. Writes tests/qa/out/sweep.json; asserts nothing fails the inventory budgets.
 */
import { test, expect, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { call, seededDir, signIn, signOut, start } from './scale-app'

const OUT = join(__dirname, 'out')
const BUDGET_MS = { api: 400, route: 1000 } // Doherty threshold for answers; a route may also animate in
const BUDGET_NODES = 6000 // a screen's DOM; past this, typing and scrolling start to lag

const VOLUNTEER = [
  '/dashboard',
  '/activities',
  '/activities/:future',
  '/activities/:past',
  '/shifts',
  '/hours',
  '/certificate',
  '/profile',
  '/notifications',
  '/help'
]
const ADMIN = [
  '/admin',
  '/admin/activities',
  '/admin/activities/new',
  '/admin/activities/:busy',
  '/admin/approvals',
  '/admin/volunteers',
  '/admin/volunteers/:maria',
  '/admin/reports',
  '/admin/certificates/:code',
  '/admin/outbox',
  '/admin/audit',
  '/admin/settings',
  '/notifications',
  '/help'
]

interface Row {
  role: string
  route: string
  size: string
  ms: number
  nodes: number
  errors: string[]
  overflow: number
  empty: boolean
}

/** Navigates and returns ms until the page stops changing (last DOM mutation before 500 ms of quiet). */
async function visit(page: Page, route: string): Promise<number> {
  return page.evaluate(
    (route) =>
      new Promise<number>((done) => {
        const t0 = performance.now()
        let last = t0
        let quiet: ReturnType<typeof setTimeout>
        const arm = (): void => {
          clearTimeout(quiet)
          quiet = setTimeout(() => {
            obs.disconnect()
            done(Math.round(last - t0))
          }, 500)
        }
        const obs = new MutationObserver(() => {
          last = performance.now()
          arm()
        })
        obs.observe(document.body, { subtree: true, childList: true, characterData: true })
        arm()
        location.hash = '#' + route
      }),
    route
  )
}

test('production-scale sweep', async () => {
  mkdirSync(OUT, { recursive: true })
  const dir = await seededDir()
  const s = await start(dir)
  const { page } = s
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('heading', { name: 'Sign in' }).waitFor()
  const rows: Row[] = []
  const api: Record<string, number> = {}
  let code = ''

  const time = async (name: string, input?: unknown): Promise<unknown> => {
    // Timed inside the window: what a screen waits for, not Playwright copying the result back to the test.
    const r = await page.evaluate(
      async ([n, i]) => {
        const t = performance.now()
        const out = await (
          window as unknown as {
            api: {
              call: (
                n: string,
                i?: unknown
              ) => Promise<{ ok: boolean; data?: unknown; error?: unknown }>
            }
          }
        ).api.call(n as string, i)
        return { ...out, ms: performance.now() - t }
      },
      [name, input] as const
    )
    api[name + (input === undefined ? '' : ' ' + JSON.stringify(input))] = Math.round(r.ms)
    expect(r.ok, `${name} failed: ${JSON.stringify(r.error)}`).toBe(true)
    return r.data
  }

  for (const [role, email, password, routes] of [
    ['volunteer', 'maria@servehub.test', 'Volunteer2026', VOLUNTEER],
    ['admin', 'admin@servehub.test', 'ServeHub2026', ADMIN]
  ] as const) {
    await signIn(page, email, password)
    const ids: Record<string, string> = {}
    if (role === 'volunteer') {
      for (const n of [
        'dashboard.volunteer',
        'signups.mine',
        'hours.mine',
        'hours.loggable',
        'profile.get',
        'notifications.mine',
        'skills.list'
      ])
        await time(n)
      const list = (await time('activities.list', {})) as { id: number; endAt: string }[]
      await time('activities.list', { q: 'creek' })
      const now = new Date().toISOString().slice(0, 16)
      ids[':future'] = String(list.find((a) => a.endAt > now)?.id)
      await time('activities.get', Number(ids[':future']))
      // signups.mine lists upcoming shifts only; an hour entry always belongs to a finished one.
      const logged = (await call(page, 'hours.mine')).data as { activityId: number }[]
      ids[':past'] = String(logged[0].activityId)
      code = ((await time('certificates.issue')) as { code: string }).code
    } else {
      for (const n of [
        'dashboard.impact',
        'volunteers.search',
        'audit.list',
        'notifications.outbox'
      ])
        await time(
          n,
          n === 'volunteers.search' ? {} : n === 'notifications.outbox' ? '' : undefined
        )
      await time('hours.forReview', 'pending')
      await time('hours.forReview', 'approved')
      await time('hours.forReview', 'rejected')
      await time('volunteers.search', { q: 'zh' })
      await time('reports.hours', {})
      const acts = (await time('activities.list', { includePast: true })) as {
        id: number
        confirmed?: number
      }[]
      const busy = acts[0]
      ids[':busy'] = String(busy.id)
      await time('activities.roster', busy.id)
      await time('volunteers.suggest', busy.id)
      const vols = (await call(page, 'volunteers.search', { q: 'maria' })).data as {
        userId: number
      }[]
      ids[':maria'] = String(vols[0].userId)
      ids[':code'] = code
      await time('certificates.verify', code)
      await time('volunteers.get', vols[0].userId)
    }

    for (const [w, h] of [
      [1280, 800],
      [960, 640]
    ] as const) {
      await page.setViewportSize({ width: w, height: h })
      for (const r of routes) {
        const route = r.replace(/:\w+/, (m) => ids[m])
        const before = s.errors.length
        const ms = await visit(page, route)
        const overflow = await page.evaluate(() => {
          const el = document.querySelector('[data-app-frame] main') ?? document.scrollingElement!
          return Math.max(
            0,
            el.scrollWidth - el.clientWidth,
            document.scrollingElement!.scrollWidth - innerWidth
          )
        })
        const empty = await page.evaluate(() => {
          const text = document.querySelector('main')?.innerText.trim() ?? ''
          return text.length < 20 || text.includes('load this page.') // blank, or the error panel
        })
        const nodes = await page.evaluate(() => document.querySelectorAll('main *').length)
        const name = `${role}${r.replace(/[/:]/g, '_')}-${w}`
        await page.screenshot({ path: join(OUT, `${name}.png`) })
        rows.push({
          role,
          route: r,
          size: `${w}x${h}`,
          ms,
          nodes,
          errors: s.errors.slice(before),
          overflow,
          empty
        })
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 })
    await signOut(page)
  }

  writeFileSync(join(OUT, 'sweep.json'), JSON.stringify({ dir, api, rows }, null, 2))
  await s.app.close()
  const bad = rows.filter(
    (r) =>
      r.ms > BUDGET_MS.route ||
      r.nodes > BUDGET_NODES ||
      r.errors.length ||
      r.overflow > 0 ||
      r.empty
  )
  const slow = Object.entries(api).filter(([, ms]) => ms > BUDGET_MS.api)
  expect.soft(slow, 'API calls over the 400 ms budget').toEqual([])
  expect(bad, 'routes failing the sweep').toEqual([])
})
