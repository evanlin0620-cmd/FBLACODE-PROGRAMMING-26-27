import { expect, test } from '@playwright/test'
import { launch, shot } from './app'

type Bridge = { api: { call: (name: string, input?: unknown) => Promise<unknown> } }

test('a fresh install opens on setup, and setting up names the organization and signs in its coordinator', async () => {
  const { app, page } = await launch({ example: false })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('heading', { name: 'Set up your organization' })).toBeVisible()
  // The example sits apart from the real thing, under its own name.
  await expect(page.getByRole('heading', { name: 'Try Turnout' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Example accounts' }).getByRole('button')).toHaveCount(2)
  await page.screenshot({ path: 'tests/e2e/screenshots/00-welcome.png' })
  // Meaning, not just format: the passwords must match.
  await page.getByLabel('Organization name').fill('Eastside Food Shelf')
  await page.getByLabel('Your name').fill('Sam Rivera')
  await page.getByLabel('Email').fill('sam@eastside.test')
  await page.getByLabel('Password', { exact: true }).fill('Password1')
  await page.getByLabel('Confirm password').fill('Password2')
  await page.getByRole('button', { name: 'Create organization' }).click()
  await expect(page.getByText('Passwords do not match')).toBeVisible()
  await page.getByLabel('Confirm password').fill('Password1')
  await page.getByRole('button', { name: 'Create organization' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nothing planned yet' })).toBeVisible()
  await expect(page.locator('aside').getByText('Eastside Food Shelf')).toBeVisible()
  // Setup runs once: a second call is refused, so nobody can make themselves a coordinator later.
  const again = await page.evaluate(() => (window as unknown as Bridge).api.call('setup.example'))
  expect(again).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } })
  await app.close()
})

test('after trying the example, setting up your own organization replaces it', async () => {
  const { app, page } = await launch({ example: false })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const logout = async (): Promise<void> => {
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  }
  const setUp = page.getByRole('link', { name: 'Set up your own organization' })
  const back = page.getByRole('link', { name: 'Back to sign in' })
  const create = page.getByRole('button', { name: 'Create organization' })
  await page.getByRole('button', { name: /Try as a coordinator/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: /needs? people$/ })).toBeVisible()
  await expect(page.locator('aside').getByText('Example data')).toBeVisible()
  await logout()

  // Looking is free: going back leaves the example as it was.
  await setUp.click()
  await expect(page.getByText(/This removes the example data/)).toBeVisible()
  await back.click()
  await expect(page.getByRole('button', { name: 'A volunteer', exact: true })).toBeVisible()

  // Both screens fit the smallest window and the usual one, light and dark.
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => localStorage.setItem('servehub-theme-v3', t), theme)
    await page.reload()
    for (const [width, height] of [[960, 640], [1280, 800]] as const) {
      await page.setViewportSize({ width, height })
      await expect(setUp).toBeInViewport({ ratio: 1 })
      await shot(page, `00d-example-signin-${width}-${theme}`)
      await setUp.click()
      await expect(create).toBeInViewport({ ratio: 1 })
      await expect(back).toBeInViewport({ ratio: 1 })
      await shot(page, `00e-example-setup-${width}-${theme}`)
      await back.click()
    }
  }

  await setUp.click()
  await create.click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0) // mistakes first, no question about deleting
  await page.getByLabel('Organization name').fill('Eastside Food Shelf')
  await page.getByLabel('Your name').fill('Sam Rivera')
  await page.getByLabel('Email').fill('sam@eastside.test')
  await page.getByLabel('Password', { exact: true }).fill('Password1')
  await page.getByLabel('Confirm password').fill('Password1')
  await create.click()
  await expect(page.getByRole('button', { name: 'Keep the example' })).toBeFocused()
  await shot(page, '00f-example-replace')
  await page.getByRole('button', { name: 'Keep the example' }).click()
  await expect(create).toBeFocused()
  await create.click()
  await page.getByRole('button', { name: 'Delete and create' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Nothing planned yet' })).toBeVisible()
  await expect(page.locator('aside').getByText('Eastside Food Shelf')).toBeVisible()

  await page.evaluate(() => (window.location.hash = '#/admin/activities/new'))
  await page.getByRole('button', { name: /More options/ }).click()
  await expect(page.getByRole('checkbox', { name: 'First aid / CPR' })).toBeVisible()
  await logout()
  await expect(page.getByRole('heading', { name: 'Eastside Food Shelf' })).toBeVisible()
  await expect(page.getByText('Example data')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^A (volunteer|coordinator)$/ })).toHaveCount(0)
  await expect(setUp).toHaveCount(0)
  await app.close()
})

test('the example organization signs in and the API enforces validation and roles', async () => {
  const { app, page } = await launch()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()

  const bad = await page.evaluate(() =>
    (window as unknown as Bridge).api.call('auth.login', { email: 'bad', password: '' })
  )
  expect(bad).toMatchObject({ ok: false, error: { code: 'VALIDATION' } })

  // A volunteer calling an admin action straight through the bridge is refused by the backend.
  await page.evaluate(() =>
    (window as unknown as Bridge).api.call('auth.login', {
      email: 'maria@servehub.test',
      password: 'Volunteer2026'
    })
  )
  const forbidden = await page.evaluate(() =>
    (window as unknown as Bridge).api.call('hours.forReview', 'pending')
  )
  expect(forbidden).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } })
  await app.close()
})

