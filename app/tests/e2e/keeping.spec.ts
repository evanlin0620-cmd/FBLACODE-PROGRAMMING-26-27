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
