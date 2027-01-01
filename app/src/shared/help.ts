/**
 * The Help assistant: answers typed questions from an offline list of topics.
 *
 * How it matches: each topic has a list of keywords. A keyword of several words ("cannot come") counts when
 * all of its words are in the question, in any order. A topic scores each word of its found keywords once, and a
 * word that fewer topics use is worth more: "spreadsheet" says more than "hours". A word shared with the topic's own
 * question adds half a point to settle ties.
 * Before comparing, words are cut to a base form ("cancelled" -> "cancel"), words that mean the same here are made
 * one (SAME), and a misspelled word becomes the closest word we know. No internet needed.
 */
import { toStamp } from './time'
import type { Role } from './types'

export interface Faq {
  /** Unique within a role: a topic can have one version for volunteers and one for coordinators. */
  id: string
  /** The heading it sits under in the topic list. */
  group: string
  question: string
  answer: string
  /** Words this topic answers to. A word that means little alone ("weekday") goes in with a second one. */
  keywords: string[]
  roles: Role[]
  /** Page the answer talks about, so the UI can offer a "Take me there" button. */
  link?: string
}

export const FAQS: Faq[] = [
  // Volunteers
  {
    id: 'getting-started',
    group: 'Shifts',
    question: 'How do I use Turnout?',
    answer:
      'First, open Find a shift and sign up for a shift. After you do the shift, send your hours in My hours. When the coordinator approves them, you can get a certificate.',
    keywords: ['use turnout', 'how use app', 'use app', 'how use this', 'how this work', 'what this app', 'where start', 'how start', 'do first', 'begin', 'beginner', 'guide', 'instruction'],
    roles: ['volunteer'],
    link: '/activities'
  },
  {
    id: 'what-is-shift',
    group: 'Shifts',
    question: 'What is a shift?',
    answer:
      'A shift is one time to volunteer: on one day, with a start time and an end time. Open Find a shift to see the shifts you can join.',
    keywords: ['what is shift', 'what mean shift', 'mean shift', 'explain shift', 'what is activity', 'what mean activity'],
    roles: ['volunteer'],
    link: '/activities'
  },
  {
    id: 'signup-shift',
    group: 'Shifts',
    question: 'How do I sign up for a shift?',
    answer:
      'Open Find a shift, choose a shift, and click Sign up, or pull its “Pull to sign up” tab down and let go. If the shift is full, you can click Join waitlist. Your shifts are then listed in My shifts, where you can also add them to your calendar.',
    keywords: ['signup', 'signup shift', 'sign shift', 'sign activity', 'shift', 'activity', 'find shift', 'find activity', 'available shift', 'want help', 'want volunteer', 'start volunteer', 'calendar', 'reserve', 'name down', 'take spot', 'take place', 'put name down', 'on list'],
    roles: ['volunteer'],
    link: '/activities'
  },
  {
    id: 'shifts-on-day',
    group: 'Shifts',
    question: 'What shifts are on a certain day?',
    answer:
      'Ask about a day of the week, today or tomorrow in the question box above, like “What shifts are on Saturday?”, and its shifts are listed here. For any other date, open Find a shift and click a day in the row of dates.',
    keywords: ['what shift weekday', 'which shift weekday', 'any shift weekday', 'shift weekday', 'activity weekday', 'open weekday', 'happen weekday', 'certain day', 'which day shift'],
    roles: ['volunteer'],
    link: '/activities'
  },
  {
    id: 'waitlist',
    group: 'Shifts',
    question: 'What is the waitlist?',
    answer:
      'When a shift is full, you can click Join waitlist to wait for a spot. If someone cancels, the first person in line gets the spot and a notification. Your number in line shows next to the shift, like #2.',
    keywords: ['waitlist', 'full', 'full shift', 'in line', 'number line', 'position', 'wait spot', 'next line', 'who next', 'still spot'],
    roles: ['volunteer']
  },
  {
    id: 'cancel-shift',
    group: 'Shifts',
    question: 'How do I cancel a shift I can’t go to?',
    answer:
      'Open My shifts and click Cancel sign-up next to the shift (or Leave waitlist, if you are waiting for a spot). You can do this any time before the shift starts. After it starts, tell the coordinator yourself.',
    keywords: ['happen not show', 'happen not come', 'miss shift', 'cancel', 'cancel shift', 'cancel activity', 'remove shift', 'cannot come', 'cannot go', 'cannot make', 'cannot attend', 'cannot work', 'cannot weekday', 'not come', 'not go', 'sick', 'sick weekday', 'doctor', 'emergency', 'change mind', 'change shift', 'cancel waitlist', 'busy', 'stop', 'name off', 'take off', 'off list', 'take list', 'came up', 'give spot', 'give up', 'cannot today', 'back out'],
    roles: ['volunteer'],
    link: '/shifts'
  },
  {
    id: 'shift-details',
    group: 'Shifts',
    question: 'Where do I go, and what do I wear or bring?',
    answer:
      'Open My shifts and click the name of the shift to see its day, time, place and what you will do. If it doesn’t say what to wear or bring, ask the coordinator. Turnout has no map or bus times, so look up the place before you go.',
    keywords: ['wear', 'what wear', 'what bring', 'need bring', 'bus', 'park', 'map', 'direction', 'place', 'where go', 'where shift', 'where activity', 'where come', 'go there', 'get there', 'time shift', 'time start', 'time activity', 'detail', 'drive there', 'how drive', 'what time shift'],
    roles: ['volunteer'],
    link: '/shifts'
  },
  {
    id: 'bring-someone',
    group: 'Shifts',
    question: 'Can I bring a friend or family?',
    answer:
      'Yes, but your sign-up holds only one spot, for you. Each other person needs their own account and must sign up for the same shift. Turnout has no age rules, so ask the coordinator before you bring a child.',
    keywords: ['friend', 'bring friend', 'friend come', 'friend help', 'bring someone', 'bring people', 'bring person', 'someone come', 'signup friend', 'together', 'how old', 'age', 'along', 'more people'],
    roles: ['volunteer']
  },
  {
    id: 'double-booking',
    group: 'Shifts',
    question: 'Why can’t I sign up for two shifts at once?',
    answer:
      'You can’t have two shifts at the same time, even on a waitlist. To change, open My shifts, cancel the first one, then sign up for the other.',
    keywords: ['overlap', 'conflict', 'double', 'two shift', 'two activity', 'same time', 'cannot signup', 'not signup', 'same weekday', 'cannot same', 'both', 'at once'],
    roles: ['volunteer'],
    link: '/shifts'
  },
  {
    id: 'recommendations',
    group: 'Shifts',
    question: 'How are shifts suggested to me?',
    answer:
      'Turnout suggests shifts that fit your skills, the times you are free and the types you like. To get better suggestions, fill in My profile.',
    keywords: ['recommend', 'suggest', 'match', 'score', 'percent', 'suit', 'good for me', 'which shift', 'which activity', 'which spot', 'best shift'],
    roles: ['volunteer'],
    link: '/profile'
  },
  {
    id: 'log-hours',
    group: 'Hours and certificates',
    question: 'How do I log my volunteer hours?',
    answer:
      'After the shift ends, open My hours, pick the shift, type your hours, and click Send for approval. You don’t sign any paper in Turnout. Use quarter hours: a quarter hour is 15 minutes, so 2.25 is 2 hours 15 minutes and 2.5 is 2 hours 30 minutes.',
    keywords: ['hour', 'log', 'log hour', 'record hour', 'send hour', 'enter hour', 'sign hour', 'sign paper', 'timesheet', 'quarter', 'quarter hour', 'minute', 'finish shift', 'put hour', 'put time', 'enter time', 'time work', 'paper time', 'add hour', 'where write', 'submit hour', 'turn in hour'],
    roles: ['volunteer'],
    link: '/hours'
  },
  {
    id: 'hours-total',
    group: 'Hours and certificates',
    question: 'How many hours do I have now?',
    answer:
      'Open My hours. Your total of approved hours is at the top, with your goal. Hours marked Waiting are not in the total yet. You can change your goal in My profile.',
    keywords: ['how many hour', 'many hour', 'total', 'total hour', 'hour now', 'hour have', 'see hour', 'check hour', 'where hour', 'so far', 'hour far', 'altogether', 'graduate', 'reach goal', 'goal left', 'hour left', 'many hour left', 'more hour', 'many more hour', 'need hour', 'hour goal'],
    roles: ['volunteer'],
    link: '/hours'
  },
  {
    id: 'hours-pending',
    group: 'Hours and certificates',
    question: 'Why are my hours still pending?',
    answer:
      'Your hours count after a coordinator approves them, and how long that takes is up to the coordinator. You get a notification when they decide. If the hours say Sent back, read the reason in My hours and send them again. Hours that were approved can go back to waiting if the coordinator needs to check them again.',
    keywords: ['pending', 'pending hour', 'approve', 'approve hour', 'wait approve', 'long approve', 'wait hour', 'why hour', 'missing', 'missing hour', 'missing total', 'reject', 'reject hour', 'not count', 'hour not', 'cannot see hour', 'still wait', 'why wait', 'still say', 'hour yet', 'hour take'],
    roles: ['volunteer'],
    link: '/hours'
  },
  {
    id: 'change-hours',
    group: 'Hours and certificates',
    question: 'How do I change or take back hours I sent?',
    answer:
      'Open My hours. While the hours say Waiting, click Change next to them: type the right number and click Save changes, or click Take back to remove them. Once a coordinator has approved them, ask the coordinator to reopen them.',
    keywords: ['mistake', 'mistake hour', 'wrong hour', 'put wrong hour', 'change hour', 'take back', 'take back hour', 'cancel hour', 'delete hour', 'wrong number', 'too many hour', 'wrong shift hour'],
    roles: ['volunteer'],
    link: '/hours'
  },
  {
    id: 'longer-hours',
    group: 'Hours and certificates',
    question: 'What if I worked longer or shorter than the shift?',
    answer:
      'If you left early, type the hours you really worked. If you stayed longer, you can still log only as many hours as the shift lasted, because nobody can approve more than that. Tell the coordinator in the Note box, so they can plan a longer shift next time.',
    keywords: ['longer', 'work longer', 'longer shift', 'stay longer', 'stay late', 'extra hour', 'extra time', 'overtime', 'over time', 'shorter', 'left early', 'leave early', 'more than shift', 'work more', 'work less', 'late finish'],
    roles: ['volunteer'],
    link: '/hours'
  },
  {
    id: 'certificate',
    group: 'Hours and certificates',
    question: 'How do I get or print my certificate?',
    answer:
      'Open My hours, click Get my certificate, then Create certificate. Click Save as PDF to keep it; to print it, open that file and print from there. You need at least one approved shift first.',
    keywords: ['certificate', 'get certificate', 'print', 'print certificate', 'pdf', 'download', 'proof', 'proof hour', 'school', 'court', 'paper school', 'paper court', 'letter school', 'letter hour', 'prove', 'evidence', 'employer', 'official letter'],
    roles: ['volunteer'],
    link: '/certificate'
  },
  {
    id: 'outside-free-times',
    group: 'Shifts',
    question: 'Can I sign up outside my usual free times?',
    answer:
      'Yes. Your free times only decide which shifts are suggested to you. You can join any open shift, unless it is at the same time as one you already have.',
    keywords: ['outside free time', 'outside usual', 'outside time', 'outside availability', 'not free', 'usual time', 'different day', 'other day'],
    roles: ['volunteer'],
    link: '/activities'
  },
  {
    id: 'profile',
    group: 'Your account',
    question: 'How do I add my skills, languages and free times?',
    answer:
      'Click your name at the bottom left, open My profile, choose your skills, click Add time for each day you are free, and click Save profile. For Spanish, choose “Spanish translator”; write any other language in Short bio. Turnout itself is only in English.',
    keywords: ['profile', 'skill', 'availability', 'available', 'available weekday', 'schedule', 'free time', 'free weekday', 'when free', 'help weekday', 'want weekday', 'work weekday', 'only weekday', 'language', 'interest', 'bio', 'goal', 'tell weekday', 'change weekday', 'good at', 'experience'],
    roles: ['volunteer'],
    link: '/profile'
  },
  {
    id: 'change-name',
    group: 'Your account',
    question: 'How do I change my name, phone or email?',
    answer:
      'Click your name at the bottom left, open My profile, change your name or phone, and click Save profile. To change your email, open My account in the same menu. If the name is another person’s, click Log out in the same menu and sign in as yourself.',
    keywords: ['name', 'change name', 'wrong name', 'name not', 'not me', 'spell', 'spell name', 'change phone', 'change phone number', 'wrong phone', 'change email', 'wrong email', 'new email', 'married', 'last name', 'name different'],
    roles: ['volunteer'],
    link: '/profile'
  },
  {
    id: 'password',
    group: 'Your account',
    question: 'I forgot my password. Can I change it?',
    answer:
      'If you forgot it, ask a coordinator: they can set a new one for you on this computer. If you know it and want another, click your name at the bottom left, then My account. A password needs at least 8 characters, with a letter and a number.',
    keywords: ['password', 'forgot password', 'change password', 'login', 'cannot login', 'forgot login', 'reset password'],
    roles: ['volunteer'],
    link: '/account'
  },
  {
    id: 'create-account',
    group: 'Your account',
    question: 'How do I log out or make a new account?',
    answer:
      'If you see your name at the bottom left, you already have an account. To make another one, click that name, then Log out, then Create an account on the sign-in screen. Accounts can’t be deleted in Turnout; a person who stops can cancel their shifts and log out.',
    keywords: ['account', 'create account', 'signup account', 'other account', 'own account', 'own login', 'logout', 'switch user', 'switch person', 'delete account', 'close account', 'delete volunteer', 'delete person', 'another name'],
    roles: ['volunteer', 'admin']
  },
  {
    id: 'cost',
    group: 'Using Turnout',
    question: 'Is it free, or do I pay?',
    answer:
      'It is free. Turnout never asks you for money or a bank card, not for your account, a shift or your certificate. The shifts are volunteer work, so you are not paid.',
    keywords: ['free', 'is free', 'pay', 'free pay', 'charge'],
    roles: ['volunteer']
  },
  {
    id: 'contact',
    group: 'Using Turnout',
    question: 'Who is the coordinator, and how do I contact them?',
    answer:
      'The coordinator is the person who plans the shifts and approves your hours. If they have given a phone number or email, it is at the top of this page, under the question box. If nothing is there, ask at the place where you volunteer. When you send hours, you can also write to the coordinator in the Note box.',
    keywords: ['coordinator', 'who coordinator', 'name coordinator', 'talk coordinator', 'ask coordinator', 'phone', 'phone number', 'phone office', 'office', 'contact', 'talk person', 'talk someone', 'who charge', 'who ask', 'late', 'question', 'who run'],
    roles: ['volunteer']
  },
  {
    id: 'notifications',
    group: 'Using Turnout',
    question: 'Where are my messages and notifications?',
    answer:
      'Open Notifications in the menu on the left. It shows your sign-ups, waitlist news, approved hours, and reminders for shifts in the next 7 days. Turnout doesn’t send real email, so look here, not in your email inbox.',
    keywords: ['notification', 'email', 'remind', 'confirm', 'confirm shift', 'confirmation', 'turn on', 'turn off', 'know if', 'tell when'],
    roles: ['volunteer'],
    link: '/notifications'
  },

  {
    id: 'privacy',
    group: 'Using Turnout',
    question: 'Is my information private?',
    answer:
      'Turnout works without the internet, so what you type stays on this computer and is not sent anywhere. Coordinators can see your profile, shifts and hours. Other volunteers can’t: they only see how many people signed up, never names. Log out when you share the computer.',
    keywords: ['private', 'privacy', 'data', 'my data', 'data private', 'information private', 'who see', 'who see my', 'other see', 'secure', 'data safe', 'information safe', 'share data', 'share information', 'internet', 'online'],
    roles: ['volunteer']
  },

  // Coordinators ("admin" in the code, always "coordinator" in Help)
  {
    id: 'getting-started',
    group: 'Shifts',
    question: 'How do I use Turnout?',
    answer:
      'First, open Shifts and click New shift, so volunteers can sign up. After the shift, approve their hours in Hours to check. Reports shows the totals.',
    keywords: ['use turnout', 'how use app', 'use app', 'how use this', 'how this work', 'what this app', 'where start', 'how start', 'do first', 'begin', 'beginner', 'guide', 'instruction'],
    roles: ['admin'],
    link: '/admin/activities'
  },
  {
    id: 'admin-create-activity',
    group: 'Shifts',
    question: 'How do I create or edit a shift?',
    answer:
      'Open Shifts and click New shift. Fill in the name, type, place, date, times and number of volunteers, then save it. To change a shift later, click its row in the list.',
    keywords: ['activity', 'create activity', 'change activity', 'shift', 'create shift', 'change shift', 'put activity', 'setup activity', 'publish', 'post', 'post activity', 'schedule', 'repeat', 'activity again', 'every week', 'hold activity'],
    roles: ['admin'],
    link: '/admin/activities'
  },
  {
    id: 'shifts-on-day',
    group: 'Shifts',
    question: 'What shifts are on a certain day?',
    answer:
      'Ask about a day of the week, today or tomorrow in the question box above, like “What shifts are on Saturday?”, and its shifts are listed here. For any other date, open Shifts: it shows every day on a calendar.',
    keywords: ['what shift weekday', 'which shift weekday', 'any shift weekday', 'happen weekday', 'certain day', 'which day shift'],
    roles: ['admin'],
    link: '/admin/activities'
  },
  {
    id: 'admin-delete',
    group: 'Shifts',
    question: 'Why can’t I delete a shift?',
    answer:
      'Once volunteers log hours for a shift, it can’t be deleted, because that would erase their hours. Open Shifts, click its row, and click Cancel shift instead. Everyone signed up is told either way.',
    keywords: ['delete', 'delete activity', 'delete shift', 'cannot delete', 'cancel', 'cancel activity', 'cancel shift', 'called off', 'take off', 'off list', 'twice', 'duplicate', 'extra', 'created mistake'],
    roles: ['admin'],
    link: '/admin/activities'
  },
  {
    id: 'waitlist',
    group: 'Shifts',
    question: 'How does the waitlist work?',
    answer:
      'When a shift is full, volunteers can join its waitlist. If someone cancels, the first person in line gets the spot and a notification. To see who is waiting, open Shifts and click the shift.',
    keywords: ['waitlist', 'full', 'full shift', 'in line', 'position', 'wait spot', 'spot', 'who spot', 'next line', 'who next', 'cancel spot'],
    roles: ['admin'],
    link: '/admin/activities'
  },
  {
    id: 'admin-add-volunteers',
    group: 'People',
    question: 'How do I add a volunteer?',
    answer:
      'Open Volunteers and click Add volunteer. Type their name, email and a temporary password, then tell them the password in person. They can also make their own account: log out, and they click Create an account on the sign-in screen. To ask someone to join a shift, open the shift and click Invite next to their name.',
    keywords: ['create volunteer', 'signup volunteer', 'invite', 'invite volunteer', 'volunteer account', 'create people', 'create person', 'invite people', 'invite shift', 'join', 'new people', 'people join', 'onboard'],
    roles: ['admin'],
    link: '/admin/volunteers'
  },
  {
    id: 'admin-contact',
    group: 'People',
    question: 'How do volunteers reach me if they are late?',
    answer:
      'Click your name at the bottom left, then Settings. Under Coordinator contact, type a name with a phone number or an email, and click Save contact. Every volunteer then sees it in Turnout. Leave it empty to show nothing.',
    keywords: ['reach', 'volunteer reach', 'coordinator contact', 'contact me', 'contact detail', 'my phone', 'phone number', 'change phone', 'change contact', 'late', 'volunteer late', 'call me', 'call coordinator'],
    roles: ['admin'],
    link: '/admin/settings'
  },
  {
    id: 'admin-find-volunteer',
    group: 'People',
    question: 'How do I find a volunteer with a certain skill?',
    answer:
      'Open Volunteers and type a name, email or skill (like “Spanish”), or choose a skill from the list. Click a name to see their phone, email, free times and hours.',
    keywords: ['volunteer', 'find', 'find volunteer', 'find person', 'skill', 'language', 'contact volunteer', 'phone', 'phone volunteer', 'email volunteer', 'hour volunteer', 'look up', 'record', 'who free', 'who available', 'first name', 'find name'],
    roles: ['admin'],
    link: '/admin/volunteers'
  },
  {
    id: 'admin-count',
    group: 'People',
    question: 'How many volunteers do I have?',
    answer:
      'Open Volunteers: the number is at the top of the page. To see how many people gave hours in a certain time, open Reports and choose the dates.',
    keywords: ['many volunteer', 'many person', 'number volunteer', 'total volunteer', 'count volunteer'],
    roles: ['admin'],
    link: '/admin/volunteers'
  },
  {
    id: 'admin-add-coordinator',
    group: 'People',
    question: 'How do I add another coordinator?',
    answer:
      'Click your name at the bottom left, then Settings. Under Add a coordinator, type their name, email and a password, and click Add coordinator. Tell them the password; they can change it in My account.',
    keywords: ['coordinator', 'create coordinator', 'coordinator account', 'other coordinator', 'invite coordinator', 'access', 'same access', 'permission', 'help run', 'promote'],
    roles: ['admin'],
    link: '/admin/settings'
  },
  {
    id: 'admin-approve',
    group: 'Hours and reports',
    question: 'How do I approve or reject hours?',
    answer:
      'Open Hours to check. Check each entry, then click Approve, or click Send back and write a reason. To take back an approval, choose Approved, click Reopen and write a reason. The volunteer sees it in Notifications.',
    keywords: ['approve', 'approve hour', 'reject', 'reject hour', 'send back', 'hour', 'review', 'pending', 'pending hour', 'ok hour', 'submit hour', 'submit time', 'correct hour', 'wrong hour', 'wait', 'undo approve', 'reopen', 'reopen hour', 'mistake'],
    roles: ['admin'],
    link: '/admin/approvals'
  },
  {
    id: 'admin-log-hours',
    group: 'Hours and reports',
    question: 'How do volunteers log their hours?',
    answer:
      'Volunteers log their own hours: after a shift ends, they open My hours, pick the shift and click Send for approval. You can’t log hours for them. What they send waits in Hours to check until you approve it or send it back.',
    keywords: ['log hour', 'volunteer log', 'enter hour', 'add hour', 'put hour', 'record hour'],
    roles: ['admin'],
    link: '/admin/approvals'
  },
  {
    id: 'admin-report',
    group: 'Hours and reports',
    question: 'How do I make a report?',
    answer:
      'Open Reports. Choose the dates, type or volunteer, then click Export CSV (for a spreadsheet) or Save as PDF (to print or share). Only approved hours are counted.',
    keywords: ['report', 'export', 'csv', 'pdf', 'print', 'summary', 'spreadsheet', 'total hour', 'many hour', 'month', 'month hour', 'board', 'grant', 'how many hour', 'total', 'statistic', 'share hour'],
    roles: ['admin'],
    link: '/admin/reports'
  },
  {
    id: 'admin-verify',
    group: 'Hours and reports',
    question: 'How do I make a certificate, or check that one is real?',
    answer:
      'To make one, open Volunteers, click the person’s name, and click Issue certificate, then Save as PDF. To check one, open Reports, type its code (like ABCD-1234) under Verify a certificate, and click Verify.',
    keywords: ['certificate', 'create certificate', 'print certificate', 'verify', 'verify certificate', 'code', 'real certificate', 'fake', 'issue certificate'],
    roles: ['admin'],
    link: '/admin/reports'
  },
  {
    id: 'notifications',
    group: 'Using Turnout',
    question: 'Where are the messages to volunteers?',
    answer:
      'Click your name at the bottom left, then Sent messages. It shows every message as the volunteer sees it. Turnout doesn’t send real email: volunteers read these in Notifications when they sign in.',
    keywords: ['email', 'send email', 'sent', 'sent email', 'outbox', 'notification', 'remind', 'when signup', 'know signup', 'turn on', 'turn off'],
    roles: ['admin'],
    link: '/admin/outbox'
  },
  {
    id: 'own-organization',
    group: 'Using Turnout',
    question: 'How do I set up my own organization?',
    answer:
      'If you are using the example, log out and click Set up your own organization on the sign-in screen; this deletes all the example data. If it is already your organization, there is nothing to set up. You can change its name in Settings.',
    keywords: ['organization', 'setup', 'setup organization', 'create organization', 'change organization', 'name organization', 'example', 'demo', 'delete example', 'delete demo', 'start over'],
    roles: ['admin'],
    link: '/admin/settings'
  },
  {
    id: 'admin-backup',
    group: 'Using Turnout',
    question: 'How do I save a backup?',
    answer:
      'Click your name at the bottom left, then Settings. Under Backup, click Save a backup and choose where to keep the file, like a USB drive. The file holds everyone’s details, so keep it somewhere safe and private. Save a new one often: a backup only has what was in Turnout that day.',
    keywords: ['backup', 'save backup', 'create backup', 'backup everything', 'save data', 'save everything', 'copy data', 'usb', 'computer break', 'safe copy', 'lose data', 'export everything'],
    roles: ['admin'],
    link: '/admin/settings'
  },
  {
    id: 'privacy',
    group: 'Using Turnout',
    question: 'Is our information private?',
    answer:
      'Turnout works without the internet: everything stays on this computer and is not sent anywhere. Only coordinators see people’s details; volunteers never see each other’s names. Passwords are stored scrambled, so nobody can read them. A backup or an exported report holds people’s details, so keep those files somewhere safe.',
    keywords: ['private', 'privacy', 'data', 'data private', 'information private', 'who see', 'secure', 'security', 'data safe', 'information safe', 'internet', 'online', 'cloud'],
    roles: ['admin']
  },
  {
    id: 'admin-restore',
    group: 'Using Turnout',
    question: 'How do I restore a backup or move to a new computer?',
    answer:
      'On a new computer, open Turnout and click Restore a backup on the first screen. On this one, click your name at the bottom left, then Settings, then Restore a backup. You see what is in the file before you say yes. It replaces everything in Turnout and logs everyone out, but a copy of what was there is kept first.',
    keywords: ['restore', 'restore backup', 'restore data', 'new computer', 'other computer', 'move computer', 'move', 'transfer', 'laptop', 'bring back', 'recover', 'lost data', 'lost everything', 'open backup'],
    roles: ['admin'],
    link: '/admin/settings'
  },
  {
    id: 'change-name',
    group: 'Your account',
    question: 'Can I change my name or email?',
    answer:
      'Yes. Click your name at the bottom left, open My account, change your name or email, type your current password and click Save changes.',
    keywords: ['name', 'change name', 'wrong name', 'spell', 'spell name', 'change email', 'wrong email', 'change profile'],
    roles: ['admin'],
    link: '/account'
  },
  {
    id: 'password',
    group: 'Your account',
    question: 'Can I change or reset a password?',
    answer:
      'To change yours, click your name at the bottom left, then My account. If a volunteer forgot theirs, open Volunteers, click their name, then click Reset password under Profile. Nobody can reset a coordinator’s password, so keep yours safe.',
    keywords: ['password', 'forgot password', 'change password', 'login', 'cannot login', 'forgot login', 'reset password', 'reset volunteer password'],
    roles: ['admin'],
    link: '/account'
  },

  // Everyone
  {
    id: 'text-size',
    group: 'Using Turnout',
    question: 'How do I make the letters bigger?',
    answer:
      'Hold the Ctrl key (Command on a Mac) and press + to make everything bigger. Ctrl and - makes it smaller, and Ctrl and 0 makes it normal again. For a darker or lighter screen, click your name at the bottom left, then Theme.',
    keywords: ['bigger', 'text', 'text bigger', 'screen bigger', 'cannot see', 'cannot read', 'not see', 'hard see', 'hard read', 'eye', 'zoom', 'theme', 'dark', 'bright', 'hard to see'],
    roles: ['volunteer', 'admin']
  },
  {
    id: 'keyboard',
    group: 'Using Turnout',
    question: 'Can I use the keyboard instead of the mouse?',
    answer:
      'Yes. Press Tab to move to the next item and Enter to click it. Press / to jump to the search box, ? to open Help, and Esc to close a window or menu.',
    keywords: ['keyboard', 'shortcut', 'mouse', 'key'],
    roles: ['volunteer', 'admin']
  }
]

