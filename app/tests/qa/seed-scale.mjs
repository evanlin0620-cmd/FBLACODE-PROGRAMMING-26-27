/* eslint-disable @typescript-eslint/explicit-function-return-type -- a standalone QA script run with node */
/**
 * QA only: grows the example organization to production scale in a THROWAWAY database.
 * Run with the app closed:  node tests/qa/seed-scale.mjs <path to servehub.db>
 * Every row is synthetic (made-up names, @example.test addresses), so nothing real or sensitive is involved.
 * Deterministic (seeded random), so a bug found once reproduces on the next run.
 * Volunteers share Maria's password (Volunteer2026).
 */
import { DatabaseSync } from 'node:sqlite'

const file = process.argv[2]
if (!file || !/servehub-qa-|servehub-e2e-/.test(file)) {
  // Guard: never point this at a real install's database.
  console.error('Usage: node tests/qa/seed-scale.mjs <temp dir named servehub-qa-*>/servehub.db')
  process.exit(1)
}

const SCALE = { volunteers: 2000, pastShifts: 520, futureShifts: 180 }
let seed = 20261210
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
const pick = (xs) => xs[Math.floor(rand() * xs.length)]
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1))
const pad = (n) => String(n).padStart(2, '0')
const stamp = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const now = new Date()
const at = (day, hour, minute = 0) => {
  const d = new Date(now)
  d.setDate(d.getDate() + day)
  d.setHours(hour, minute, 0, 0)
  return d
}

const FIRST = [
  'Ava',
  'Ben',
  'Chloe',
  'Diego',
  'Elif',
  'Farah',
  'Gus',
  'Hana',
  'Ivan',
  'Jae',
  'Kofi',
  'Lena',
  'Mateo',
  'Nia',
  'Omar',
  'Priya',
  'Quinn',
  'Rosa',
  'Sven',
  'Tariq',
  'Uma',
  'Vik',
  'Wren',
  'Xiomara',
  'Yusuf',
  'Zoë',
  'Łukasz',
  'Siobhán',
  'José',
  'Mei-Ling'
]
const LAST = [
  'Adams',
  'Bianchi',
  'Chen',
  'Dubois',
  'Eze',
  'Fischer',
  'García',
  'Haddad',
  'Ito',
  'Jensen',
  'Kowalski',
  'Lindqvist',
  'Mbeki',
  'Novak',
  "O'Brien",
  'Petrov',
  'Quispe',
  'Rossi',
  'Schmidt',
  'Tanaka',
  'Ueda',
  'Vargas',
  'Wójcik',
  'Xu',
  'Yilmaz',
  'Zhang',
  'van der Berg',
  'Nguyễn'
]
// A few worst-case shapes real orgs do have: a very long name, a one-letter name, non-Latin script.
const ODD_NAMES = [
  'Maximiliana Alexandrovna Konstantinopolous-Wetherington III',
  'Al',
  '李小龍',
  'Ngozi Chukwuemeka-Adebayo',
  'محمد الأحمد'
]
const PLACES = [
  'Riverside Food Pantry, 220 Mill St',
  'Eastside Library, Room B',
  'Willow Creek Trailhead',
  'Oak Grove Senior Center',
  'Paws & Hope Shelter',
  'Riverside Community Hall',
  'Riverside Clinic Parking Lot',
  'Northgate Middle School Gym, 4400 North Gate Boulevard, Entrance C (use the side door after 5 PM)'
]
const TITLES = {
  'Food Bank': ['Saturday Food Pantry Sort', 'Mobile Pantry Distribution', 'Holiday Meal Packing'],
  Tutoring: ['Homework Help Hour', 'Reading Buddies', 'SAT Math Prep Night'],
  Environmental: ['Creek Cleanup', 'Tree Planting Morning', 'Community Garden Workday'],
  'Senior Care': ['Senior Center Lunch Service', 'Tech Help for Seniors', 'Bingo Afternoon'],
  'Animal Care': ['Shelter Dog Walking', 'Cat Socializing', 'Adoption Day Helpers'],
  'Event Support': ['Winter Coat Drive', 'Fun Run Water Station', 'Gala Setup Crew'],
  Health: ['Free Health Screening Day', 'Blood Drive Check-in', 'Flu Shot Clinic Greeters'],
  Fundraising: ['Website Refresh Sprint', 'Phone-a-thon', 'Donor Thank-you Cards']
}