test('sign-up starts with a shift: pick, plan, goal, then the account signs you up', async () => {
  const { app, page } = await launch()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  type Open = { title: string; startAt: string; confirmed: number }[]
  const openShifts = async (): Promise<Open> =>
    ((await page.evaluate(() => (window as unknown as Bridge).api.call('activities.preview'))) as { data: Open }).data
  const before = await openShifts()
  await page.getByRole('link', { name: 'Create an account' }).click()
  // Shifts come first: no form until the end.
  await expect(
    page.getByRole('button', { name: /^(Pick|Join waitlist for) / }).first()
  ).toBeVisible()
  await expect(page.getByLabel('Full name')).toHaveCount(0)
  await expect(page.getByText(/We’ll save your pick when you create your account/)).toBeVisible()
  await shot(page, '00a-signup-pick')
  // Health's shift isn't first until its type is picked.
  const top = page.locator('main .flyer').first()
  const health = page.getByRole('group', { name: /Show first/ }).getByRole('button', { name: 'Health' })
  await expect(top).not.toContainText('Blood Drive Welcome Desk')
  await health.click()
  await expect(top).toContainText('Blood Drive Welcome Desk')
  await health.click()
  // The picks go into the profile, and the screen says so.
  await expect(page.getByText(/These become your profile interests and availability\./)).toBeVisible()
  // The chips re-rank the list; the first row is then the best fit, and one tap picks it.
  await page
    .getByRole('group', { name: /Show first/ })
    .getByRole('button', { name: 'Tutoring' })
    .click()
  await expect(top).toContainText('Matches your picks')
  const shifts = page.getByRole('button', { name: /^(Pick|Join waitlist for) .+ on / })
  const first = shifts.first()
  const pick = (await first.getAttribute('aria-label'))!.match(
    /^(?:Pick|Join waitlist for) (.+) on /
  )![1]!
  // Switching to another shift must clear both answers before we can confirm its plan.
  await shifts.nth(1).click()
  await page.getByRole('button', { name: 'Walk', exact: true }).click() // "Shelter Dog Walking" has buttons too
  await page.getByRole('button', { name: 'Family' }).click()
  await page.getByRole('button', { name: 'Change', exact: true }).click()
  await first.click()
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(0)
  // The plan says itself back once both questions are answered, and can't be skipped half-done.
  const go = page.getByRole('button', { name: 'That’s my plan' })
  await expect(go).toBeDisabled()
  await page.getByRole('button', { name: 'Bus' }).click()
  await page.getByRole('button', { name: 'A friend' }).click()
  await expect(page.getByText(/^Your plan:/)).toBeVisible()
  // The smallest window still fits the plan with its button.
  await page.setViewportSize({ width: 960, height: 640 })
  await expect(go).toBeInViewport({ ratio: 1 })
  await shot(page, '00b-signup-plan-960')
  await go.click()
  // Past the plan, no one-click way to lose the pick; Back sits in the footer.
  await expect(page.getByRole('button', { name: 'Create an account without a shift' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Back' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('radio', { name: /^40 h/ }).click()
  await page.getByRole('button', { name: 'Set my goal' }).click()
  await expect(page.locator('main .flyer')).toContainText(pick)
  // The submit button stays on screen at the smallest window, with every error showing too.
  await page.getByRole('button', { name: /^Create account/ }).click()
  await expect(page.getByText('Enter a full name')).toBeVisible()
  await expect(page.getByText('Use at least 8 characters')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Create account/ })).toBeInViewport({ ratio: 1 })
  await page.getByLabel('Full name').fill('Test Person')
  await page.getByLabel('Email').fill('test.person@example.com')
  await page.getByLabel('Password', { exact: true }).fill('abcdefg1')
  // At the smallest window the card sits above the form, so the submit button is on screen without scrolling.
  await expect(page.getByRole('button', { name: /^Create account/ })).toBeInViewport({ ratio: 1 })
  await shot(page, '00c-signup-account-960')
  await page.getByRole('button', { name: /^Create account/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^You’re on (for|the waitlist for) / })).toBeVisible()
  await expect(
    page.getByText(
      new RegExp(`Account created. You’re (signed up for|#\\d+ on the waitlist for) ${pick}`)
    )
  ).toBeVisible()
  await expect(page.getByText(/^of 40 hours\s*approved$/)).toBeVisible()
  await page.screenshot({ path: 'tests/e2e/screenshots/00-signup-landed.png' })
  // Back on sign-in, the shifts on the wall count the newcomer's spot, and never say whose it is: the computer may be shared.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  const after = await openShifts()
  const filled = after.filter((a) => a.confirmed === before.find((b) => b.title === a.title && b.startAt === a.startAt)!.confirmed + 1)
  expect(filled.map((a) => a.title)).toEqual([pick])
  const wall = page.getByRole('region', { name: 'What’s on' })
  await expect(wall.locator('.flyer').first()).toContainText(after[0]!.title)
  await expect(page.getByText(/\bTest\b/)).toHaveCount(0)
  await app.close()
})