/** Words that mean the same thing here, listed under the one the keywords use. */
const SAME: Record<string, string> = {
  signup: 'register enroll join',
  logout: 'exit',
  cancel: 'quit unregister withdraw drop leave skip',
  cannot: 'cant couldnt unable wont',
  not: 'dont doesnt didnt isnt arent wasnt never',
  delete: 'remove erase',
  change: 'edit update fix correct modify reset',
  create: 'make new add',
  other: 'another second',
  reserve: 'grab book claim',
  spot: 'slot opening',
  overlap: 'conflict clash',
  volunteer: 'helper',
  month: 'annual',
  forgot: 'forget forgotten lost remember',
  friend:
    'family son daughter child children kid wife husband mother father mom dad brother sister cousin neighbor grandson granddaughter grandchild grandchildren grandmother grandfather',
  weekday: 'monday tuesday wednesday thursday friday saturday sunday weekend morning afternoon evening today tomorrow',
  sick: 'ill hospital flu fever injured hurt',
  wear: 'outfit clothes clothing shoes dress shirt pants gloves uniform',
  place: 'address location building',
  bus: 'car ride train taxi',
  hour: 'hr hrs',
  approve: 'approval accept',
  certificate: 'cert diploma',
  pay: 'paid cost price money fee dollar',
  minute: 'min',
  phone: 'telephone call',
  coordinator: 'admin administrator manager boss supervisor staff assistant',
  language: 'speak spanish vietnamese chinese korean arabic french russian portuguese translator translate',
  bigger: 'big larger large small smaller tiny size',
  text: 'letter font word',
  see: 'view',
  notification: 'message inbox alert',
  password: 'pw passcode',
  organization: 'nonprofit charity organisation org',
  activity: 'event job drive cleanup picnic pantry kitchen shelter party fundraiser',
  find: 'search look',
  verify: 'validate genuine',
  spreadsheet: 'excel'
}

