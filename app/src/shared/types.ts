/**
 * Shared data types used by both the main process (backend) and the renderer (UI).
 * Keeping them in one place means the UI and the backend can never disagree
 * about the shape of the data they pass to each other.
 */

export type Role = 'volunteer' | 'admin'

/** The made-up nonprofit behind the example data. Shown only while the example is loaded. */
export const EXAMPLE_ORGANIZATION = 'Riverside Community Partners'
/** The example organization's sign-ins (test values, also in README.md). Seeded by main/db/seed.ts; the "Try as…" tiles use them. */
export const DEMO_ADMIN = { email: 'admin@servehub.test', password: 'ServeHub2026' }
export const DEMO_VOLUNTEER = { email: 'maria@servehub.test', password: 'Volunteer2026' }

/** The email outbox and audit log return only this many of the newest rows; the screens say so when it's reached. */
export const RECENT_LIMIT = 500

/** Shown only if no name was ever saved (first-run setup always saves one). */
export const DEFAULT_ORGANIZATION = 'Your organization'

/** What the first screen needs: whether this install still has to be set up, and whether it holds example data. */
export interface SetupStatus {
  needed: boolean
  example: boolean
  orgName: string
}

/** Who volunteers reach when they are late or can't come. All '' until a coordinator fills it in. */
export interface Contact {
  name: string
  phone: string
  email: string
}

/** What is in a backup file, shown before it replaces anything. */
export interface BackupSummary {
  orgName: string
  /** Their sign-in emails: after a restore, only accounts in the backup work. */
  coordinators: string[]
  volunteers: number
  shifts: number
  savedAt: string // "YYYY-MM-DDTHH:mm"
}

/** How long an approval can be taken back from its message. */
export const UNDO_APPROVAL_MS = 15_000

/** Categories an activity can belong to. Also used as volunteer "interests". */
export const ACTIVITY_TYPES = [
  'Food Bank',
  'Tutoring',
  'Environmental',
  'Animal Care',
  'Senior Care',
  'Fundraising',
  'Event Support',
  'Health'
] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
] as const

export type SignupStatus = 'confirmed' | 'waitlisted' | 'cancelled'
export type HourStatus = 'pending' | 'approved' | 'rejected'

/** The person who is logged in right now. */
export interface SessionUser {
  id: number
  email: string
  role: Role
  fullName: string
}

export interface Skill {
  id: number
  name: string
}

/** One block of weekly availability, e.g. Saturday 09:00 to 13:00. */
export interface AvailabilityBlock {
  weekday: number // 0 = Sunday ... 6 = Saturday
  start: string // "HH:mm"
  end: string // "HH:mm"
}

export interface Profile {
  userId: number
  email: string
  fullName: string
  phone: string
  bio: string
  interests: ActivityType[]
  skills: Skill[]
  availability: AvailabilityBlock[]
  hourGoal: number
}

export interface Activity {
  id: number
  title: string
  type: ActivityType
  description: string
  location: string
  startAt: string // "YYYY-MM-DDTHH:mm" local time
  endAt: string
  capacity: number
  status: 'open' | 'cancelled'
  skills: Skill[]
  confirmed: number
  waitlisted: number
  /** The logged-in volunteer's sign-up status for this activity, if any. */
  mySignup: SignupStatus | null
  /** The logged-in volunteer's place in line (1 = next) when waitlisted. */
  myWaitlistPosition: number | null
  /** How the logged-in volunteer said they'd get there and who's coming, from sign-up ("by bus, with a friend"); '' if they didn't. */
  myPlan: string
}

export interface RosterEntry {
  userId: number
  fullName: string
  email: string
  status: 'confirmed' | 'waitlisted'
  position: number | null
  /** Their sign-up plan ("by bus, with a friend"), or ''. */
  plan: string
}

