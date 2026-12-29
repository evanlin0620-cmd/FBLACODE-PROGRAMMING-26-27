/** PROTOTYPE variant E: coordinator routes. */
import type { ProtoVariant } from '../types'
import { ManageActivity, NewActivity } from './admin-activity'
import { Volunteers, VolunteerRecord } from './admin-people'
import { AuditLog, Outbox, Reports, Settings, VerifiedCertificate } from './admin-records'
import { Activities } from './core/admin-activities'
import { AdminHome } from './core/admin-home'
import { Hours } from './core/hours'

export const pages: ProtoVariant['pages'] = {
  '/admin': AdminHome,
  '/admin/activities': Activities,
  '/admin/activities/new': NewActivity,
  '/admin/activities/:id': ManageActivity,
  '/admin/approvals': Hours,
  '/admin/volunteers': Volunteers,
  '/admin/volunteers/:id': VolunteerRecord,
  '/admin/reports': Reports,
  '/admin/certificates/:code': VerifiedCertificate,
  '/admin/outbox': Outbox,
  '/admin/audit': AuditLog,
  '/admin/settings': Settings
}