/** Short words people write as they sound; a longer one is fixed by fixSpelling. */
const SOUNDS: Record<string, string> = {
  ours: 'hours',
  meny: 'many',
  wat: 'what',
  wher: 'where',
  wer: 'where',
  were: 'where',
  shoud: 'should',
  ware: 'wear',
  hav: 'have',
  sik: 'sick',
  ad: 'add',
  rong: 'wrong',
  reed: 'read',
  coms: 'come',
  sine: 'sign',
  sing: 'sign'
}

/** Words that say nothing about the topic. They still count inside a keyword of several words ("go there"). */
const FILLER =
  'a an the i my me mine own do does did how what why where when which who is are am was were be been to for of on in at by it its and or but if so ' +
  'get got give have has had need want can could will would should must please help tell show know say put let use using with from about there here this ' +
  'that these those you your we our us they them their he she him her go going come some any all more much many very just now then still yet thing way ' +
  'someone something mean turnout app program not no yes ok hello hi thank thanks better wrong long time day work ' +
  'up down off out in again already still every each same us let'

/** Cuts a word to a base form, the same way for keywords and questions, so it need not be a real word. */
function stem(word: string): string {
  let w = word
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed)$/, '')
  if (cut !== w && cut.length >= 3) w = cut
  w = w.replace(/([^aeious])\1$/, '$1') // cancelled, dropping; also "spell", which only has to match itself
  return w.length > 4 && w.endsWith('e') ? w.slice(0, -1) : w
}

