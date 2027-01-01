/**
 * Walks through the main flows for both roles in the real app and saves a
 * screenshot of every screen to tests/e2e/screenshots/ (useful for slides too).
 */
import { expect, test, type Page } from '@playwright/test'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, shot } from './app'

/** The example organization's accounts are one click each on the sign-in screen. */
async function loginAs(page: Page, role: 'Volunteer' | 'Admin'): Promise<void> {
  await page
    .getByRole('button', {
      name: role === 'Volunteer' ? 'A volunteer' : 'A coordinator',
      exact: true
    })
    .click()
}

/** Occasional pages and log out live in the account menu. */
async function menu(page: Page, item: string): Promise<void> {
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

async function logout(page: Page): Promise<void> {
  await menu(page, 'Log out')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
}

test('volunteer and admin flows', async () => {
  test.setTimeout(120_000)
  const { app, page } = await launch()
  await page.emulateMedia({ reducedMotion: 'reduce' })

  // Login validation
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Enter a valid email')).toBeVisible()
  await expect(page.getByLabel('Email')).toBeFocused() // focus lands on the first field to fix
  await shot(page, '01-login-errors')
  // Inline validation: the rule is checked as they type, before any submit
  await page.getByLabel('Email').fill('maria@')
  await expect(page.getByText('Enter a valid email')).toBeVisible()
  await page.getByLabel('Email').fill('maria@example.com')
  await expect(page.getByText('Enter a valid email')).toBeHidden()
  await page.getByLabel('Email').fill('')

  // Volunteer dashboard
  await loginAs(page, 'Volunteer')
  await expect(page.getByRole('heading', { level: 1, name: /^You’re on for / })).toBeVisible()
  await expect(page.getByRole('img', { name: /^Tally: / })).toBeVisible()
  const agenda = page.locator('main section').filter({ has: page.getByRole('heading', { name: 'The next two weeks' }) })
  await expect(agenda.locator('[data-mini]').filter({ hasText: 'Suggested' }).first()).toBeVisible()
  // Yours and the suggested shifts share one calendar, so each shift is on it once
  const nextShift = agenda.locator('[data-mini]').filter({ hasText: 'You’re in' }).first()
  const title = (await nextShift.getAttribute('title'))!
  await expect(agenda.getByTitle(title, { exact: true })).toHaveCount(1)
  const lead = page.locator('main').getByRole('heading', { level: 2, name: title })
  await shot(page, '02-volunteer-dashboard')
  // The smallest supported window: the next shift must be visible without scrolling.
  const size = page.viewportSize()
  await page.setViewportSize({ width: 960, height: 640 })
  await page.waitForTimeout(300)
  await expect(lead).toBeInViewport({ ratio: 1 })
  await shot(page, '02c-volunteer-dashboard-960')
  if (size) await page.setViewportSize(size)
  await page.waitForTimeout(300)

  // Add to calendar: the save dialog is stubbed in the main process so the .ics file is really written
  const icsPath = join(mkdtempSync(join(tmpdir(), 'turnout-ics-')), 'shift.ics')
  await app.evaluate(({ dialog }, path) => {
    dialog.showSaveDialog = (async () => ({
      canceled: false,
      filePath: path
    })) as typeof dialog.showSaveDialog
  }, icsPath)
  await nextShift.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: title })).toBeVisible()
  await expect(sheet.getByText('You’re in')).toBeVisible()
  await expect(sheet.getByText(/spots left|Last spot|filled/)).toBeVisible() // how full it is, in words
  await shot(page, '02b-shift-sheet')
  await sheet.getByRole('button', { name: 'Add to calendar' }).click()
  await expect(page.getByText('Calendar event saved')).toBeVisible()
  expect(readFileSync(icsPath, 'utf8')).toContain('BEGIN:VEVENT')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(nextShift).toBeFocused()

  // Browse + filter + waitlist
  await page.getByRole('link', { name: 'Find a shift' }).first().click()
  await expect(page.getByText(/^\d+ shifts$/)).toBeVisible()
  await shot(page, '03-browse')
  await page.getByLabel('Search shifts').fill('website')
  await expect(page.getByText('1 shift', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Join waitlist' }).click()
  await expect(page.getByRole('main').getByText('#1 on the waitlist')).toBeVisible()
  await page.getByLabel('Search shifts').fill('zzzz')
  await expect(page.getByText('No shifts match')).toBeVisible()
  await shot(page, '04-browse-empty')

  // Activity detail shows waitlist position
  await page.getByLabel('Search shifts').fill('website')
  await page.getByRole('main').getByRole('link', { name: 'Website Refresh Sprint' }).click()
  await expect(page.getByRole('main').getByText('#1 on the waitlist')).toBeVisible()
  await shot(page, '05-activity-detail-waitlist')
  // Undo instead of a confirm dialog: leaving waits for Undo, and Undo keeps the place in line
  await page.getByRole('button', { name: 'Leave waitlist for Website Refresh Sprint' }).click()
  // A button that just took another's place ignores the mouse for 700 ms, so a double click can't undo itself
  await page.waitForTimeout(800)
  await page.getByRole('button', { name: 'Undo: keep Website Refresh Sprint' }).click()
  await expect(page.getByText('You’re still on the waitlist')).toBeVisible()
  await expect(page.getByRole('main').getByText('#1 on the waitlist')).toBeVisible()
  // Closing the message sends the cancel for real
  await page.waitForTimeout(800)
  await page.getByRole('button', { name: 'Leave waitlist for Website Refresh Sprint' }).click()
  // Close this message, not the "still on the waitlist" one, nor the first leave message still animating out
  await page
    .locator('[data-sonner-toast]:not([data-removed="true"])')
    .filter({ hasText: 'Left the waitlist for Website Refresh Sprint' })
    .getByRole('button', { name: 'Close toast' })
    .click()
  await expect(page.getByRole('button', { name: 'Join waitlist for Website Refresh Sprint' })).toBeVisible()

  // Log hours: meaning check (more than the shift) then success
  await page.getByRole('link', { name: 'My hours' }).click()
  await page.getByRole('combobox', { name: 'Shift' }).click()
  await page.getByRole('option').first().click()
  await page.getByLabel('Hours worked').fill('9')
  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect(page.getByText(/so you can log at most 3/)).toBeVisible()
  await shot(page, '06-log-hours-error')
  await page.getByLabel('Hours worked').fill('2.5')
  await page.getByRole('button', { name: 'Send for approval' }).click()
  await expect(page.getByText('Hours sent for approval.')).toBeVisible()
  await shot(page, '07-my-hours')

  // Certificate
  await page.getByRole('link', { name: 'Get my certificate' }).click()
  await page.getByRole('button', { name: 'Create certificate' }).click()
  await expect(page.getByText('Verification code')).toBeVisible()
  await shot(page, '08-certificate')

  // Profile, notifications, help
  await menu(page, 'My profile')
  await expect(page.getByRole('heading', { name: 'When you’re free' })).toBeVisible()
  await shot(page, '09-profile')
  // A renamed volunteer sees the new name at once and after a reload (auth.me), not after sign-out
  const nameField = page.getByLabel('Full name')
  const oldName = await nameField.inputValue()
  const rename = async (to: string): Promise<void> => {
    await nameField.fill(to)
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByRole('button', { name: /^Account menu/ })).toContainText(to)
  }
  await rename('Renamed Volunteer')
  await page.reload()
  await expect(page.getByRole('button', { name: /^Account menu/ })).toContainText('Renamed Volunteer')
  await rename(oldName)
  await page.getByRole('link', { name: 'Notifications' }).click()
  await expect(page.getByText('You’re on the waitlist: Website Refresh Sprint')).toBeVisible()
  await expect(page.getByText(/^Coming up: /).first()).toBeVisible() // reminder created at sign-in
  await shot(page, '10-notifications')
  await page.getByRole('link', { name: /^Help/ }).click()
  await page.getByLabel('Ask a question').fill('how do i register for an event')
  await page.getByRole('button', { name: 'Ask' }).click()
  await expect(page.getByText('Best answer')).toBeVisible()
  await shot(page, '11-help')

  // Volunteers can't open admin pages: they're sent home
  await page.evaluate(() => (window.location.hash = '#/admin/approvals'))
  await expect(page.getByRole('heading', { level: 1, name: /^You’re on for / })).toBeVisible()

  // Admin
  await logout(page)
  await loginAs(page, 'Admin')
  await expect(page.getByRole('heading', { level: 1, name: /needs? people$/ })).toBeVisible()
  await shot(page, '12-admin-impact')

  // Approve the top card of the review stack with the keyboard. Oldest first, so it isn't Maria's new entry,
  // which the approvals steps below still need.
  const approvalsNav = page.locator('li', {
    has: page.getByRole('link', { name: 'Hours to check' })
  })
  await expect(approvalsNav).toContainText('3 waiting')
  await expect(page.getByRole('button', { name: /^Approve .+ for (?!Maria Lopez)/ })).toBeVisible()
  await page.getByRole('group', { name: 'Hour logs to check' }).press('ArrowRight')
  await expect(page.getByText(/^Approved .+ hours for /)).toBeVisible()
  await expect(approvalsNav).toContainText('2 waiting')
  // Reduced motion has no animations to end, so the badge must swap its digit, not leave the old one on top ("32").
  await expect(approvalsNav.locator('.animate-roll-out')).toHaveCount(0)
  await expect(page.getByText('1 of 3 done')).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.getByText('0 of 3 done')).toBeVisible()
  await page.getByRole('group', { name: 'Hour logs to check' }).press('ArrowRight')
  await expect(approvalsNav).toContainText('2 waiting')

  await page.getByRole('link', { name: /^Find people for/ }).first().click()
  const suggested = page.getByRole('heading', { name: 'Suggested volunteers' })
  await expect(suggested).toBeFocused()
  await expect(suggested).toBeInViewport()
  const people = page.getByLabel('Search volunteers by name')
  await people.fill('zz%_')
  await expect(page.getByText(/No names match/)).toBeVisible()
  await people.clear()
  // On some weekdays nobody in the example is free for this shift, and the list starts with only this button.
  const invite = page.getByRole('button', { name: /^Invite / }).first()
  const everyone = page.getByRole('button', { name: /^Show everyone else/ })
  await expect(invite.or(everyone).first()).toBeVisible()
  if (!(await invite.isVisible())) await everyone.click()
  await expect(invite).toBeVisible()

  await page.getByRole('link', { name: 'Hours to check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '2 hour logs to check' })).toBeVisible()
  await expect(page.locator('[data-log]').getByRole('link', { name: 'Maria Lopez', exact: true })).toBeVisible()
  await shot(page, '13-approvals')
  await page.getByRole('button', { name: /^Send back / }).first().click()
  await page.locator('[data-log] form').getByRole('button', { name: 'Send back' }).click()
  await expect(page.getByText(/Give a short reason/)).toBeVisible()
  await shot(page, '14-reject-needs-reason')
  await page.getByRole('button', { name: 'Keep as it is' }).click()
  await page.getByRole('checkbox', { name: 'Select all' }).click()
  await page.getByRole('button', { name: /Approve \d+ selected/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'All hours are checked' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('[data-log]')).toHaveCount(2)
  await page.getByRole('checkbox', { name: 'Select all' }).click()
  await page.getByRole('button', { name: 'Approve 2 selected' }).press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'All hours are checked' })).toBeVisible()

  await page.getByRole('link', { name: 'Shifts', exact: true }).click()
  await shot(page, '15-admin-activities')
  await page.getByRole('link', { name: 'New shift' }).click()
  await page.getByRole('button', { name: 'Create shift' }).click()
  await expect(page.getByText('Enter at least 3 characters')).toBeVisible()
  await shot(page, '16-new-activity-errors')

  // Fill-a-shift: an upcoming shift with open spots suggests matched volunteers to invite.
  // This one needs skills people have, so someone is suggested whatever weekday the example lands on.
  await page.getByRole('link', { name: 'Shifts', exact: true }).click()
  await page.getByRole('main').getByRole('link', { name: /Blood Drive Welcome Desk/ }).last().click()
  await expect(page.getByRole('heading', { name: 'Suggested volunteers' })).toBeVisible()
  await page
    .getByRole('button', { name: /^Invite / })
    .first()
    .click()
  await expect(page.getByText(/^Invite sent to /)).toBeVisible()
  await shot(page, '16b-suggested-volunteers')

  // A confirm that does real work stays open with its spinner, then closes once it's done
  await page.getByRole('button', { name: 'Cancel shift' }).click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: 'Cancel shift' }).click()
  await expect(page.getByText('Shift cancelled. Everyone signed up was notified.')).toBeVisible()
  await expect(confirm).toBeHidden()
  await expect(page.getByRole('button', { name: 'Already cancelled' })).toBeDisabled()

  await page.getByRole('link', { name: 'Volunteers' }).click()
  await page.getByLabel('Search volunteers').fill('spanish')
  await expect(page.getByText('Grace Okafor')).toBeVisible()
  await shot(page, '17-volunteer-search')
  await page.getByRole('link', { name: /Maria Lopez/ }).click()
  await expect(page.getByRole('heading', { name: 'Hour log' })).toBeVisible()
  await shot(page, '18-volunteer-record')

  await page.getByRole('link', { name: 'Reports' }).click()
  await expect(page.getByText('All entries')).toBeVisible()
  await shot(page, '19-reports')
  await menu(page, 'Sent messages')
  await expect(page.getByText(/^You’re invited: Blood Drive Welcome Desk/).first()).toBeVisible()
  await shot(page, '20-outbox')
  await menu(page, 'Audit log')
  await expect(page.getByText('Approved hours').first()).toBeVisible()
  await shot(page, '21-audit')

  // Dark mode (Community Hall light is the default), from the Theme submenu
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await page.getByRole('menuitem', { name: 'Theme' }).press('ArrowRight')
  await page.getByRole('menuitemradio', { name: 'Dark' }).press('Enter')
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: /needs? people$/ })).toBeVisible()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await shot(page, '22-admin-impact-dark')

  await app.close()
})
