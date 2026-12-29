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
/** Takes hold of the first tab and moves it to each distance down in turn, still held. */
const pull = async (...to: number[]): Promise<void> => {
  const tab = strip()
  await tab.scrollIntoViewIfNeeded()
  // The page's entrance moves the tab: hold it once it's still.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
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
