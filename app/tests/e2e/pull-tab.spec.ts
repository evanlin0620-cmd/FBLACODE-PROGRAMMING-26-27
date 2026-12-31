/** Pulling the tab off a flyer signs you up, with a real mouse and motion on; and the page never flashes in a view transition. */
import { expect, test, type ElectronApplication, type Locator, type Page } from '@playwright/test'
import { launch } from './app'

type Bridge = { api: { call: (name: string, input?: unknown) => Promise<{ data: unknown }> } }
interface Shift {
  id: number
  title: string
  confirmed: number
  capacity: number
  mySignup?: string | null
}

let app: ElectronApplication
let page: Page

test.beforeEach(async () => {
  ;({ app, page } = await launch())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'A volunteer', exact: true }).click()
  await expect(page).toHaveTitle('Home · Turnout')
})
test.afterEach(() => app.close())

const open = async (route: string, title: string): Promise<void> => {
  await page.evaluate((r) => void (window.location.hash = r), route)
  await expect(page).toHaveTitle(`${title} · Turnout`)
}
/** What the database says about one shift. */
const shift = (id: number): Promise<Shift> =>
  page.evaluate(async (i) => (await (window as unknown as Bridge).api.call('activities.get', i)).data as Shift, id)
const strip = (): Locator => page.locator('main .pull-strip').first()
/** The shift the first tab on the page belongs to. */
const tabShift = async (): Promise<Shift> => {
  await expect(strip()).toBeVisible()
  const onPage = /\/activities\/(\d+)$/.exec(page.url())
  if (onPage) return shift(Number(onPage[1]))
  const href = await page.locator('main .flyer').filter({ has: page.locator('.pull-strip') }).first().locator('[data-flyer-link]').getAttribute('href')
  return shift(Number(/(\d+)$/.exec(href!)![1]))
}
/** Waits for the page's entrance to stop moving things. */
const settled = async (): Promise<void> => {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
}
/** Takes hold of the first tab and moves it to each distance down in turn, still held. */
const pull = async (...to: number[]): Promise<void> => {
  const tab = strip()
  await tab.scrollIntoViewIfNeeded()
  await settled()
  const box = (await tab.locator('span').boundingBox())! // its label: the rest is tucked under the paper
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (const d of to) await page.mouse.move(x, y + d, { steps: 12 })
}
/** Back under its flyer, and nobody was signed up. */
const putBack = async (before: Shift): Promise<void> => {
  await expect(strip()).toHaveAttribute('data-stage', 'rest')
  await expect.poll(() => strip().evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42))).toBeLessThan(1)
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0)
  expect(await shift(before.id)).toMatchObject({ confirmed: before.confirmed, mySignup: before.mySignup })
}

test('pulling the tab off a flyer and letting go signs you up, on all three pages', async () => {
  const signUp = async (): Promise<void> => {
    const a = await tabShift()
    const flyer = page.locator('main .flyer').filter({ has: page.locator('.pull-strip') }).first()
    await expect(flyer.getByText('You’re in')).toHaveCount(0)
    await pull(80)
    await expect(strip()).toHaveAttribute('data-stage', 'loose')
    // Nothing is sent while it's still in the hand.
    expect((await shift(a.id)).confirmed).toBe(a.confirmed)
    await page.mouse.up()
    await expect(page.getByText(`You’re signed up for ${a.title}.`)).toBeVisible()
    expect(await shift(a.id)).toMatchObject({ mySignup: 'confirmed', confirmed: a.confirmed + 1 })
    const mine = /\/activities\/\d+$/.test(page.url())
      ? page.locator('main .flyer')
      : page.locator('main .flyer').filter({ has: page.locator(`[data-flyer-link][href$="/activities/${a.id}"]`) })
    await expect(mine.getByText('You’re in', { exact: true })).toBeVisible()
    await expect(mine.locator('[data-mine]')).toHaveText('You')
    await expect(mine.locator('.pull-strip')).toHaveCount(0)
  }
  await signUp() // the suggestions on Home
  await open('#/activities', 'Find a shift')
  await signUp()
  const next = await tabShift()
  await open(`#/activities/${next.id}`, next.title)
  await signUp()
})

