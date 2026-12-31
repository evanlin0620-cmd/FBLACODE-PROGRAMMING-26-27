/**
 * OPT-IN ONLY (VITE_STRESS_TEST=1): the "Worst case" and "Empty" data modes for stress-testing screens.
 * Real API answers pass through here and get realistic worst-case values swapped in, so every
 * screen is tested through the same boundary real data uses. Values stay inside the limits in
 * shared/schemas.ts (names 80, titles 100, locations 200, notes 500, 10 skills per activity).
 */
export type DataMode = 'demo' | 'worst' | 'people' | 'one' | 'empty'

export function dataMode(): DataMode {
  const m = new URLSearchParams(location.search).get('data')
  return m === 'worst' || m === 'people' || m === 'one' || m === 'empty' ? m : 'demo'
}

const LONG_TITLE = 'Riverside Community Garden Spring Planting, Mulching & Raised-Bed Repair Day (All Ages)'
const LONG_PLACE = 'St. Bartholomew’s Episcopal Church Fellowship Hall, Lower Level Room 104 (enter from the Maple Avenue lot)'
const LONG_NAME = 'Aleksandra Wiśniewska-Kowalczyk'
const LONGEST_NAME = 'María Fernanda de los Ángeles Gutiérrez-Santamaría y Villanueva-Ortega'
const LONG_EMAIL = 'bartholomew.fitzgerald@northwind-industries-holdings.example.com'
const LONG_NOTE =
  'Stayed an extra 45 minutes to help the pantry manager re-shelve the canned goods delivery after the truck arrived late, then broke down all the cardboard boxes for recycling. The sign-in sheet was already collected when I left, so my end time is not on it — please ask Denise if you need to confirm.'
const TEN_SKILLS = [
  'American Sign Language (ASL) interpreter',
  'Spanish translator',
  'First aid / CPR',
  'Driving (licensed)',
  'Forklift certification',
  'Grant writing',
  'Photography',
  'Web designer',
  'Animal handling',
  'Event setup'
]

type Obj = Record<string, unknown>

/** Spreads different failures across the first rows (what's on screen), as real data does. */
function worst(o: Obj, i: number): Obj {
  if ('missingSkills' in o) return i % 2 ? { ...o, title: LONG_TITLE, capacity: 500, confirmed: 1, missingSkills: [] } : { ...o, title: LONG_TITLE, missingSkills: TEN_SKILLS }
  if ('capacity' in o && 'startAt' in o) {
    if (i % 4 === 0)
      return { ...o, title: LONG_TITLE, skills: TEN_SKILLS.map((name, id) => ({ id: 900 + id, name })), capacity: 1, confirmed: 1, waitlisted: 1284, myWaitlistPosition: o.mySignup === 'waitlisted' ? 1284 : o.myWaitlistPosition }
    if (i % 4 === 1) return { ...o, location: LONG_PLACE, capacity: 500, confirmed: 1 }
    if (i % 4 === 2) return { ...o, title: 'Run', location: 'Gym', skills: [], capacity: 1, confirmed: 0, waitlisted: 0 }
    return o
  }
  if ('volunteerName' in o) return { ...o, volunteerName: i % 2 ? LONGEST_NAME : LONG_NAME, activityTitle: i % 3 === 0 ? LONG_TITLE : o.activityTitle, note: i === 0 ? LONG_NOTE : o.note, hours: i === 1 ? 23.75 : o.hours }
  if ('fullName' in o && 'email' in o) return { ...o, fullName: i % 2 ? 'Jo' : LONGEST_NAME, email: LONG_EMAIL }
  if ('subject' in o && 'body' in o) return i === 0 ? { ...o, subject: `You’re on the waitlist: ${LONG_TITLE}`, recipientEmail: LONG_EMAIL } : o
  if ('reasons' in o && Array.isArray(o.reasons)) return { ...o, score: i === 0 ? 100 : 0, reasons: ['Uses your skills: American Sign Language (ASL) interpreter, Spanish translator, First aid / CPR', ...o.reasons] }
  if ('hourGoal' in o) return { ...o, approvedHours: 1284.25, hourGoal: 1000, pendingHours: 23.75, unread: 1284 }
  if ('totalApprovedHours' in o) return { ...o, totalApprovedHours: 12845.5, volunteerCount: 1, upcomingActivities: 1, openSpots: 12845, pendingApprovals: 1284 }
  if ('title' in o && 'hours' in o) return i === 0 ? { ...o, title: LONG_TITLE } : o
  return o
}

function walk(v: unknown, i: number, change = worst): unknown {
  if (Array.isArray(v)) return v.map((x, j) => walk(x, j, change))
  if (!v || typeof v !== 'object') return v
  return change(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, i, change)])), i)
}

