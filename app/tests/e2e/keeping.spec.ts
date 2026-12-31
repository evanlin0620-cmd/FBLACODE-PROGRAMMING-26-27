import { expect, test, type Page } from '@playwright/test'
import { launch } from './app'

const enterAs = (page: Page, who: string): Promise<void> => page.getByRole('button', { name: who, exact: true }).click()
const openSettings = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: /^Account menu/ }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
}

test('a contact, a volunteer added by hand, and a backup that puts the old data back', async () => {
  const { app, page } = await launch()
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const file = test.info().outputPath('saved.turnout')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
      dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [filePath] })) as typeof dialog.showOpenDialog
    }, file)

    await enterAs(page, 'A coordinator')
    await openSettings(page)
    await page.getByRole('textbox', { name: 'Phone' }).fill('(555) 555-0177')
    await page.getByRole('button', { name: 'Save contact' }).click()
    await expect(page.getByRole('button', { name: 'Save contact' })).toBeDisabled()
    await page.getByRole('button', { name: 'Save a backup' }).click()
    await expect(page.getByText('Backup saved.')).toBeVisible()

    // After the backup: someone new, who can sign in with the password they were told.
    await page.getByRole('link', { name: 'Volunteers', exact: true }).click()
    await page.getByRole('button', { name: 'Add volunteer' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox', { name: 'Full name' }).fill('Priya Raman')
    await dialog.getByRole('textbox', { name: 'Email' }).fill('priya@servehub.test')
    await dialog.getByRole('textbox', { name: 'Temporary password' }).fill('welcome-2027')
    await dialog.getByRole('button', { name: 'Add volunteer' }).click()
    await page.waitForTimeout(800) // Done ignores the second half of a double click
    await dialog.getByRole('button', { name: 'Done' }).click()
    await expect(page.getByRole('heading', { name: '9 volunteers' })).toBeVisible()
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()
    await page.getByLabel('Email').fill('priya@servehub.test')
    await page.getByLabel('Password', { exact: true }).fill('welcome-2027')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('button', { name: /^Account menu.*Priya Raman/ })).toBeVisible()
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()

    // Restoring logs everyone out and undoes what came after it.
    await enterAs(page, 'A coordinator')
    await openSettings(page)
    await page.getByRole('button', { name: 'Restore a backup' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Replace everything' }).click()
    await expect(page).toHaveURL(/#\/login/)
    await enterAs(page, 'A coordinator')
    await page.getByRole('link', { name: 'Volunteers', exact: true }).click()
    await expect(page.getByRole('heading', { name: '8 volunteers' })).toBeVisible()
    await page.getByRole('button', { name: /^Account menu/ }).click()
    await page.getByRole('menuitem', { name: 'Log out' }).click()

    await enterAs(page, 'A volunteer')
    await page.getByRole('link', { name: 'My shifts', exact: true }).click()
    await expect(page.getByText('(555) 555-0177')).toBeVisible()
  } finally {
    await app.close()
  }
})

test('hours sent by mistake are changed, then taken back, and Help knows the total and the shifts on a day', async () => {
  const { app, page } = await launch()
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await enterAs(page, 'A volunteer')
    await page.getByRole('link', { name: 'My hours', exact: true }).click()
    const send = page.getByRole('button', { name: 'Send for approval' })
    await expect(send).toBeVisible()
    if (await page.getByRole('combobox', { name: 'Shift' }).textContent().then((s) => s?.includes('Pick'))) {
      await page.getByRole('combobox', { name: 'Shift' }).click()
      await page.getByRole('option').first().click()
    }
    const change = page.getByRole('button', { name: /^Change hours for/ })
    const before = await change.count()
    await send.click()
    await expect(change).toHaveCount(before + 1)

    await change.first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('spinbutton', { name: 'Hours worked' }).fill('20')
    await dialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(dialog.getByText(/so you can log at most/)).toBeVisible()
    await dialog.getByRole('spinbutton', { name: 'Hours worked' }).fill('1.25')
    await dialog.getByRole('button', { name: 'Save changes' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('main li').filter({ hasText: '1.25' })).toHaveCount(1)

    await change.first().click()
    await dialog.getByRole('button', { name: 'Take back' }).click()
    await expect(change).toHaveCount(before)
    await expect(page.locator('main li').filter({ hasText: '1.25' })).toHaveCount(0)

    await page.getByRole('link', { name: /^Help/ }).click()
    await page.getByRole('textbox', { name: 'Ask a question' }).fill('How many hours do I have left')
    await page.getByRole('button', { name: 'Ask', exact: true }).click()
    await expect(page.getByText(/You have .+ approved\. You need .+ more to reach your goal/)).toBeVisible()
    await page.getByRole('textbox', { name: 'Ask a question' }).fill('What shifts are on Saturday')
    await page.getByRole('button', { name: 'Ask', exact: true }).click()
    await expect(page.getByText(/on Saturday, |planned for Saturday, /)).toBeVisible()
  } finally {
    await app.close()
  }
})
