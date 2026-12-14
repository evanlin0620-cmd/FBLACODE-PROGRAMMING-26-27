// How a first-time volunteer walks each variant. Locators by role and name, the way a screen reader would see it.
export default {
  // A is built for the keyboard: number keys pick, Enter continues.
  A: async (t) => {
    const p = t.page
    await t.shot('start')
    await t.press('1'); await t.shot('why-picked'); await t.press('Enter')
    await t.press('1'); await t.press('Enter')
    await t.press('6'); await t.shot('days'); await t.press('Enter')
    await t.press('2'); await t.shot('goal'); await t.press('Enter')
    await t.shot('reveal')
    await t.press('1'); t.shiftChosen(); await t.press('Enter')
    await t.shot('reminder')
    await t.press('1'); await t.press('Enter')
    await t.fill(p.getByLabel('Name'), 'Jordan Rivera')
    await t.fill(p.getByLabel('Email'), 'jordan@example.com')
    await t.fill(p.getByLabel('Password'), 'Volunteer2026')
    await t.shot('account')
    await t.press('Enter')
  },
  B: async (t) => {
    const p = t.page
    await t.shot('start')
    await t.click(p.getByRole('button', { name: /^Hold my spot/ }).first())
    t.shiftChosen()
    await t.shot('held')
    await t.click(p.getByRole('group', { name: 'How will you get there?' }).getByRole('button').nth(2))
    await t.click(p.getByRole('group', { name: 'Bringing anyone?' }).getByRole('button').nth(1))
    await t.shot('plan')
    await t.click(p.getByRole('button', { name: 'Lock in my plan' }))
    await t.fill(p.getByLabel('Full name'), 'Jordan Rivera')
    await t.fill(p.getByLabel('Email'), 'jordan@example.com')
    await t.fill(p.getByLabel('Password', { exact: true }), 'Volunteer2026')
    await t.shot('account')
    await t.click(p.getByRole('button', { name: 'Save my spot' }))
    await t.shot('tune')
    await t.click(p.getByRole('button', { name: 'Skip for now' }))
  },
  C: async (t) => {
    const p = t.page
    await t.shot('start')
    await t.click(p.getByRole('group', { name: 'Why you’re volunteering' }).getByRole('button', { name: 'my school service hours' }))
    await t.click(p.getByRole('group', { name: 'Hours you need' }).getByRole('button', { name: '40 hours' }))
    await t.click(p.getByRole('group', { name: 'Hours a week' }).getByRole('button', { name: '2 h' }))
    await t.click(p.getByRole('group', { name: 'Days you’re free' }).getByRole('button', { name: 'Sat' }))
    t.shiftChosen()
    await t.shot('pace-and-day')
    await t.click(p.getByRole('group', { name: 'What you like doing' }).getByRole('button').first())
    await t.shot('pledge-filled')
    await t.fill(p.getByPlaceholder('Your full name'), 'Jordan Rivera')
    await t.fill(p.getByPlaceholder('Email'), 'jordan@example.com')
    await t.fill(p.getByPlaceholder(/Password/), 'Volunteer2026')
    await t.shot('signed')
    await t.click(p.getByRole('button', { name: /^Sign and hold my spot/ }))
  }
}
