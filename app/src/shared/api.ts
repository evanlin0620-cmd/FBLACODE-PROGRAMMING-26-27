/**
 * The contract between the UI and the backend: every call the UI can make,
 * with its input and output types. The main process implements each entry
 * (src/main/ipc.ts) and the UI calls them with api('name', input).
 * If either side changes a type without the other, TypeScript catches it.
 */
import type {
  AccountInput,
  AddVolunteerInput,
  ActivityFilter,
  ActivityInput,
  ChangePasswordInput,
  CreateAdminInput,
  ChangeHoursInput,
  LogHoursInput,
  LoginInput,
  ProfileInput,
  ReopenHoursInput,
  ResetPasswordInput,
  ReviewHoursInput,
  SetupInput,
  SignupInput,
  VolunteerSearch
} from './schemas'
import type {
  Activity,
  AuditEntry,
  BackupSummary,
  Certificate,
  Contact,
  HourLog,
  HoursReport,
  ImpactStats,
  LoggableShift,
  Notification,
  Profile,
  ReportFilter,
  RosterEntry,
  SessionUser,
  SetupStatus,
  SignupStatus,
  Skill,
  VolunteerDashboard,
  VolunteerDetail,
  VolunteerSuggestion,
  VolunteerSummary
} from './types'

export interface ApiMap {
  // Accounts
  'auth.me': { in: void; out: SessionUser | null }
  'auth.login': { in: LoginInput; out: SessionUser }
  'auth.signup': { in: SignupInput; out: SessionUser }
  'auth.logout': { in: void; out: null }
  'auth.createAdmin': { in: CreateAdminInput; out: SessionUser }
  'account.update': { in: AccountInput; out: SessionUser }
  'account.password': { in: ChangePasswordInput; out: null }

  // First-run setup (public until a real organization is set up; the example can be replaced by one)
  'setup.status': { in: void; out: SetupStatus }
  'setup.create': { in: SetupInput; out: SessionUser }
  'setup.example': { in: void; out: null }

  // Activities
  'activities.preview': { in: void; out: Activity[] }
  'activities.list': { in: ActivityFilter; out: Activity[] }
  'activities.get': { in: number; out: Activity }
  'activities.create': { in: ActivityInput; out: Activity }
  'activities.update': { in: { id: number; data: ActivityInput }; out: Activity }
  'activities.cancel': { in: number; out: Activity }
  'activities.delete': { in: number; out: null }
  'activities.roster': { in: number; out: RosterEntry[] }

  // Sign-ups
  'signups.join': { in: { activityId: number; plan?: string }; out: { status: SignupStatus; position: number | null } }
  'signups.cancel': { in: number; out: null }
  'signups.mine': { in: void; out: Activity[] }
  'signups.calendar': { in: number; out: { saved: boolean; path?: string } }

  // Hours
  'hours.log': { in: LogHoursInput; out: HourLog }
  'hours.change': { in: ChangeHoursInput; out: null }
  'hours.withdraw': { in: number; out: null }
  'hours.mine': { in: void; out: HourLog[] }
  'hours.loggable': { in: void; out: LoggableShift[] }
  'hours.forReview': { in: 'pending' | 'approved' | 'rejected'; out: HourLog[] }
  'hours.review': { in: ReviewHoursInput; out: { updated: number; undoId?: number } }
  'hours.undoApproval': { in: number; out: null }
  'hours.reopen': { in: ReopenHoursInput; out: null }

  // Profiles and directory
  'skills.list': { in: void; out: Skill[] }
  'profile.get': { in: void; out: Profile }
  'profile.update': { in: ProfileInput; out: Profile }
  'volunteers.search': { in: VolunteerSearch; out: VolunteerSummary[] }
  'volunteers.suggest': { in: number; out: VolunteerSuggestion[] }
  'volunteers.invite': { in: { activityId: number; userId: number }; out: null }
  'volunteers.add': { in: AddVolunteerInput; out: SessionUser }
  'volunteers.resetPassword': { in: ResetPasswordInput; out: null }
  'volunteers.get': { in: number; out: VolunteerDetail }

  // Dashboards and reports
  'dashboard.volunteer': { in: void; out: VolunteerDashboard }
  'dashboard.impact': { in: void; out: ImpactStats }
  'reports.hours': { in: ReportFilter; out: HoursReport }
  'reports.exportCsv': { in: ReportFilter; out: { saved: boolean; path?: string } }
  'reports.savePdf': { in: { suggestedName: string }; out: { saved: boolean; path?: string } }
  'certificates.issue': { in: number | undefined; out: Certificate }
  'certificates.verify': { in: string; out: Certificate }

  // Notifications and audit
  'notifications.mine': { in: void; out: Notification[] }
  'notifications.markRead': { in: number[]; out: null }
  'notifications.outbox': { in: string; out: Notification[] }
  'audit.list': { in: void; out: AuditEntry[] }

  // Organization
  'org.get': { in: void; out: string }
  'org.update': { in: { name: string }; out: string }
  'org.contact': { in: void; out: Contact }
  'org.setContact': { in: Contact; out: Contact }

  // Backup. The main process's own dialog picks the file, and the UI never sends or sees a path to open.
  'backup.save': { in: void; out: { saved: boolean; path?: string } }
  /** Null when the dialog was closed. copiesDir: where what's here now will be kept, or null when there is nothing to keep. */
  'backup.pick': { in: void; out: (BackupSummary & { copiesDir: string | null }) | null }
  /** Restores the last picked file and logs everyone out. */
  'backup.restore': { in: void; out: { orgName: string } }

  // Demo
  'demo.reset': { in: void; out: null }
}

export type ApiName = keyof ApiMap
