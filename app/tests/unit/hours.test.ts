import { describe, expect, it, vi } from 'vitest'
import { makeWorld } from './helpers'
import { signUp } from '../../src/main/services/signups'
import { approvedTotal, changeHours, hoursForReview, loggableShifts, myHours, withdrawHours, logHours, reopenHours, reviewHours, undoApproval } from '../../src/main/services/hours'
import { issueCertificate, verifyCertificate } from '../../src/main/services/reports'
import { listAudit, markRead, myNotifications } from '../../src/main/services/log'
import { setOrgName } from '../../src/main/services/settings'
import { AppError } from '../../src/shared/errors'

/** A volunteer confirmed for a 3-hour shift that has already ended. */
function finishedShift() {
  const w = makeWorld('2026-11-01T08:00')
  const id = w.activity({ startAt: '2026-11-01T09:00', endAt: '2026-11-01T12:00' })
  const v = w.volunteer()
  signUp(w.as(v), id)
  w.clock.now = '2026-11-01T13:00'
  return { w, id, v }
}

const fieldsOf = (fn: () => unknown): Record<string, string> | undefined => {
  try {
    fn()
  } catch (e) {
    return (e as AppError).fields
  }
  throw new Error('expected an error')
}

describe('hour logging', () => {
  it('logs pending hours for a finished, confirmed shift', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    expect(log.status).toBe('pending')
    expect(approvedTotal(w.db, v.id)).toBe(0) // pending hours don't count
  })

  it('lets a volunteer change or take back their own hours until a coordinator checks them', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    changeHours(w.as(v), { id: log.id, hours: 2.5, note: 'Left early' })
    expect(myHours(w.as(v))[0]).toMatchObject({ hours: 2.5, note: 'Left early', status: 'pending' })
    expect(fieldsOf(() => changeHours(w.as(v), { id: log.id, hours: 4, note: '' }))?.hours).toMatch(/at most 3/)
    const other = w.volunteer()
    expect(() => changeHours(w.as(other), { id: log.id, hours: 1, note: '' })).toThrow(/no longer here/)
    expect(() => withdrawHours(w.as(other), log.id)).toThrow(/no longer here/)
    expect(() => withdrawHours(w.as(w.admin), log.id)).toThrow()

    withdrawHours(w.as(v), log.id)
    expect(myHours(w.as(v))).toEqual([])
    expect(loggableShifts(w.as(v)).map((s) => s.activityId)).toEqual([id])

    const again = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    reviewHours(w.as(w.admin), { ids: [again.id], decision: 'approved', note: '' })
    expect(() => changeHours(w.as(v), { id: again.id, hours: 1, note: '' })).toThrow(/already checked/)
    expect(() => withdrawHours(w.as(v), again.id)).toThrow(/already checked/)
    expect(approvedTotal(w.db, v.id)).toBe(3)
  })

  it('gives the email only when two volunteers have the same name', () => {
    const { w, id, v } = finishedShift()
    logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    expect(hoursForReview(w.as(w.admin))[0]!.sameNameEmail).toBe('')
    const twin = w.volunteer()
    w.db.prepare('UPDATE users SET full_name = (SELECT upper(full_name) FROM users WHERE id = ?) WHERE id = ?').run(v.id, twin.id)
    expect(hoursForReview(w.as(w.admin))[0]!.sameNameEmail).toBe(v.email)
  })

  it('rejects zero, negative, over-24 and non-quarter hours (format checks)', () => {
    const { w, id, v } = finishedShift()
    for (const hours of [0, -2, 25, 1.1]) {
      expect(fieldsOf(() => logHours(w.as(v), { activityId: id, hours, note: '' }))).toHaveProperty(
        'hours'
      )
    }
  })

  it('rejects more hours than the shift lasted (meaning check)', () => {
    const { w, id, v } = finishedShift()
    expect(
      fieldsOf(() => logHours(w.as(v), { activityId: id, hours: 4, note: '' }))?.hours
    ).toMatch(/at most 3/)
  })

  it('rejects hours for a shift that has not ended yet', () => {
    const { w, id, v } = finishedShift()
    w.clock.now = '2026-11-01T11:00'
    expect(() => logHours(w.as(v), { activityId: id, hours: 2, note: '' })).toThrow(
      /after the shift ends/
    )
  })

  it('rejects hours for a shift the volunteer was not confirmed for', () => {
    const { w, id } = finishedShift()
    const stranger = w.volunteer()
    expect(() => logHours(w.as(stranger), { activityId: id, hours: 2, note: '' })).toThrow(
      /confirmed for/
    )
  })

  it('rejects logging the same shift twice', () => {
    const { w, id, v } = finishedShift()
    logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    expect(() => logHours(w.as(v), { activityId: id, hours: 3, note: '' })).toThrow(
      /already logged/
    )
  })
})