const db = new DatabaseSync(file)
db.exec('PRAGMA foreign_keys = ON')
const one = (sql, ...a) => db.prepare(sql).get(...a)
const all = (sql, ...a) => db.prepare(sql).all(...a)
const ins = (sql) => {
  const st = db.prepare(sql)
  return (...a) => Number(st.run(...a).lastInsertRowid)
}

const admin = one("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")
const maria = one("SELECT id, password_hash FROM users WHERE email = 'maria@servehub.test'")
if (!admin || !maria) throw new Error('Load the example organization first (setup.example).')
if (one("SELECT COUNT(*) n FROM users WHERE email LIKE '%@example.test'").n > 0)
  throw new Error('Already seeded.')
const skills = all('SELECT id FROM skills').map((s) => s.id)
const types = Object.keys(TITLES)

db.exec('BEGIN')
const addUser = ins(
  "INSERT INTO users (email, password_hash, role, full_name, created_at) VALUES (?, ?, 'volunteer', ?, ?)"
)
const addProfile = ins(
  'INSERT INTO volunteer_profiles (user_id, phone, bio, interests, hour_goal) VALUES (?, ?, ?, ?, ?)'
)
const addVSkill = ins('INSERT OR IGNORE INTO volunteer_skills (user_id, skill_id) VALUES (?, ?)')
const addAvail = ins(
  'INSERT INTO availability (user_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)'
)
const vols = []
for (let i = 0; i < SCALE.volunteers; i++) {
  const name = i < ODD_NAMES.length ? ODD_NAMES[i] : `${pick(FIRST)} ${pick(LAST)}`
  const id = addUser(
    `volunteer${String(i + 1).padStart(4, '0')}@example.test`,
    maria.password_hash,
    name,
    stamp(at(-int(30, 700), 9))
  )
  addProfile(
    id,
    rand() < 0.6 ? `(555) 01${pad(int(0, 99))}-${String(int(0, 9999)).padStart(4, '0')}` : '',
    rand() < 0.3 ? 'Happy to help wherever needed.' : '',
    JSON.stringify([...new Set([pick(types), pick(types)])]),
    pick([10, 20, 40, 100])
  )
  for (let k = int(0, 4); k > 0; k--) addVSkill(id, pick(skills))
  for (let k = int(0, 2); k > 0; k--) {
    const h = int(7, 17)
    addAvail(id, int(0, 6), `${pad(h)}:00`, `${pad(h + int(2, 5))}:00`)
  }
  vols.push(id)
}

const addAct = ins(
  'INSERT INTO activities (title, type, description, location, start_at, end_at, capacity, status, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
)
const addASkill = ins('INSERT OR IGNORE INTO activity_skills (activity_id, skill_id) VALUES (?, ?)')
const addSignup = ins(
  'INSERT OR IGNORE INTO signups (activity_id, user_id, status, queued_at) VALUES (?, ?, ?, ?)'
)
const addLog = ins(
  'INSERT INTO hour_logs (user_id, activity_id, hours, note, status, review_note, reviewed_by, reviewed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
)
const addNote = ins(
  'INSERT INTO notifications (user_id, type, subject, body, created_at, read_at) VALUES (?, ?, ?, ?, ?, ?)'
)
const addAudit = ins(
  'INSERT INTO audit_log (actor_id, action, entity, entity_id, detail, at) VALUES (?, ?, ?, ?, ?, ?)'
)

