/** The Help assistant: real questions from beginners, spelling mistakes, and questions it must not answer. */
import { describe, expect, it } from 'vitest'
import { answer, daysAsked, FAQS, search } from '../../src/shared/help'
import type { Role } from '../../src/shared/types'

const ROLES: Role[] = ['volunteer', 'admin']

const VOLUNTEER: [question: string, id: string][] = [
  // Asked by a 67-year-old beginner with little English, word for word
  ['how i make my own account', 'create-account'],
  ['how i sign paper for hours', 'log-hours'],
  ['what mean shift', 'what-is-shift'],
  ['is it free or i pay', 'cost'],
  ['how do i change password', 'password'],
  ['forgot pasword', 'password'],
  ['can my grandson come', 'bring-someone'],
  ['where is my sertificate', 'certificate'],
  ['i cannot come saturday', 'cancel-shift'],
  ['this name is not me', 'change-name'],
  ['how to put I speak vietnamese', 'profile'],
  ['i want help in the morning monday to friday', 'profile'],
  ['Can I sign up outside my usual free times?', 'outside-free-times'],
  ['who is coordinator', 'contact'],
  ['phone number of office', 'contact'],
  ['what clothes i wear', 'shift-details'],
  ['bus how to go there', 'shift-details'],
  ['change my name wrong spelling', 'change-name'],
  ['i am sick tomorrow', 'cancel-shift'],
  ['letter bigger i cannot see', 'text-size'],
  ['how long i wait for approve', 'hours-pending'],
  ['how many hour i have now', 'hours-total'],
  ['how to print my certificate', 'certificate'],
  ['what is quarter hour', 'log-hours'],
  ['what is waitlist', 'waitlist'],
  ['why my hours is pending', 'hours-pending'],
  // From other testers
  ['how do i change my email address', 'change-name'],
  ['i cant come on tuesday anymore', 'cancel-shift'],
  ['keyboard', 'keyboard'],
  // Longer sentences, everyday words and words spelled as they sound
  ['Something came up at work. How do I take my name off Thursday’s list?', 'cancel-shift'],
  ['how meny hours do i hav so far', 'hours-total'],
  ['my hours so far', 'hours-total'],
  ['wat shoud i ware', 'shift-details'],
  ['wer do i turn shift alerts on', 'notifications'],
  ['how to use this app', 'getting-started'],
  ['delete my account', 'create-account'],
  ['need my own login', 'create-account'],
  ['i am late', 'contact'],
  // Asked by the judges of 2026-12-30
  ['What shifts are on Saturday', 'shifts-on-day'],
  ['any shifts tomorrow?', 'shifts-on-day'],
  ['I worked longer than the shift', 'longer-hours'],
  ['i stayed late, can i log extra hours', 'longer-hours'],
  ['Is my data private', 'privacy'],
  ['who can see my information', 'privacy'],
  ['What happens if I don’t show up?', 'cancel-shift'],
  ['How many hours do I have left', 'hours-total'],
  ['how many more hours do i need', 'hours-total'],
  ['i put the wrong hours', 'change-hours'],
  ['how do i take back my hours', 'change-hours'],
  // The links on the page itself
  ['cancel a shift', 'cancel-shift'],
  ['how does the waitlist work', 'waitlist'],
  ['get a certificate', 'certificate']
]

const COORDINATOR: [question: string, id: string][] = [
  ['how do I add another coordinator', 'admin-add-coordinator'],
  ['how do I add a volunteer', 'admin-add-volunteers'],
  ['how do volunteers reach me', 'admin-contact'],
  ['how do i back up everything', 'admin-backup'],
  ['save a backup', 'admin-backup'],
  ['we got a new computer', 'admin-restore'],
  ['how do i restore a backup', 'admin-restore'],
  ['make the text bigger', 'text-size'],
  ['how do i set up my own organization', 'own-organization'],
  ['how do i ad a new evnt', 'admin-create-activity'],
  ['The picnic was called off. How do I take it off the list?', 'admin-delete'],
  ['How do I export last month’s volunteer hours for our board meeting?', 'admin-report'],
  ['what shifts are on saturday', 'shifts-on-day'],
  ['is our data private', 'privacy'],
  ['How many volunteers do I have?', 'admin-count'],
  ['number of volunteers', 'admin-count'],
  ['how do I log my hours?', 'admin-log-hours'],
  ['can I log hours for a volunteer', 'admin-log-hours'],
  ['how do I approve hours', 'admin-approve'],
  ['cancel the Saturday shift', 'admin-delete'],
  ['edit a shift on Saturday', 'admin-create-activity'],
  // The links on the page itself
  ['find a Spanish translator', 'admin-find-volunteer'],
  ['why can’t I delete a shift', 'admin-delete'],
  ['why can’t I delete an activity', 'admin-delete'],
  ['export a report', 'admin-report']
]

/** The right topic comes first, shown as "Did you mean" because part of the question isn't understood or another topic is close. */
const GUESSES: [role: Role, question: string, id: string][] = [
  ['volunteer', 'Can I reserve a place at the Saturday food pantry from here?', 'signup-shift'],
  ['volunteer', 'were do i put the ours i workd', 'log-hours'],
  ['volunteer', 'how do I track my hours', 'log-hours'],
  ['admin', 'how do I store a backup', 'admin-backup'],
  ['volunteer', 'Where is the Saturday cleanup, and how do I get there?', 'shift-details'],
  ['admin', 'Can I remove the coat drive I created from the activity list?', 'admin-delete'],
  ['admin', 'Where do I approve the time people submitted after yesterday’s cleanup?', 'admin-approve'],
  ['admin', 'montly hours spreadsheet', 'admin-report']
]

describe('the day a question names', () => {
  it.each([
    ['What shifts are on Saturday', '2026-12-30', ['2027-01-02']],
    ['anything on wednesday?', '2026-12-30', ['2026-12-30']], // a Wednesday
    ['next wednesday', '2026-12-30', ['2027-01-06']],
    ['shifts tomorrow', '2026-12-30', ['2026-12-31']],
    ['shifts this weekend', '2026-12-30', ['2027-01-02', '2027-01-03']],
    ['shifts this weekend', '2027-01-03', ['2027-01-03']], // a Sunday
    ['sunday or saturday', '2026-12-30', ['2027-01-02', '2027-01-03']],
    ['shifts on saterday', '2026-12-30', ['2027-01-02']],
    ['what is a shift', '2026-12-30', []]
  ])('%s, on %s -> %s', (q, today, days) => expect(daysAsked(q, today)).toEqual(days))
})

describe('help search', () => {
  it.each(VOLUNTEER)('volunteer: %s -> %s', (q, id) => {
    const r = search(q, 'volunteer')
    expect([r.faqs[0]?.id, r.sure]).toEqual([id, true])
  })

  it.each(COORDINATOR)('coordinator: %s -> %s', (q, id) => {
    const r = search(q, 'admin')
    expect([r.faqs[0]?.id, r.sure]).toEqual([id, true])
  })

  it.each(GUESSES)('%s, as a guess: %s -> %s', (role, q, id) => {
    expect(answer(q, role)[0]?.id).toBe(id)
  })

  it.each(ROLES)('finds every %s topic first by its own question, and has each id once', (role) => {
    const mine = FAQS.filter((f) => f.roles.includes(role))
    for (const f of mine) expect(answer(f.question, role)[0]?.id, f.question).toBe(f.id)
    expect(new Set(mine.map((f) => f.id)).size).toBe(mine.length)
  })

  it.each([
    'asdf',
    'asdfghjkl',
    'qwzx plorb',
    'what is the weather today',
    'will it rain on saturday',
    'tell me a joke',
    'who is the president',
    'what time is it',
    'how do i cook rice',
    'play some music',
    '???',
    ''
  ])('has no answer for “%s”', (q) => {
    for (const role of ROLES) expect(search(q, role)).toEqual({ faqs: [], sure: false })
  })

  it('never gives a role the other role’s topics', () => {
    const questions = [...VOLUNTEER, ...COORDINATOR].map(([q]) => q).concat(FAQS.map((f) => f.question))
    for (const role of ROLES)
      for (const q of questions)
        expect(answer(q, role, FAQS.length).every((f) => f.roles.includes(role)), `${role}: ${q}`).toBe(true)
  })

  it('is never sure about a count it has no topic for', () => {
    expect(search('how many skills are there', 'admin').sure).toBe(false)
  })

  it('says it is not sure when it only understood part of the question', () => {
    const r = search('certificate for my dog wedding', 'volunteer')
    expect([r.faqs[0]?.id, r.sure]).toEqual(['certificate', false])
  })

  it.each(['whats the wifi password', 'How do I pay my water bill?', 'call my dentist for me'])('only guesses at “%s”', (q) => {
    expect(search(q, 'volunteer').sure).toBe(false)
  })

  it('fixes long misspelled words but leaves short ones alone', () => {
    expect(answer('certifcate', 'volunteer')[0]?.id).toBe('certificate')
    expect(answer('how to cancle shfit', 'volunteer')[0]?.id).toBe('cancel-shift')
    expect(answer('pat', 'volunteer')).toEqual([]) // one letter from "pay"
  })
})