test('a short pull, pushing the tab back and Escape all leave you signed out of the shift', async () => {
  await open('#/activities', 'Find a shift')
  const a = await tabShift()

  await pull(25)
  await expect(strip()).toHaveAttribute('data-stage', 'pulling')
  await page.mouse.up()
  await putBack(a)

  await pull(80, 10)
  await page.mouse.up()
  await putBack(a)

  await pull(80)
  await expect(strip()).toHaveAttribute('data-stage', 'loose')
  await page.keyboard.press('Escape')
  await putBack(a) // while the button is still down
  await page.mouse.up()
  await putBack(a)
})

test('a click on the tab signs you up, and a double click does it once', async () => {
  await open('#/activities', 'Find a shift')
  const a = await tabShift()
  await strip().locator('span').dblclick()
  await expect(page.getByText(`You’re signed up for ${a.title}.`)).toBeVisible()
  await expect.poll(() => shift(a.id)).toMatchObject({ mySignup: 'confirmed', confirmed: a.confirmed + 1 })
})

test('the second half of a double click never cancels, and a cancel shows everywhere with an Undo that survives a page change', async () => {
  await page.locator('[data-nav="/activities"]').click()
  // Home has Sign up buttons too: aim only once Find a shift is here and still.
  await expect(page).toHaveTitle('Find a shift · Turnout')
  await expect(page.locator('main .flyer').nth(5)).toBeVisible()
  await settled()
  const button = page.getByRole('button', { name: /^Sign up for / }).first()
  const title = (await button.getAttribute('aria-label'))!.replace('Sign up for ', '')
  const box = (await button.boundingBox())!
  const press = (): Promise<void> => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await press()
  await expect(page.getByRole('button', { name: `Cancel sign-up for ${title}` })).toBeVisible()
  await press()
  await expect(page.getByRole('button', { name: `Cancel sign-up for ${title}` })).toBeVisible()
  await page.waitForTimeout(800)
  await press()
  await expect(page.getByRole('button', { name: `Undo: keep ${title}` })).toBeVisible()
  await expect(page.locator('main .flyer').filter({ hasText: title }).getByText('You cancelled')).toBeVisible()

  const heading = page.getByRole('heading', { level: 1 })
  await page.locator('[data-nav="/shifts"]').click()
  await expect(page.locator('main li').filter({ hasText: title })).toContainText('You cancelled')
  const count = Number.parseInt(await heading.innerText())
  await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click()
  await expect(heading).toHaveText(new RegExp(`^${count + 1} shifts`))
})

test('Back returns to the same search and scroll, by the button, Alt+Left and the mouse', async () => {
  await page.locator('[data-nav="/activities"]').click()
  await page.getByLabel('Search shifts').fill('e')
  const main = page.locator('#main')
  await expect(page.locator('main .flyer').nth(5)).toBeVisible()
  await main.evaluate((m) => m.scrollTo(0, 500))
  const top = (): Promise<number> => main.evaluate((m) => m.scrollTop)
  const at = await top()
  expect(at).toBeGreaterThan(0)
  const ways = [
    () => main.getByRole('link', { name: 'Back', exact: true }).click(),
    () => page.keyboard.press('Alt+ArrowLeft'),
    () => page.evaluate(() => void window.dispatchEvent(new MouseEvent('mouseup', { button: 3, cancelable: true })))
  ]
  for (const back of ways) {
    // By script: Playwright's own click would scroll the page first.
    await page.locator('main [data-flyer-link]').nth(4).evaluate((a: HTMLElement) => a.click())
    await expect(main.getByRole('link', { name: 'Back', exact: true })).toBeVisible()
    await back()
    await expect(page).toHaveTitle('Find a shift · Turnout')
    await expect(page.getByLabel('Search shifts')).toHaveValue('e')
    await expect.poll(top).toBe(at)
  }
  await page.locator('[data-nav="/activities"]').click()
  await expect(page.getByLabel('Search shifts')).toHaveValue('')
})