/** Names, places and contacts real people have: other scripts, right-to-left, emoji, suffixes, one word, lowercase. */
const PEOPLE = [
  'نور الهدى عبد الرحمن',
  'Christopher Alexander Montgomery III',
  '🦊 Fox Hollis',
  'Jo',
  'Đặng Thị Ngọc Hân',
  '王秀英',
  'dana',
  'Seán O’Brien-Ó Súilleabháin',
  'María José de la Cruz y Fernández',
  'Bartholomew Featherstonehaugh-Cholmondeley'
]
const EMAILS = [LONG_EMAIL, 'a@b.test', 'first.last+volunteer-signups@sub.department.region.example.test']
const TITLES = ['مساعدة في توزيع الطعام', 'Benachrichtigungseinstellungen-Workshop für Neuankömmlinge', 'Run', 'Cooking & <b>Serving</b> &amp; Clean-up 🍲', '王秀英社区中心午餐服务']
export const LONG_ORG = 'Northern Virginia Regional Coalition for Refugee & Immigrant Family Services Inc'
const people = (i: number): string => PEOPLE[i % PEOPLE.length]!

/** The "Real people" mode. Fields worst() never reaches (contact, backup, Find people, the organization) are here too. */
function real(o: Obj, i: number): Obj {
  const out = { ...o }
  if ('coordinators' in o) return { ...o, orgName: LONG_ORG, volunteers: 2184, shifts: 12845, coordinators: [LONG_EMAIL, 'first.last+volunteer-signups@sub.department.region.example.test', 'jo@example.org', 'a@b.test', 'aleksandra.wisniewska-kowalczyk@riverside-community.example.org'] }
  if ('phone' in o && 'name' in o) return { name: 'María José de la Cruz y Fernández', phone: '+44 (0)20 7946 0958', email: LONG_EMAIL }
  if ('orgName' in o) out.orgName = LONG_ORG
  if ('organization' in o) out.organization = LONG_ORG
  if ('fullName' in o) out.fullName = people(i)
  if ('volunteerName' in o) out.volunteerName = people(i)
  if ('actorName' in o) out.actorName = people(i)
  if ('plan' in o && i % 2 === 0) out.plan = 'by bus, with two friends from the Tuesday running club (one uses a wheelchair)'
  if ('email' in o) out.email = EMAILS[i % 3]
  if ('fit' in o) {
    out.skills = i % 2 ? [] : TEN_SKILLS
    out.availability = i % 2 ? [] : [0, 1, 2, 3, 4, 5, 6].flatMap((weekday) => [{ weekday, start: '08:15', end: '11:45' }, { weekday, start: '13:15', end: '20:45' }])
  }
  if ('capacity' in o && 'startAt' in o) out.title = TITLES[i % TITLES.length]
  if ('activityTitle' in o) out.activityTitle = TITLES[i % TITLES.length]
  if ('description' in o) out.description = 'Line one\n\nLine two with a link https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved\n- bring gloves'
  if ('bio' in o) out.bio = 'I like dogs 🐕 & <i>long</i> walks. https://example.com/people/aleksandra-wisniewska-kowalczyk/volunteering/2026'
  if ('name' in o && 'hours' in o) out.name = people(i)
  return out
}

/** Exactly one of everything: every list cut to its first item, every count 1. */
function single(v: unknown): unknown {
  if (Array.isArray(v)) return v.slice(0, 1).map(single)
  if (!v || typeof v !== 'object') return v
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, [...COUNTS, 'hours', 'confirmed', 'capacity', 'waitlisted', 'volunteers', 'shifts', 'shiftHours', 'maxHours', 'upcomingShifts'].includes(k) && typeof x === 'number' ? 1 : single(x)]))
}

const COUNTS = ['approvedHours', 'pendingHours', 'unread', 'totalApprovedHours', 'volunteerCount', 'upcomingActivities', 'openSpots', 'pendingApprovals', 'totalHours']

/** Zero items everywhere: every list empty, every count 0 (goals keep their value, they can't be 0). */
function empty(v: unknown): unknown {
  if (Array.isArray(v)) return []
  if (!v || typeof v !== 'object') return v
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? [] : COUNTS.includes(k) ? 0 : x]))
}

export function applyDataMode<T>(name: string, data: T): T {
  const mode = dataMode()
  if (mode === 'demo' || (mode === 'empty' && name.startsWith('auth.'))) return data // an empty session would log you out
  if (mode === 'people') return (name === 'org.get' ? LONG_ORG : walk(data, 0, real)) as T
  if (mode === 'one') return (name.startsWith('auth.') ? data : single(data)) as T
  return (mode === 'worst' ? walk(data, 0) : empty(data)) as T
}