describe('approvals and certificates', () => {
  it('approves hours, notifies the volunteer, and counts them', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 2.5, note: '' })
    expect(hoursForReview(w.as(w.admin))[0]).toMatchObject({ shiftHours: 3, hours: 2.5 })
    expect(reviewHours(w.as(w.admin), { ids: [log.id], decision: 'approved', note: '' })).toEqual({
      updated: 1, undoId: expect.any(Number)
    })
    expect(approvedTotal(w.db, v.id)).toBe(2.5)
    expect(myNotifications(w.as(v))[0].type).toBe('hours_approved')
    expect(hoursForReview(w.as(w.admin))).toHaveLength(0)
  })

  it('only lets the approving coordinator quietly undo once, keeping an audit trail', () => {
    const { w, id, v } = finishedShift()
    const admin = w.as(w.admin)
    const log = logHours(w.as(v), { activityId: id, hours: 2.5, note: '' })
    const before = myNotifications(w.as(v))
    const { undoId } = reviewHours(admin, { ids: [log.id], decision: 'approved', note: '' })
    expect(() => undoApproval(w.as(v), undoId)).toThrow(/Only coordinators/)
    expect(() => undoApproval(w.as({ ...w.admin, id: 1234 }), undoId)).toThrow(/Undo/)
    undoApproval(admin, undoId)
    expect(approvedTotal(w.db, v.id)).toBe(0)
    expect(hoursForReview(admin)).toEqual([log])
    expect(myNotifications(w.as(v))).toEqual(before)
    expect(listAudit(admin)[0]).toMatchObject({ entityId: log.id, detail: expect.stringContaining('Approval undone') })
    expect(() => undoApproval(admin, undoId)).toThrow(/Undo/)
  })

  it('refuses stale approvals, including one reopened and approved again in the same minute', () => {
    const { w, id, v } = finishedShift()
    const admin = w.as(w.admin)
    const log = logHours(w.as(v), { activityId: id, hours: 2, note: '' })
    const approve = () => reviewHours(admin, { ids: [log.id], decision: 'approved', note: '' }).undoId
    const old = approve()
    reopenHours(admin, { id: log.id, note: 'Check this' })
    expect(() => undoApproval(admin, old)).toThrow(/Undo/)
    const fresh = approve()
    expect(() => undoApproval(admin, old)).toThrow(/Undo/)
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 16_000)
    try {
      expect(() => undoApproval(admin, fresh)).toThrow(/Undo/)
    } finally {
      clock.mockRestore()
    }
    expect(approvedTotal(w.db, v.id)).toBe(2)
  })

  it('rolls back the whole undo if any volunteer has read their notice', () => {
    const { w, id, v } = finishedShift()
    const admin = w.as(w.admin)
    const other = w.volunteer()
    w.clock.now = '2026-11-01T08:00'
    signUp(w.as(other), id)
    w.clock.now = '2026-11-01T13:00'
    const ids = [v, other].map((user) => logHours(w.as(user), { activityId: id, hours: 1, note: '' }).id)
    const { undoId } = reviewHours(admin, { ids, decision: 'approved', note: '' })
    markRead(w.as(other), [])
    expect(() => undoApproval(admin, undoId)).toThrow(/Undo/)
    expect(hoursForReview(admin, 'approved')).toHaveLength(2)
    expect(myNotifications(w.as(v))[0]?.type).toBe('hours_approved')
  })

  it('requires a reason to reject, and lets the volunteer log again afterwards', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    expect(
      fieldsOf(() => reviewHours(w.as(w.admin), { ids: [log.id], decision: 'rejected', note: '' }))
    ).toHaveProperty('note')
    reviewHours(w.as(w.admin), { ids: [log.id], decision: 'rejected', note: 'You left early' })
    expect(logHours(w.as(v), { activityId: id, hours: 2, note: '' }).status).toBe('pending')
  })

  it('skips entries that were already reviewed', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    reviewHours(w.as(w.admin), { ids: [log.id], decision: 'approved', note: '' })
    expect(
      reviewHours(w.as(w.admin), { ids: [log.id], decision: 'rejected', note: 'Changed my mind' })
    ).toEqual({ updated: 0 })
    expect(approvedTotal(w.db, v.id)).toBe(3)
  })

  it('reopens approved hours with a reason: they stop counting, the volunteer is told, and they can be reviewed again', () => {
    const { w, id, v } = finishedShift()
    const admin = w.as(w.admin)
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    expect(() => reopenHours(admin, { id: log.id, note: 'Not approved yet' })).toThrow(/aren’t approved/)
    reviewHours(admin, { ids: [log.id], decision: 'approved', note: '' })
    expect(() => reopenHours(admin, { id: log.id, note: '' })).toThrow()
    reopenHours(admin, { id: log.id, note: 'Wrong person' })
    expect(approvedTotal(w.db, v.id)).toBe(0)
    expect(myNotifications(w.as(v))[0]!.body).toContain('Reason: Wrong person')
    expect(reviewHours(admin, { ids: [log.id], decision: 'approved', note: '' })).toMatchObject({ updated: 1 })
  })

  it('shows the same certificate again until the hours change', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    reviewHours(w.as(w.admin), { ids: [log.id], decision: 'approved', note: '' })
    const first = issueCertificate(w.as(v))
    w.clock.now = '2026-12-20T09:00'
    expect(issueCertificate(w.as(w.admin), v.id)).toEqual(first)
    setOrgName(w.as(w.admin), { name: 'Renamed Food Bank' })
    expect(issueCertificate(w.as(v)).code).not.toBe(first.code)
  })

  it('issues a certificate with a code an admin can verify', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    reviewHours(w.as(w.admin), { ids: [log.id], decision: 'approved', note: '' })
    const cert = issueCertificate(w.as(v))
    expect(cert.totalHours).toBe(3)
    expect(cert.code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    expect(verifyCertificate(w.as(w.admin), cert.code.toLowerCase()).volunteerName).toBe(v.fullName)
  })

  it('verifies to the names as printed, after the volunteer and the organization are renamed', () => {
    const { w, id, v } = finishedShift()
    const log = logHours(w.as(v), { activityId: id, hours: 3, note: '' })
    reviewHours(w.as(w.admin), { ids: [log.id], decision: 'approved', note: '' })
    const cert = issueCertificate(w.as(v))
    w.db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run('Someone Else', v.id)
    setOrgName(w.as(w.admin), { name: 'Renamed Food Bank' })
    const verified = verifyCertificate(w.as(w.admin), cert.code)
    expect(verified.volunteerName).toBe(cert.volunteerName)
    expect(verified.organization).toBe(cert.organization)
  })

  it('verifies to exactly the printed list, even after an approval in the same minute', () => {
    const w = makeWorld('2026-11-01T08:00')
    const v = w.volunteer()
    const ids = [
      w.activity({ startAt: '2026-11-01T09:00', endAt: '2026-11-01T10:00' }),
      w.activity({ startAt: '2026-11-01T10:30', endAt: '2026-11-01T12:00' })
    ]
    ids.forEach((id) => signUp(w.as(v), id))
    w.clock.now = '2026-11-01T13:00'
    const [first, second] = ids.map((id) =>
      logHours(w.as(v), { activityId: id, hours: 1, note: '' })
    )
    reviewHours(w.as(w.admin), { ids: [first!.id], decision: 'approved', note: '' })
    const cert = issueCertificate(w.as(v))
    reviewHours(w.as(w.admin), { ids: [second!.id], decision: 'approved', note: '' }) // same minute
    expect(verifyCertificate(w.as(w.admin), cert.code).totalHours).toBe(cert.totalHours)
  })

  it('refuses a certificate with no approved hours', () => {
    const { w, v } = finishedShift()
    expect(() => issueCertificate(w.as(v))).toThrow(/at least one approved/)
  })
})
