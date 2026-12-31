/**
 * Hour logging and approvals.
 *
 * Format checks (more than 0, at most 24, quarter hours) are in logHoursSchema.
 * Meaning checks happen here: the volunteer must have been confirmed for the
 * shift, the shift must be over, they can't log more hours than the shift lasted,
 * and they can't log the same shift twice. Until a coordinator has checked an entry, its volunteer can change it or take it back.
 */
import { all, one, run, SAME_NAME_EMAIL, tx, type Db } from '../db'
import { AppError } from '@shared/errors'
import { changeHoursSchema, idSchema, logHoursSchema, reopenHoursSchema, reviewHoursSchema } from '@shared/schemas'
import { UNDO_APPROVAL_MS, type ActivityType, type HourLog, type HourStatus, type LoggableShift } from '@shared/types'
import { hoursBetween, hoursText } from '@shared/time'
import { type Ctx, parse, requireAdmin, requireVolunteer } from './context'
import { audit, notify } from './log'

interface HourRow {
  id: number
  user_id: number
  full_name: string
  same_name_email: string
  activity_id: number
  title: string
  type: ActivityType
  start_at: string
  end_at: string
  hours: number
  note: string
  status: HourStatus
  review_note: string
  reviewed_at: string | null
}

const HOUR_SELECT = `
  SELECT h.id, h.user_id, u.full_name, ${SAME_NAME_EMAIL} AS same_name_email, h.activity_id, a.title, a.type, a.start_at, a.end_at, h.hours, h.note,
         h.status, h.review_note, h.reviewed_at
  FROM hour_logs h JOIN users u ON u.id = h.user_id JOIN activities a ON a.id = h.activity_id`

const toHourLog = (r: HourRow): HourLog => ({
  id: r.id,
  userId: r.user_id,
  volunteerName: r.full_name,
  sameNameEmail: r.same_name_email,
  activityId: r.activity_id,
  activityTitle: r.title,
  activityType: r.type,
  date: r.start_at.slice(0, 10),
  shiftHours: hoursBetween(r.start_at, r.end_at),
  hours: r.hours,
  note: r.note,
  status: r.status,
  reviewNote: r.review_note,
  reviewedAt: r.reviewed_at
})

export function hourLogsFor(db: Db, userId: number): HourLog[] {
  return all<HourRow>(db, `${HOUR_SELECT} WHERE h.user_id = ? ORDER BY a.start_at DESC`, userId).map(toHourLog)
}

function requireWithinShift(hours: number, shiftLength: number): void {
  if (hours > shiftLength)
    throw new AppError('VALIDATION', 'That’s more hours than the shift lasted.', {
      hours: `This shift was ${hoursText(shiftLength)} long, so you can log at most ${shiftLength}.`
    })
}

export function logHours(ctx: Ctx, input: unknown): HourLog {
  const user = requireVolunteer(ctx)
  const data = parse(logHoursSchema, input)

  const a = one<{ title: string; start_at: string; end_at: string; status: string }>(
    ctx.db,
    'SELECT title, start_at, end_at, status FROM activities WHERE id = ?',
    data.activityId
  )
  if (!a) throw new AppError('NOT_FOUND', 'That shift no longer exists.')
  const signup = one(ctx.db, "SELECT 1 FROM signups WHERE activity_id = ? AND user_id = ? AND status = 'confirmed'", data.activityId, user.id)
  if (!signup) {
    throw new AppError('VALIDATION', 'You can only log hours for shifts you were confirmed for.', { activityId: 'Pick one of your confirmed shifts' })
  }
  if (a.status !== 'open') throw new AppError('CONFLICT', 'This shift was cancelled, so hours can’t be logged for it.')
  if (a.end_at > ctx.now()) {
    throw new AppError('VALIDATION', 'You can log hours after the shift ends.', { activityId: 'This shift hasn’t finished yet' })
  }
  requireWithinShift(data.hours, hoursBetween(a.start_at, a.end_at))
  const existing = one<{ status: HourStatus }>(
    ctx.db,
    "SELECT status FROM hour_logs WHERE activity_id = ? AND user_id = ? AND status IN ('pending', 'approved')",
    data.activityId,
    user.id
  )
  if (existing) {
    throw new AppError(
      'CONFLICT',
      existing.status === 'approved' ? 'Hours for this shift are already approved.' : 'You already logged hours for this shift. They’re waiting for approval.'
    )
  }

  const id = run(
    ctx.db,
    'INSERT INTO hour_logs (user_id, activity_id, hours, note, created_at) VALUES (?, ?, ?, ?, ?)',
    user.id,
    data.activityId,
    data.hours,
    data.note,
    ctx.now()
  )
  return toHourLog(one<HourRow>(ctx.db, `${HOUR_SELECT} WHERE h.id = ?`, id)!)
}

/** The volunteer's own entry, while nobody has checked it. */
function myWaitingEntry(ctx: Ctx, id: number): HourRow {
  const user = requireVolunteer(ctx)
  const row = one<HourRow>(ctx.db, `${HOUR_SELECT} WHERE h.id = ? AND h.user_id = ?`, id, user.id)
  if (!row) throw new AppError('NOT_FOUND', 'Those hours are no longer here.')
  if (row.status !== 'pending') throw new AppError('CONFLICT', 'A coordinator has already checked these hours, so they can’t be changed.')
  return row
}

export function changeHours(ctx: Ctx, input: unknown): void {
  requireVolunteer(ctx)
  const { id, hours, note } = parse(changeHoursSchema, input)
  const row = myWaitingEntry(ctx, id)
  requireWithinShift(hours, hoursBetween(row.start_at, row.end_at))
  run(ctx.db, 'UPDATE hour_logs SET hours = ?, note = ? WHERE id = ?', hours, note, id)
}

/** Takes the entry back. The shift can then be logged again. */
export function withdrawHours(ctx: Ctx, input: unknown): void {
  requireVolunteer(ctx)
  const { id } = myWaitingEntry(ctx, parse(idSchema, input))
  run(ctx.db, 'DELETE FROM hour_logs WHERE id = ?', id)
}

export function myHours(ctx: Ctx): HourLog[] {
  const user = requireVolunteer(ctx)
  return hourLogsFor(ctx.db, user.id)
}

/** Confirmed shifts that have ended and don't have hours logged yet. Used to fill the Log Hours picker. */
export function loggableShifts(ctx: Ctx): LoggableShift[] {
  const user = requireVolunteer(ctx)
  return all<{ id: number; title: string; type: ActivityType; start_at: string; end_at: string }>(
    ctx.db,
    `SELECT a.id, a.title, a.type, a.start_at, a.end_at FROM signups s JOIN activities a ON a.id = s.activity_id
     WHERE s.user_id = ? AND s.status = 'confirmed' AND a.status = 'open' AND a.end_at <= ?
       AND NOT EXISTS (SELECT 1 FROM hour_logs h WHERE h.activity_id = a.id AND h.user_id = s.user_id AND h.status IN ('pending', 'approved'))
     ORDER BY a.start_at DESC`,
    user.id,
    ctx.now()
  ).map((r) => ({ activityId: r.id, title: r.title, type: r.type, startAt: r.start_at, maxHours: hoursBetween(r.start_at, r.end_at) }))
}

export function hoursForReview(ctx: Ctx, status: unknown = 'pending'): HourLog[] {
  requireAdmin(ctx)
  const s = status === 'approved' || status === 'rejected' ? status : 'pending'
  return all<HourRow>(ctx.db, `${HOUR_SELECT} WHERE h.status = ? ORDER BY ${s === 'pending' ? 'h.created_at, h.id' : 'h.reviewed_at DESC, h.id DESC'}`, s).map(toHourLog)
}

// Keep only the exact notifications from a recent approval. Stored timestamps have
// minute precision, so neither a timestamp nor a title can identify an approval.
interface Approval {
  adminId: number
  expires: number
  entries: { id: number; notificationId: number }[]
}
const recent = new WeakMap<Db, Map<number, Approval>>()
const lastId = (db: Db): number => one<{ id: number }>(db, 'SELECT last_insert_rowid() AS id')!.id

