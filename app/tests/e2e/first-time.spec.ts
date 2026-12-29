/** What the first-time testers ran into: lost forms, pages that open half-way down, approvals and passwords with no way back. */
import { expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { launch, shot } from './app'

let app: ElectronApplication
let page: Page

test.beforeEach(async () => {
  ;({ app, page } = await launch())
  await page.emulateMedia({ reducedMotion: 'reduce' })
})
test.afterEach(() => app.close())

const as = async (role: 'volunteer' | 'coordinator'): Promise<void> => {
  await page.getByRole('button', { name: `A ${role}`, exact: true }).click()
  await expect(page.locator('[data-app-frame] main h1')).toBeVisible()
}
const menu = async (item: string): Promise<void> => {
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await page.getByRole('menuitem', { name: item }).click()
}
const nav = (name: string) => page.getByRole('navigation', { name: 'Main menu' }).getByRole('link', { name })
const leaving = () => page.getByRole('alertdialog', { name: 'Leave without saving?' })

test('a half-filled activity asks before it is lost, and saving it says what to do next', async () => {
  await as('coordinator')
  await nav('Activities').click()
  await page.getByRole('link', { name: 'New activity' }).first().click()
  // Nothing typed, nothing to ask about.
  await nav('Reports').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()

  await page.evaluate(() => (window.location.hash = '#/admin/activities/new'))
  const title = page.getByLabel('Activity name')
  await title.fill('Park Bench Painting')
  await nav('Reports').click()
  await expect(leaving()).toBeVisible()
  await shot(page, '40-leave-without-saving')
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(title).toHaveValue('Park Bench Painting')

  // Logging out asks too.
  await menu('Log out')
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(title).toHaveValue('Park Bench Painting')
  await page.keyboard.press('Escape')

  await page.getByLabel('Description').fill('Sand and paint the benches by the pond.')
  await page.getByLabel('Location').fill('City Park')
  await page.getByLabel('Date', { exact: true }).fill('2099-05-02')
  await page.getByRole('combobox', { name: 'Type' }).click()
  await page.getByRole('option', { name: 'Environmental' }).click()
  await page.getByRole('button', { name: /^Create activity/ }).click()
  await expect(page.getByText('Activity created. Volunteers can sign up now.')).toBeVisible()
  await shot(page, '41-activity-created')
  // Saved, so leaving is free again.
  await nav('Reports').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()

  // Leaving on purpose works, by a link and by logging out.
  await page.evaluate(() => (window.location.hash = '#/admin/activities/new'))
  await title.fill('Never mind')
  await nav('Reports').click()
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible()
  await page.evaluate(() => (window.location.hash = '#/admin/activities/new'))
  await title.fill('Never mind')
  await menu('Log out')
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('every page opens at its top with its heading focused and the window named', async () => {
  await as('volunteer')
  await nav('Find a shift').click()
  await expect(page).toHaveTitle('Find a shift · Turnout')
  await page.setViewportSize({ width: 960, height: 640 })
  const main = page.locator('main')
  await main.evaluate((m) => (m.scrollTop = 400))
  await nav('My shifts').click()
  await expect(page).toHaveTitle('My shifts · Turnout')
  expect(await main.evaluate((m) => m.scrollTop)).toBe(0)
  await expect(page.getByRole('heading', { level: 1, name: /^\d+ shifts? coming up$/ })).toBeFocused()
})

test('approved hours can be reopened with a reason', async () => {
  await as('coordinator')
  await nav('Hours to check').click()
  await page.getByRole('button', { name: 'Approved', exact: true }).click()
  const row = page.getByRole('button', { name: /^Reopen / }).first()
  const name = (await row.getAttribute('aria-label'))!
  const rows = await page.getByRole('button', { name: /^Reopen / }).count()
  await page.setViewportSize({ width: 960, height: 640 })
  await shot(page, '42-approved-960')
  await row.click()
  // The reason opens in the row it's about.
  const form = page.locator('[data-log] form')
  await form.getByRole('button', { name: 'Reopen' }).click()
  await expect(form.getByText(/Give a short reason/)).toBeVisible()
  await form.getByLabel('Why reopen these hours?').fill('Approved by mistake')
  await shot(page, '43-reopen')
  await form.getByRole('button', { name: 'Reopen' }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Reopen / })).toHaveCount(rows - 1)
  await page.getByRole('button', { name: 'Waiting', exact: true }).click()
  await expect(page.getByText(name.replace(/^Reopen (.+?), .*$/, '$1')).first()).toBeVisible()
})

test('a coordinator resets a forgotten password, and the volunteer changes it', async () => {
  await as('coordinator')
  await nav('Volunteers').click()
  await page.getByLabel(/Search/).first().fill('Jordan')
  await page.getByRole('link', { name: 'Jordan Kim' }).or(page.getByRole('row', { name: /Jordan Kim/ })).first().click()
  await page.getByRole('button', { name: 'Reset password' }).click()
  await page.getByRole('textbox', { name: 'New password' }).fill('Fresh2026')
  await shot(page, '44-reset-password')
  await page.getByRole('button', { name: 'Set password' }).click()
  await expect(page.getByText('New password set for Jordan Kim.')).toBeVisible()
  await menu('Log out')

  const signIn = async (password: string): Promise<void> => {
    await page.getByLabel('Email').fill('jordan@servehub.test')
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  }
  await signIn('Fresh2026')
  await expect(page).toHaveTitle('Home · Turnout')
  await menu('My account')
  for (const [width, height] of [[960, 640], [1280, 800]] as const) {
    await page.setViewportSize({ width, height })
    await shot(page, `45-account-${width}`)
  }
  const box = page.locator('form', { has: page.getByRole('button', { name: 'Change password' }) })
  await box.getByLabel('Current password').fill('nope')
  await box.getByLabel('New password').fill('Mine2026x')
  await box.getByLabel('Type it again').fill('Mine2026x')
  await box.getByRole('button', { name: 'Change password' }).click()
  await expect(box.getByText('That isn’t your current password.')).toBeVisible()
  await box.getByLabel('Current password').fill('Fresh2026')
  await box.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed.')).toBeVisible()
  await menu('Log out')
  await signIn('Mine2026x')
  await expect(page).toHaveTitle('Home · Turnout')
})

test('issuing a certificate opens it, ready to save, and leads back to the volunteer', async () => {
  await as('coordinator')
  await page.evaluate(() => (window.location.hash = '#/admin/volunteers'))
  await page.getByRole('link', { name: 'Maria Lopez' }).or(page.getByRole('row', { name: /Maria Lopez/ })).first().click()
  await page.getByRole('button', { name: 'Issue certificate' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Certificate issued' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeVisible()
  await expect(page.getByText('Coordinator’s signature')).toBeVisible()
  await shot(page, '46-certificate-issued')
  await page.getByRole('link', { name: 'Volunteer', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Maria Lopez' })).toBeVisible()
})
