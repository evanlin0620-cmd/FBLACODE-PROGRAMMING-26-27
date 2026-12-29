import { ManageActivity, NewActivity } from './admin-activities'
import { IssuedCertificate, Reports } from './admin-reports'
import { AuditLog, Outbox, Settings } from './admin-system'
import { VolunteerRecord } from './admin-volunteer'

export const pages = {
  '/admin/activities/new': NewActivity,
  '/admin/activities/:id': ManageActivity,
  '/admin/volunteers/:id': VolunteerRecord,
  '/admin/reports': Reports,
  '/admin/certificates/:code': IssuedCertificate,
  '/admin/outbox': Outbox,
  '/admin/audit': AuditLog,
  '/admin/settings': Settings
}