export interface HourLog {
  id: number
  userId: number
  volunteerName: string
  /** Their email when another volunteer has the same name, else ''. */
  sameNameEmail: string
  activityId: number
  activityTitle: string
  activityType: ActivityType
  date: string // "YYYY-MM-DD" of the shift
  shiftHours: number
  hours: number
  note: string
  status: HourStatus
  reviewNote: string
  reviewedAt: string | null
}

export interface Notification {
  id: number
  userId: number
  recipientEmail: string
  type: string
  subject: string
  body: string
  createdAt: string
  readAt: string | null
}

export interface VolunteerSummary {
  userId: number
  fullName: string
  email: string
  skills: string[]
  approvedHours: number
  upcomingShifts: number
}

export interface VolunteerDetail {
  profile: Profile
  hours: HourLog[]
  signups: { activity: Activity; status: SignupStatus }[]
  approvedHours: number
}

/** One part of a match score: skills (out of 50), availability (30) or interest (20). */
export interface Factor {
  label: 'Skills' | 'Availability' | 'Interest'
  points: number
  max: number
  note: string
}

/** A volunteer who fits an activity with open spots, for the coordinator's "Suggested volunteers" list. */
export interface VolunteerSuggestion {
  userId: number
  fullName: string
  /** Their email when another volunteer has the same name, else ''. */
  sameNameEmail: string
  fit: 'full' | 'partial' | 'unknown' | 'outside'
  availability: AvailabilityBlock[]
  skills: string[]
  interested: boolean
  invited: boolean
}

export interface Recommendation {
  activity: Activity
  fallbackReason?: string
  score: number // 0-100
  reasons: string[]
  factors: Factor[]
}

/** A confirmed shift that has ended and has no hours logged yet. */
export interface LoggableShift {
  activityId: number
  title: string
  type: ActivityType
  startAt: string
  maxHours: number
}

export interface VolunteerDashboard {
  upcoming: Activity[]
  /** Shifts that ended and still need their hours logged: the journey's "Shift done" stage. */
  toLog: LoggableShift[]
  /** Every hour log, newest shift first: pending ones are "Hours logged", approved ones "Approved". */
  logs: HourLog[]
  approvedHours: number
  pendingHours: number
  hourGoal: number
  unread: number
  recommendations: Recommendation[]
}

export interface ImpactStats {
  totalApprovedHours: number
  volunteerCount: number
  upcomingActivities: number
  pendingApprovals: number
  hoursByMonth: { month: string; hours: number }[]
  topActivities: { title: string; type: ActivityType; hours: number }[]
  hoursByType: { type: ActivityType; hours: number }[]
  /** Free places across every upcoming open activity. */
  openSpots: number
  /** Upcoming shifts short of people or of a skill, most pressing first (shiftsNeedingPeople). */
  needsPeople: ShiftNeed[]
}

export interface ShiftNeed {
  id: number
  title: string
  type: ActivityType
  startAt: string
  confirmed: number
  capacity: number
  /** Skills the shift asks for that nobody confirmed has. */
  missingSkills: string[]
}

export interface ReportFilter {
  from?: string // "YYYY-MM-DD"
  to?: string
  type?: ActivityType
  volunteerId?: number
}

export interface ReportRow {
  volunteerName: string
  volunteerEmail: string
  /** The same email when another volunteer has that name, else ''. */
  sameNameEmail: string
  activityTitle: string
  activityType: ActivityType
  date: string
  hours: number
}

export interface HoursReport {
  filter: ReportFilter
  rows: ReportRow[]
  totalHours: number
  volunteerCount: number
  byMonth: { month: string; hours: number }[]
  byType: { type: ActivityType; hours: number }[]
  byVolunteer: { name: string; hours: number }[]
}

export interface Certificate {
  code: string
  volunteerName: string
  totalHours: number
  issuedAt: string
  activities: { title: string; date: string; hours: number }[]
  organization: string
}

export interface AuditEntry {
  id: number
  actorName: string
  action: string
  entity: string
  entityId: number | null
  detail: string
  at: string
}

/** Every backend call returns one of these instead of throwing across the IPC boundary. */
export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } }
