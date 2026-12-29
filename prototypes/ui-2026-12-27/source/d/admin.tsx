// PROTOTYPE variant D: coordinator lookup pages and shift creation.
import type { ProtoVariant } from '../types'
import { AdminActivities, ManageActivity } from './admin-activities'
import { NewActivity } from './admin-shift-form'
import { VolunteerDirectory, VolunteerRecord } from './admin-volunteers'
import { Reports, VerifiedCertificate } from './admin-reports'
import { AuditLog, Outbox, Settings } from './admin-system'

export const pages: ProtoVariant['pages'] = {
  '/admin/activities': AdminActivities,
  '/admin/activities/new': NewActivity,
  '/admin/activities/:id': ManageActivity,
  '/admin/volunteers': VolunteerDirectory,
  '/admin/volunteers/:id': VolunteerRecord,
  '/admin/reports': Reports,
  '/admin/certificates/:code': VerifiedCertificate,
  '/admin/outbox': Outbox,
  '/admin/audit': AuditLog,
  '/admin/settings': Settings
}
