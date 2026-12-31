/**
 * Accounts: sign up, log in, and admin-created admin accounts.
 * Passwords are never stored. We store a salted scrypt hash, which is slow
 * to compute on purpose so stolen hashes are hard to crack.
 */
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { one, run, tx } from '../db'
import { AppError } from '@shared/errors'
import { addVolunteerSchema, createAdminSchema, loginSchema, signupSchema } from '@shared/schemas'
import type { SessionUser } from '@shared/types'
import { type Ctx, parse, requireAdmin } from './context'
import { audit, notify } from './log'
import { FREE_DAY } from '@shared/recommendations'

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const key = scryptSync(password, salt, 64)
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, keyHex] = stored.split('$')
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false
  const expected = Buffer.from(keyHex, 'hex')
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length)
  // timingSafeEqual takes the same time whether the first or last byte differs.
  return timingSafeEqual(actual, expected)
}

interface UserRow {
  id: number
  email: string
  role: 'volunteer' | 'admin'
  full_name: string
  password_hash: string
}

const toSession = (u: UserRow): SessionUser => ({
  id: u.id,
  email: u.email,
  role: u.role,
  fullName: u.full_name
})

/** Creates a user row (and a profile for volunteers). Shared by sign-up, admin creation and the demo seed. */
export function createUser(
  ctx: Ctx,
  input: { fullName: string; email: string; password: string },
  role: 'volunteer' | 'admin',
  /** Runs inside the same transaction, so the account and its first rows commit together. */
  andThen?: (user: SessionUser) => void
): SessionUser {
  if (one(ctx.db, 'SELECT 1 FROM users WHERE email = ?', input.email)) {
    throw new AppError('CONFLICT', 'An account with that email already exists.', {
      email: ctx.user ? 'An account already uses this email.' : 'This email is already registered. Try logging in instead.'
    })
  }
  return tx(ctx.db, () => {
    const id = run(
      ctx.db,
      'INSERT INTO users (email, password_hash, role, full_name, created_at) VALUES (?, ?, ?, ?, ?)',
      input.email,
      hashPassword(input.password),
      role,
      input.fullName,
      ctx.now()
    )
    if (role === 'volunteer') run(ctx.db, 'INSERT INTO volunteer_profiles (user_id) VALUES (?)', id)
    const user: SessionUser = { id, email: input.email, role, fullName: input.fullName }
    andThen?.(user)
    return user
  })
}

const welcome = (ctx: Ctx, user: SessionUser): void =>
  notify(
    ctx.db,
    ctx.now(),
    user.id,
    'welcome',
    'Welcome to Turnout!',
    `Hi ${user.fullName},\n\nThanks for joining. Add your skills and availability on your profile so we can recommend shifts that fit you.`
  )

/** Public sign-up. Always creates a volunteer, so nobody can make themselves an admin. */
export function signup(ctx: Ctx, input: unknown): SessionUser {
  const data = parse(signupSchema, input)
  return createUser(ctx, data, 'volunteer', (user) => {
    // The sign-up answers become the starting profile, so recommendations work from the first visit.
    run(
      ctx.db,
      'UPDATE volunteer_profiles SET interests = ?, hour_goal = ? WHERE user_id = ?',
      JSON.stringify([...new Set(data.interests)]),
      data.hourGoal,
      user.id
    )
    for (const day of new Set(data.freeDays)) {
      run(
        ctx.db,
        'INSERT INTO availability (user_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)',
        user.id,
        day,
        FREE_DAY.start,
        FREE_DAY.end
      )
    }
    welcome(ctx, user)
    audit(ctx.db, ctx.now(), user.id, 'signup', 'user', user.id)
  })
}

export function login(ctx: Ctx, input: unknown): SessionUser {
  const data = parse(loginSchema, input)
  const user = one<UserRow>(ctx.db, 'SELECT * FROM users WHERE email = ?', data.email)
  // Same message whether the email or the password is wrong, so the form
  // doesn't reveal which emails have accounts. It sits under the Password field rather than in a toast:
  // a toast fades in seconds, far from the field, and never marks what to fix.
  if (!user || !verifyPassword(data.password, user.password_hash)) {
    const message = 'That email and password don’t match an account.'
    throw new AppError('UNAUTHORIZED', message, { password: message })
  }
  return toSession(user)
}

/** A coordinator adds someone who can't make their own account. The coordinator picks the first password and tells them. */
export function addVolunteer(ctx: Ctx, input: unknown): SessionUser {
  const actor = requireAdmin(ctx)
  const data = parse(addVolunteerSchema, input)
  return createUser(ctx, data, 'volunteer', (user) => {
    run(ctx.db, 'UPDATE volunteer_profiles SET phone = ? WHERE user_id = ?', data.phone, user.id)
    welcome(ctx, user)
    audit(ctx.db, ctx.now(), actor.id, 'add_volunteer', 'user', user.id, `${user.fullName}, ${user.email}`)
  })
}

export function createAdmin(ctx: Ctx, input: unknown): SessionUser {
  const actor = requireAdmin(ctx)
  const data = parse(createAdminSchema, input)
  return createUser(ctx, data, 'admin', (user) =>
    audit(ctx.db, ctx.now(), actor.id, 'create_admin', 'user', user.id, user.email)
  )
}