const CANON = new Map(
  Object.entries(SAME).flatMap(([word, others]) => others.split(' ').map((o) => [stem(o), stem(word)] as const))
)

/** Lower case, no apostrophes, and the two-word forms that need to stay together. */
function rawWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’'](ll|re|ve|m|d|s)\b/g, '')
    .replace(/[’']/g, '')
    .replace(/[a-z]+/g, (w) => (Object.hasOwn(SOUNDS, w) ? SOUNDS[w]! : w))
    .replace(/\bcan not\b/g, 'cannot')
    .replace(/\bsign(s|ed|ing)?([\s-]+(me|us|him|her|them))?[\s-]+up\b/g, 'signup')
    .replace(/\b(log|sign)(ed|ing)?[\s-]+(out|off)\b/g, 'logout')
    .replace(/\b(log|sign)(ed|ing)?[\s-]+in\b/g, 'login')
    .replace(/\bwait(ing)?[\s-]+list/g, 'waitlist')
    .replace(/\bset(ting)?[\s-]+up\b/g, 'setup')
    .replace(/\bback(ing)?[\s-]+up\b/g, 'backup')
    .replace(/\be-mail/g, 'email')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

const canon = (stemmed: string): string => CANON.get(stemmed) ?? stemmed
const baseForms = (text: string): string[] => rawWords(text).map((w) => canon(stem(w)))
const filler = new Set(baseForms(FILLER))

/** What each topic is compared on, worked out once. */
const INDEX = FAQS.map((faq) => ({
  faq,
  keys: faq.keywords.map(baseForms),
  title: new Set(baseForms(faq.question).filter((w) => !filler.has(w)))
}))

/** What a word is worth for each role: 1 for a filler word, up to about 5 for a word only one topic uses. */
function weigh(role: Role): (word: string) => number {
  const topics = INDEX.filter((t) => t.faq.roles.includes(role)).map((t) => new Set(t.keys.flat()))
  return (word) => (filler.has(word) ? 1 : 1 + Math.log2(topics.length / topics.filter((t) => t.has(word)).length))
}
const WORTH: Record<Role, (word: string) => number> = { volunteer: weigh('volunteer'), admin: weigh('admin') }

/** The words a misspelling may become. */
const TARGETS = [...new Set([...INDEX.flatMap((t) => t.keys.flat()), ...CANON.keys()])].filter((w) => w.length >= 4)
/** Every word that is already fine as it is. */
const KNOWN = new Set([...TARGETS, ...[FILLER, ...FAQS.map((f) => `${f.question} ${f.answer}`)].flatMap(rawWords).map(stem)])

/** How many letters to add, drop, change or swap with a neighbor to turn `a` into `b`. */
function typos(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j))
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i]![0] = i
      const same = a[i - 1] === b[j - 1] ? 0 : 1
      let n = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + same)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n = Math.min(n, d[i - 2]![j - 2]! + 1)
      d[i]![j] = n
    }
  return d[a.length]![b.length]!
}

