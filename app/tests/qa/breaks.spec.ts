/**
 * Break-UI sweep: every route in the Worst case, Empty and Demo data modes (src/renderer/src/dev/worst-case.ts),
 * at 1280x800 and the 960x640 minimum, measured in the DOM rather than judged by eye:
 * text spilling out of its box, content past the window, squished fixed-size boxes, truncation with no way to
 * read the full value, raw NaN/undefined, wrong plurals, console errors. Writes tests/qa/out/breaks.json and
 * a screenshot per state. Run it with `npm run test:breaks`, which makes the stress build it needs.
 */
import { test, expect, type Page } from '@playwright/test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { call, settled, signIn, signOut, start, wanted } from './scale-app'

const OUT = join(__dirname, 'out', 'breaks')
// MODES=people,one and SIZES=640x400,853x533 (1280x800 at 200% and 150% zoom) try the rest; the plain command runs these.
const MODES = process.env.MODES?.split(',') ?? ['worst', 'empty', 'demo']
const SIZES = (process.env.SIZES ?? '960x640,1280x800').split(',').map((s) => s.split('x').map(Number) as [number, number])

const VOLUNTEER = ['/dashboard', '/activities', '/activities/:a', '/shifts', '/hours', '/certificate', '/profile', '/notifications', '/help', '/account']
const ADMIN = ['/admin', '/admin/activities', '/admin/activities/new', '/admin/activities/:a', '/admin/activities/:u', '/admin/approvals', '/admin/volunteers', '/admin/volunteers/:v', '/admin/reports', '/admin/certificates/:c', '/admin/outbox', '/admin/audit', '/admin/settings', '/notifications', '/account']

interface Finding {
  kind: string
  where: string
  text: string
}

/** Runs in the page: every measurable break on the current screen. */
function probe(): Finding[] {
  const out: Finding[] = []
  const desc = (el: Element): string => {
    const cls = typeof el.className === 'string' ? el.className.split(/\s+/).slice(0, 4).join('.') : ''
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}`
  }
  const txt = (el: Element): string => (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 70)
  const visible = (el: Element): boolean => {
    if (!el.checkVisibility()) return false // inside a closed <details>: it has a box, but nothing is drawn
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return false
    const s = getComputedStyle(el)
    return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0
  }
  const root = document.querySelector('[role="dialog"],[role="alertdialog"]') ?? document.querySelector('main') ?? document.body
  const all = [...root.querySelectorAll('*')].filter(visible)
  /** The nearest ancestor that clips or scrolls; content past it is cut or scrollable, not spilled. */
  const clipper = (el: Element): Element | null => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') return p
    }
    return null
  }
  for (const el of all) {
    const s = getComputedStyle(el)
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())
    const r = el.getBoundingClientRect()
    // 1. Text wider than its own box with nothing clipping it: it paints over its neighbours.
    if (hasText && s.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && s.display !== 'inline')
      out.push({ kind: 'text-spills-box', where: desc(el), text: txt(el) })
    // 2. Past the window's right edge (not inside a horizontal scroller).
    if (r.right > innerWidth + 1 && r.width < innerWidth * 2) {
      const c = clipper(el)
      const cs = c && getComputedStyle(c)
      if (!cs || (cs.overflowX !== 'auto' && cs.overflowX !== 'scroll' && c!.getBoundingClientRect().right > innerWidth))
        out.push({ kind: 'past-window', where: desc(el), text: txt(el) })
    }
    // 3. Cut off by an ancestor that hides overflow, with no ellipsis to say so.
    if (hasText && s.textOverflow !== 'ellipsis') {
      const c = clipper(el)
      if (c) {
        const cs = getComputedStyle(c)
        const cr = c.getBoundingClientRect()
        if (cs.overflowX === 'hidden' && cs.textOverflow !== 'ellipsis' && r.right > cr.right + 2 && r.left < cr.right && !el.closest('[aria-hidden="true"],.sr-only'))
          out.push({ kind: 'clipped-no-ellipsis', where: desc(el), text: txt(el) })
      }
    }
    // 4. Ellipsis with no title or label up the tree, and not a link or expander that leads to the full value.
    if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && !el.closest('[title],[aria-label],[aria-expanded],a[href]'))
      out.push({ kind: 'truncated-unreadable', where: desc(el), text: txt(el) })
    // 5. A fixed square (size-* but not size-full) squished by its flex parent.
    const cls = el.getAttribute('class') ?? ''
    if (/(^|\s)size-(?!full)/.test(cls) && Math.abs(r.width - r.height) > 1.5)
      out.push({ kind: 'squished', where: desc(el), text: `${Math.round(r.width)}x${Math.round(r.height)}` })
    // 8. A box that scrolls sideways: its columns or actions hide past the edge (a table, a chip row).
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1)
      out.push({ kind: 'scrolls-sideways', where: desc(el), text: `${el.scrollWidth - el.clientWidth}px: ${txt(el).slice(0, 50)}` })
    // 6. A control the person can't fully reach.
    if (el.matches('button,a,input,select,textarea,[role="button"]') && (r.right > innerWidth + 1 || r.left < -1))
      out.push({ kind: 'control-offscreen', where: desc(el), text: txt(el) || el.getAttribute('aria-label') || '' })
  }
  // 7. Two pieces of text painted on top of each other.
  const leaves = all.filter(
    (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && !el.closest('[aria-hidden="true"],[aria-label="Test data"]')
  )
  /** The part of an element actually on screen: its box cut by every ancestor that clips or scrolls. */
  const shown = (el: Element): DOMRect | null => {
    let r = el.getBoundingClientRect()
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const c = p.getBoundingClientRect()
      const l = Math.max(r.left, c.left), t = Math.max(r.top, c.top)
      const w = Math.min(r.right, c.right) - l, h = Math.min(r.bottom, c.bottom) - t
      if (w <= 1 || h <= 1) return null
      r = new DOMRect(l, t, w, h)
    }
    return r
  }
  // Sticky and fixed bars sit over scrolled content by design; screen-reader-only text is 1px and clipped.
  const layered = (el: Element): boolean => {
    for (let p: Element | null = el; p; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (s.position === 'sticky' || s.position === 'fixed' || s.clipPath !== 'none' || s.clip !== 'auto') return true
    }
    return false
  }
  const boxes = leaves
    .filter((el) => !layered(el) && el.getClientRects().length < 2) // a wrapped inline span's box spans both lines
    .map((el) => [el, shown(el)] as const)
    .filter((x): x is readonly [Element, DOMRect] => x[1] !== null)
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, ra] = boxes[i]
      const [b, rb] = boxes[j]
      if (a.contains(b) || b.contains(a)) continue
      const w = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left)
      const h = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top)
      if (w > 3 && h > 3) out.push({ kind: 'text-overlap', where: `${desc(a)} / ${desc(b)}`, text: `${txt(a).slice(0, 30)} / ${txt(b).slice(0, 30)}` })
    }
  const sc = document.querySelector('[data-app-frame] main') ?? document.scrollingElement!
  if (sc.scrollWidth > sc.clientWidth + 1)
    out.push({ kind: 'page-scrolls-sideways', where: desc(sc), text: `${sc.scrollWidth - sc.clientWidth}px` })
  const text = (root as HTMLElement).innerText
  // A tidy error panel would pass every other check here.
  if (text.includes('load this page.')) out.push({ kind: 'load-failed', where: 'page', text: 'the error panel is showing' })
  for (const m of text.matchAll(/\b(NaN|undefined|null|\[object Object\]|Invalid Date|Infinity)\b/g))
    out.push({ kind: 'raw-value', where: 'text', text: text.slice(Math.max(0, m.index! - 30), m.index! + 30) })
  for (const m of text.matchAll(/(?<![\d.,])1 (spots|hours|volunteers|members|shifts|people|entries|activities|approvals|days|weeks|notifications|names|skills|emails|messages|logs|sign-ups|signups|results|waitlisted|items|goals)\b/gi))
    out.push({ kind: 'plural', where: 'text', text: text.slice(Math.max(0, m.index! - 20), m.index! + 25) })
  for (const m of text.matchAll(/(?<![\d.,])0 (spot|hour|volunteer|shift|person|entry|activity|approval|day|notification|skill|result)\b(?!s)/gi))
    out.push({ kind: 'plural', where: 'text', text: text.slice(Math.max(0, m.index! - 20), m.index! + 25) })
  // Same element reported once per kind.
  const seen = new Set<string>()
  return out.filter((f) => {
    const k = f.kind + f.where + f.text
    return seen.has(k) ? false : (seen.add(k), true)
  })
}

async function go(page: Page, mode: string, route: string): Promise<void> {
  const u = new URL(page.url())
  if (mode === 'demo') u.searchParams.delete('data')
  else u.searchParams.set('data', mode)
  u.hash = '#' + route
  if (u.toString() === page.url()) await page.reload() // same URL: start the screen fresh
  else await page.goto(u.toString())
  await settled(page) // reduced motion is on; this is data arriving, not animation
}

test('break-ui sweep @breaks', async () => {
  test.setTimeout(15 * 60_000) // ~30 routes and states x 3 data modes x 2 sizes
  mkdirSync(OUT, { recursive: true })
  const dir = mkdtempSync(join(tmpdir(), 'servehub-qa-'))
  const s = await start(dir)
  const { page } = s
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await call(page, 'setup.example')
  await page.reload() // the app reads the setup state once, at start
  await page.getByRole('heading', { name: 'Sign in' }).waitFor()
  const rows: { state: string; findings: Finding[]; errors: string[] }[] = []
  await expect(page.getByRole('group', { name: 'Test data' }), 'the data toggle of a stress build').toBeVisible({ timeout: 10_000 })
  let certificate = ''
  let errorsSeen = 0 // errors between two states count toward the next one, so none goes unreported

  /**
   * `open` brings up a state a route alone doesn't show: a dialog, a sheet, validation errors.
   * One that needs a row to click can't exist in Empty, where the route's own sweep already covers the screen.
   */
  const sweep = async (label: string, route: string, open?: [string, (p: Page) => Promise<unknown>, 'needs-data'?]): Promise<void> => {
    for (const mode of MODES)
      for (const [w, h] of SIZES) {
        const state = `${label} ${route}${open ? ' ' + open[0] : ''} ${mode} ${w}`
        if (!wanted(state) || (mode === 'empty' && open?.[2])) continue
        await page.setViewportSize({ width: w, height: h })
        await go(page, mode, route)
        if (open) await open[1](page).catch((e) => s.errors.push(`could not open ${open[0]}: ${String(e).slice(0, 120)}`))
        if (open) await settled(page)
        const findings = await page.evaluate(probe)
        await page.screenshot({ path: join(OUT, `${label}${route.replace(/[/:]/g, '_')}${open ? '-' + open[0] : ''}-${mode}-${w}.png`) })
        if (open) await page.keyboard.press('Escape')
        rows.push({ state, findings, errors: s.errors.slice(errorsSeen) })
        errorsSeen = s.errors.length
      }
  }

  for (const route of ['/login', '/signup']) await sweep('public', route)
  await sweep('public', '/login', ['errors', (p) => p.getByRole('button', { name: 'Sign in' }).click()])
  await sweep('public', '/signup', ['pick', (p) => p.getByRole('button', { name: /^(Pick|Join waitlist for) .+ on / }).first().click({ timeout: 3000 }), 'needs-data'])
  for (const [role, email, password, routes] of [
    ['volunteer', 'maria@servehub.test', 'Volunteer2026', VOLUNTEER],
    ['admin', 'admin@servehub.test', 'ServeHub2026', ADMIN]
  ] as const) {
    await go(page, 'demo', '/login')
    await signIn(page, email, password)
    const acts = (await call(page, 'activities.list', role === 'admin' ? { includePast: true } : {})).data as { id: number; startAt: string }[]
    const upcoming = acts.find((a) => new Date(a.startAt).getTime() > Date.now()) // its page also lists suggested volunteers
    const vols = role === 'admin' ? ((await call(page, 'volunteers.search', { q: 'maria' })).data as { userId: number }[]) : []
    if (role === 'volunteer') certificate = ((await call(page, 'certificates.issue')).data as { code: string }).code
    for (const r of routes) await sweep(role, r.replace(':a', String(acts[0].id)).replace(':u', String(upcoming?.id)).replace(':v', String(vols[0]?.userId)).replace(':c', certificate))
    const menu: [string, (p: Page) => Promise<unknown>] = ['menu', (p) => p.getByRole('button', { name: /^Account menu/ }).click()]
    if (role === 'volunteer') {
      await sweep(role, '/dashboard', ['sheet', (p) => p.locator('main button[data-mini]').first().click({ timeout: 3000 }), 'needs-data'])
      await sweep(role, '/hours', ['errors', async (p) => {
        await p.getByRole('combobox', { name: 'Shift' }).click({ timeout: 3000 })
        await p.getByRole('option').first().click()
        await p.getByLabel('Hours worked').fill('9')
        await p.getByRole('button', { name: 'Send for approval' }).click()
      }, 'needs-data'])
      await sweep(role, '/profile', menu)
    } else {
      await sweep(role, '/admin/approvals', ['send-back', async (p) => {
        await p.getByRole('button', { name: /^Send back / }).first().click({ timeout: 3000 })
        await p.locator('[data-log] form').getByRole('button', { name: 'Send back' }).click()
      }, 'needs-data'])
      await sweep(role, '/admin/activities/new', ['errors', (p) => p.getByRole('button', { name: 'Create shift' }).click()])
      await sweep(role, '/admin', menu)
      await sweep(role, '/admin/volunteers', ['add', (p) => p.getByRole('button', { name: 'Add volunteer' }).click()])
      const file = join(dir, 'saved.turnout')
      await s.app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
        dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [filePath] })) as typeof dialog.showOpenDialog
      }, file)
      await call(page, 'backup.save')
      await sweep(role, '/admin/settings', ['restore', async (p) => {
        await p.getByRole('button', { name: 'Restore a backup' }).click()
        await p.getByRole('alertdialog').waitFor()
      }, 'needs-data'])
    }
    await go(page, 'demo', role === 'admin' ? '/admin' : '/dashboard')
    await signOut(page)
  }

  if (s.errors.length > errorsSeen) rows.push({ state: 'after the last state', findings: [], errors: s.errors.slice(errorsSeen) })
  writeFileSync(join(OUT, '..', 'breaks.json'), JSON.stringify(rows.filter((r) => r.findings.length || r.errors.length), null, 2))
  await s.app.close()
  expect(rows.length, 'states measured (does ONLY match any?)').toBeGreaterThan(0)
  const count = rows.reduce((n, r) => n + r.findings.length + r.errors.length, 0)
  expect(count, 'UI breaks found (see tests/qa/out/breaks.json)').toBe(0)
})