const total = SCALE.pastShifts + SCALE.futureShifts
for (let i = 0; i < total; i++) {
  const past = i < SCALE.pastShifts
  const day = past ? -int(1, 365) : int(1, 90)
  const type = pick(types)
  const length = pick([1, 1.5, 2, 2, 3, 3, 4, 5, 8])
  const start = at(day, int(7, 15), pick([0, 0, 30]))
  const end = new Date(start.getTime() + length * 3_600_000)
  const capacity = pick([1, 2, 4, 6, 8, 10, 12, 20, 40, 120])
  const cancelled = rand() < 0.05
  const title =
    i === 7
      ? 'Annual Riverside Community Partners Volunteer Appreciation Breakfast, Awards Ceremony and Silent Auction Setup'
      : pick(TITLES[type])
  const id = addAct(
    title,
    type,
    `${title}. Bring water and closed-toe shoes. Parking is free in the north lot.`,
    pick(PLACES),
    stamp(start),
    stamp(end),
    capacity,
    cancelled ? 'cancelled' : 'open',
    admin.id,
    stamp(at(day - 30, 10))
  )
  for (let k = int(0, 2); k > 0; k--) addASkill(id, pick(skills))
  addAudit(admin.id, 'create', 'activity', id, `Created "${title}"`, stamp(at(day - 30, 10)))
  if (cancelled) continue

  // Fill: past shifts 30-100% confirmed; some future shifts full with a waitlist.
  const want = past
    ? Math.ceil(capacity * (0.3 + rand() * 0.7))
    : rand() < 0.25
      ? capacity + int(1, 6)
      : Math.floor(capacity * rand())
  const people = new Set()
  while (people.size < Math.min(want, vols.length)) people.add(pick(vols))
  let n = 0
  for (const uid of people) {
    const status = n < capacity ? 'confirmed' : 'waitlisted'
    n++
    addSignup(id, uid, status, stamp(at(day - int(2, 25), 12, n % 60)))
    if (rand() < 0.15)
      addNote(
        uid,
        'signup',
        `You're signed up: ${title}`,
        `See you ${stamp(start)}.`,
        stamp(at(day - 20, 12)),
        rand() < 0.7 ? stamp(at(day - 19, 9)) : null
      )
    if (past && status === 'confirmed' && rand() < 0.7) {
      const hours = Math.max(
        0.25,
        Math.min(length, Math.round((length - pick([0, 0, 0, 0.5, 1])) * 4) / 4)
      )
      const old = day < -14
      const st = old ? (rand() < 0.92 ? 'approved' : 'rejected') : 'pending'
      addLog(
        uid,
        id,
        hours,
        rand() < 0.2 ? 'Stayed to help clean up.' : '',
        st,
        st === 'rejected' ? 'Not on the sign-in sheet.' : '',
        st === 'pending' ? null : admin.id,
        st === 'pending' ? null : stamp(at(day + 3, 10)),
        stamp(at(day + 1, 18))
      )
    }
  }
}

// Maria: a heavy, long history so her own screens are tested at scale too.
const pastIds = all(
  "SELECT id, start_at, end_at FROM activities WHERE status = 'open' AND end_at < ? ORDER BY start_at DESC LIMIT 160",
  stamp(now)
)
for (const a of pastIds) {
  addSignup(a.id, maria.id, 'confirmed', a.start_at)
  const len = (new Date(a.end_at) - new Date(a.start_at)) / 3_600_000
  if (
    !one('SELECT 1 FROM hour_logs WHERE user_id = ? AND activity_id = ?', maria.id, a.id) &&
    rand() < 0.85
  )
    addLog(
      maria.id,
      a.id,
      len,
      '',
      a.start_at < stamp(at(-14, 0)) ? 'approved' : 'pending',
      '',
      null,
      null,
      a.end_at
    )
}
for (let k = 0; k < 300; k++)
  addNote(
    maria.id,
    'reminder',
    `Reminder ${k + 1}: your shift is coming up`,
    'Tap to see the details.',
    stamp(at(-k, 8)),
    k > 40 ? stamp(at(-k, 9)) : null
  )
db.exec('COMMIT')

const count = (t) => one(`SELECT COUNT(*) n FROM ${t}`).n
console.log(
  JSON.stringify({
    users: count('users'),
    activities: count('activities'),
    signups: count('signups'),
    hour_logs: count('hour_logs'),
    pending: one("SELECT COUNT(*) n FROM hour_logs WHERE status='pending'").n,
    notifications: count('notifications'),
    audit_log: count('audit_log')
  })
)
db.close()