const consonants = (word: string): string => word.replace(/[aeiou]/g, '')

/**
 * Fixes a misspelled word. The shorter the word, the easier it is to turn into another real word, so: 4 letters may
 * only miss a vowel ("evnt"), 5 to 7 may have one mistake after the first letter, longer words two mistakes anywhere.
 */
function fixSpelling(word: string): string {
  const w = stem(word)
  if (w.length < 4 || KNOWN.has(w)) return w
  const allowed = word.length >= 8 ? 2 : 1
  let best = w
  let fewest = allowed + 1
  for (const t of TARGETS) {
    if (Math.abs(t.length - w.length) > allowed || (allowed === 1 && t[0] !== w[0])) continue
    if (w.length === 4 && (t.length !== 5 || consonants(t) !== consonants(w))) continue
    const n = typos(w, t)
    if (n < fewest) [best, fewest] = [t, n]
  }
  return best
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
/** The days a question names ("saturday", "tomorrow", "the weekend"), soonest first, each the next one with today included. All are "YYYY-MM-DD". */
export function daysAsked(question: string, today: string): string[] {
  const now = new Date(`${today}T00:00`).getDay()
  const until = (day: number): number => (day - now + 7) % 7
  const ahead = rawWords(question).map(fixSpelling).flatMap((w, i, all) => {
    if (w === 'today' || w === 'tonight') return 0
    if (w === 'tomorrow') return 1
    if (w === 'weekend') return now === 0 ? 0 : [until(6), until(6) + 1]
    const day = DAYS.indexOf(w)
    // On a Saturday, "next Saturday" isn't today.
    return day < 0 ? [] : until(day) || (all[i - 1] === 'next' ? 7 : 0)
  })
  return [...new Set(ahead)].sort((a, b) => a - b).map((n) => {
    const d = new Date(`${today}T00:00`)
    d.setDate(d.getDate() + n)
    return toStamp(d).slice(0, 10)
  })
}

/** About what one word that few topics use is worth. */
const CLEAR_SIGN = 3

export interface HelpResult {
  faqs: Faq[]
  /** False when the first answer is only a guess: it misses half of what was asked, or another topic fits as well. */
  sure: boolean
}

/** The topics that best answer the question for this role, best first, and whether the first one is a safe answer. */
export function search(question: string, role: Role, limit = 3): HelpResult {
  const words = new Set(rawWords(question).map((w) => canon(fixSpelling(w))))
  const content = [...words].filter((w) => !filler.has(w))
  const hits = INDEX.filter((t) => t.faq.roles.includes(role))
    .map(({ faq, keys, title }) => {
      const found = new Set(keys.filter((k) => k.every((w) => words.has(w))).flat())
      const shared = content.filter((w) => title.has(w))
      const used = new Set([...found, ...shared])
      return {
        faq,
        found: found.size,
        counts: found.has('many'),
        score: [...found].reduce((sum, w) => sum + WORTH[role](w), 0) + shared.length / 2,
        // How much of the question this topic explains.
        covers: content.length ? content.filter((w) => used.has(w)).length / content.length : 1
      }
    })
    // One everyday word in a long question is no answer; a guess needs a clearer sign.
    .filter((h) => h.found > 0 && (h.covers >= 0.3 || h.score >= CLEAR_SIGN))
    .sort((a, b) => b.score - a.score)
  const [first, second] = hits
  // "How many" is filler to most topics, but one that isn't about a number can't be the sure answer to it.
  const missesCount = words.has('many') && !first?.counts
  return {
    faqs: hits.slice(0, limit).map((h) => h.faq),
    sure: first !== undefined && !missesCount && first.covers > 0.5 && first.score > (second?.score ?? 0)
  }
}

/** Returns up to `limit` topics that best answer the question for this role. */
export function answer(question: string, role: Role, limit = 3): Faq[] {
  return search(question, role, limit).faqs
}