/** Approves or rejects one or more pending entries. Each volunteer is notified. */
export function reviewHours(ctx: Ctx, input: unknown): { updated: number; undoId?: number } {
  const admin = requireAdmin(ctx)
  const r = parse(reviewHoursSchema, input)
  let updated = 0
  const entries: Approval['entries'] = []
  tx(ctx.db, () => {
    for (const id of r.ids) {
      const row = one<HourRow>(ctx.db, `${HOUR_SELECT} WHERE h.id = ?`, id)
      if (!row || row.status !== 'pending') continue // already reviewed by someone else; skip it
      run(
        ctx.db,
        'UPDATE hour_logs SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?',
        r.decision,
        r.note,
        admin.id,
        ctx.now(),
        id
      )
      updated++
      const was = row.hours === 1 ? 'was' : 'were'
      notify(
        ctx.db,
        ctx.now(),
        row.user_id,
        r.decision === 'approved' ? 'hours_approved' : 'hours_rejected',
        r.decision === 'approved' ? `Hours approved: ${row.title}` : `Hours need changes: ${row.title}`,
        r.decision === 'approved'
          ? `Hi ${row.full_name},\n\nYour ${hoursText(row.hours)} for “${row.title}” ${was} approved. Thank you!`
          : `Hi ${row.full_name},\n\nYour ${hoursText(row.hours)} for “${row.title}” ${was}n’t approved.\nReason: ${r.note}\n\nYou can log them again with the right details.`
      )
      if (r.decision === 'approved') entries.push({ id, notificationId: lastId(ctx.db) })
      audit(ctx.db, ctx.now(), admin.id, r.decision === 'approved' ? 'approve_hours' : 'reject_hours', 'hour_log', id, `${row.full_name}: ${hoursText(row.hours)}, ${row.title}`)
    }
  })
  if (!entries.length) return { updated }
  const undoId = lastId(ctx.db) // last audit entry in this batch
  const batches = recent.get(ctx.db) ?? new Map<number, Approval>()
  const now = Date.now()
  for (const [key, batch] of batches) if (batch.expires <= now) batches.delete(key)
  batches.set(undoId, { adminId: admin.id, expires: now + UNDO_APPROVAL_MS, entries })
  recent.set(ctx.db, batches)
  return { updated, undoId }
}

/** Reverse the whole decision or none of it. A read notice requires a regular reopen with a reason. */
export function undoApproval(ctx: Ctx, input: unknown): void {
  const admin = requireAdmin(ctx)
  const undoId = parse(idSchema, input)
  const batch = recent.get(ctx.db)?.get(undoId)
  const conflict = new AppError('CONFLICT', 'Undo is no longer available. Use Reopen under Approved to check these hours again.')
  if (!batch || batch.adminId !== admin.id || Date.now() >= batch.expires) throw conflict
  tx(ctx.db, () => {
    for (const { id, notificationId } of batch.entries) {
      const row = one<HourRow>(ctx.db, `${HOUR_SELECT}
        WHERE h.id = ? AND h.status = 'approved' AND h.reviewed_by = ?
          AND NOT EXISTS (SELECT 1 FROM audit_log WHERE id > ? AND entity = 'hour_log' AND entity_id = h.id)
          AND EXISTS (SELECT 1 FROM notifications WHERE id = ? AND type = 'hours_approved'
                      AND user_id = h.user_id AND read_at IS NULL)`, id, admin.id, undoId, notificationId)
      if (!row) throw conflict
      run(ctx.db, 'DELETE FROM notifications WHERE id = ?', notificationId)
      run(ctx.db, "UPDATE hour_logs SET status = 'pending', review_note = '', reviewed_by = NULL, reviewed_at = NULL WHERE id = ?", id)
      audit(ctx.db, ctx.now(), admin.id, 'reopen_hours', 'hour_log', id, `Approval undone for ${row.full_name}, ${hoursText(row.hours)}, ${row.title}`)
    }
  })
  recent.get(ctx.db)!.delete(undoId)
}

/** Takes back an approval: the entry waits for review again, stops counting, and the volunteer is told why. */
export function reopenHours(ctx: Ctx, input: unknown): void {
  const admin = requireAdmin(ctx)
  const { id, note } = parse(reopenHoursSchema, input)
  tx(ctx.db, () => {
    const row = one<HourRow>(ctx.db, `${HOUR_SELECT} WHERE h.id = ?`, id)
    if (row?.status !== 'approved') throw new AppError('CONFLICT', 'These hours aren’t approved any more, so there’s nothing to reopen.')
    run(ctx.db, "UPDATE hour_logs SET status = 'pending', review_note = '', reviewed_by = NULL, reviewed_at = NULL WHERE id = ?", id)
    notify(
      ctx.db,
      ctx.now(),
      row.user_id,
      'hours_reopened',
      `Hours being checked again: ${row.title}`,
      `Hi ${row.full_name},\n\nA coordinator is checking your ${hoursText(row.hours)} for “${row.title}” again. Until that’s done, they don’t count.\nReason: ${note}`
    )
    audit(ctx.db, ctx.now(), admin.id, 'reopen_hours', 'hour_log', id, `${row.full_name}: ${hoursText(row.hours)}, ${row.title}. ${note}`)
  })
}

/** Total approved hours for one volunteer. Only approved hours ever count. */
export function approvedTotal(db: Db, userId: number): number {
  return one<{ t: number }>(db, "SELECT COALESCE(SUM(hours), 0) AS t FROM hour_logs WHERE user_id = ? AND status = 'approved'", userId)!.t
}