test('signing up by keyboard keeps the focus on the button that replaced Sign up', async () => {
  await open('#/activities', 'Find a shift')
  const button = page.getByRole('button', { name: /^Sign up for / }).first()
  const title = (await button.getAttribute('aria-label'))!.replace('Sign up for ', '')
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: `Cancel sign-up for ${title}` })).toBeFocused()
})

test('the page never flashes in a view transition: only its new picture shows, at normal strength', async () => {
  // Reads the page's two pictures at the moment each transition starts to draw.
  await page.evaluate(() => {
    const w = window as unknown as { seen: Promise<{ old: string; blend: string }>[] }
    w.seen = []
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = ((arg: never) => {
      const t = start(arg)
      w.seen.push(
        t.ready.then(() => ({
          old: getComputedStyle(document.documentElement, '::view-transition-old(root)').display,
          blend: getComputedStyle(document.documentElement, '::view-transition-new(root)').mixBlendMode
        }))
      )
      return t
    }) as typeof document.startViewTransition
  })
  const seen = (): Promise<unknown[]> =>
    page.evaluate(() => Promise.all((window as unknown as { seen: Promise<unknown>[] }).seen.splice(0)))
  const calm = [{ old: 'none', blend: 'normal' }]

  await open('#/activities', 'Find a shift')
  await seen()
  await page.getByRole('button', { name: /^Join waitlist for / }).first().click()
  await expect(page.getByRole('main').getByText(/^#\d+ on the waitlist$/).first()).toBeVisible()
  expect(await seen(), 'joining a waitlist').toEqual(calm)

  const link = page.locator('main [data-flyer-link]').first()
  const title = await link.innerText()
  await link.click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  expect(await seen(), 'opening a flyer').toEqual(calm)
})

test('swapping shifts: signing up for one at the same time sends the cancel that was waiting for Undo', async () => {
  const call = (name: string, input?: unknown): Promise<unknown> =>
    page.evaluate(async ([n, i]) => (await (window as unknown as Bridge).api.call(n as string, i)).data, [name, input] as const)
  // A second shift at the Coat Drive's time, made by the coordinator.
  await call('auth.logout')
  await page.reload()
  await page.getByRole('button', { name: 'A coordinator', exact: true }).click()
  await expect(page).toHaveTitle('Home · Turnout')
  const coat = ((await call('activities.list', { q: 'Coat Drive' })) as (Shift & { startAt: string; endAt: string })[])[0]!
  await call('activities.create', {
    title: 'Scarf Table', type: 'Event Support', description: 'Hand out scarves by the door.', location: 'Riverside Community Hall',
    startAt: coat.startAt, endAt: coat.endAt, capacity: 4, skillIds: []
  })
  await call('auth.logout')
  await page.reload()
  await page.getByRole('button', { name: 'A volunteer', exact: true }).click()
  await expect(page).toHaveTitle('Home · Turnout')

  await open('#/activities', 'Find a shift')
  // The longer button must stay under the pointer: it once wrapped, and a slow double click opened the shift.
  const join = page.getByRole('button', { name: 'Sign up for Coat Drive' })
  await join.scrollIntoViewIfNeeded()
  const box = (await join.boundingBox())!
  for (const wait of [300, 800]) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(wait)
  }
  await expect(page).toHaveTitle('Find a shift · Turnout')
  await page.getByRole('button', { name: 'Cancel sign-up for Coat Drive' }).click()
  await page.getByRole('button', { name: 'Sign up for Scarf Table' }).click()
  await expect(page.getByText('You’re signed up for Scarf Table.')).toBeVisible()
  expect((await shift(coat.id)).mySignup).not.toBe('confirmed')
})
