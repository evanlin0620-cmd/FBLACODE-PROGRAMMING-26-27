/**
 * Sign-in details after sign-up: anyone changes their own email and password by typing the current one,
 * and a coordinator sets a new password for a volunteer who forgot theirs.
 */
import { one, run, type Db } from '../db'
import { AppError } from '@shared/errors'
import { accountSchema, changePasswordSchema, resetPasswordSchema } from '@shared/schemas'
import { DEMO_ADMIN, DEMO_VOLUNTEER, type SessionUser } from '@shared/types'
import { hashPassword, verifyPassword } from './auth'
import { type Ctx, parse, requireAdmin, requireUser } from './context'
import { audit, notify } from './log'
import { isExample } from './settings'

/** The sign-in screen's "Try as…" buttons use these two accounts, so in the example they stay as they are. */
function keepExampleSignIns(db: Db, email: string): void {
  if (isExample(db) && [DEMO_ADMIN.email, DEMO_VOLUNTEER.email].includes(email)) {
    throw new AppError('CONFLICT', 'The example’s two “Try as…” accounts keep their sign-in details. Any other account can change them.')
  }
}

function requireCurrentPassword(ctx: Ctx, userId: number, password: string): void {
  const { password_hash } = one<{ password_hash: string }>(ctx.db, 'SELECT password_hash FROM users WHERE id = ?', userId)!
  if (!verifyPassword(password, password_hash)) {
    const message = 'That isn’t your current password.'
    throw new AppError('VALIDATION', message, { currentPassword: message })
  }
}

export function updateAccount(ctx: Ctx, input: unknown): SessionUser {
  const user = requireUser(ctx)
  const data = parse(accountSchema, input)
  keepExampleSignIns(ctx.db, user.email)
  requireCurrentPassword(ctx, user.id, data.currentPassword)
  if (one(ctx.db, 'SELECT 1 FROM users WHERE email = ? AND id <> ?', data.email, user.id)) {
    throw new AppError('CONFLICT', 'Another account uses that email.', { email: 'Another account uses this email.' })
  }
  run(ctx.db, 'UPDATE users SET full_name = ?, email = ? WHERE id = ?', data.fullName, data.email, user.id)
  audit(ctx.db, ctx.now(), user.id, 'update_account', 'user', user.id, `${data.fullName}, ${data.email}`)
  return { ...user, fullName: data.fullName, email: data.email }
}

export function changePassword(ctx: Ctx, input: unknown): void {
  const user = requireUser(ctx)
  const data = parse(changePasswordSchema, input)
  keepExampleSignIns(ctx.db, user.email)
  requireCurrentPassword(ctx, user.id, data.currentPassword)
  run(ctx.db, 'UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(data.password), user.id)
  audit(ctx.db, ctx.now(), user.id, 'change_password', 'user', user.id)
}

export function resetVolunteerPassword(ctx: Ctx, input: unknown): void {
  const admin = requireAdmin(ctx)
  const { userId, password } = parse(resetPasswordSchema, input)
  const v = one<{ full_name: string; email: string }>(ctx.db, "SELECT full_name, email FROM users WHERE id = ? AND role = 'volunteer'", userId)
  if (!v) throw new AppError('NOT_FOUND', 'That volunteer doesn’t exist.')
  keepExampleSignIns(ctx.db, v.email)
  run(ctx.db, 'UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(password), userId)
  notify(
    ctx.db,
    ctx.now(),
    userId,
    'password_reset',
    'Your password was reset',
    `Hi ${v.full_name},\n\n${admin.fullName} set a new password for your account. Choose your own: click your name at the bottom left, then My account.`
  )
  audit(ctx.db, ctx.now(), admin.id, 'reset_password', 'user', userId, v.full_name)
}
