/**
 * Install-wide settings and first-run setup. Turnout serves any nonprofit: a fresh install
 * asks for the organization's name and its first coordinator, or loads the example
 * organization instead. The name is shown on sign-in, the sidebar, reports and certificates.
 */
import { one, run, tx, type Db } from '../db'
import { addStarterSkills, clearData, seedDemo } from '../db/seed'
import { AppError } from '@shared/errors'
import { DEFAULT_ORGANIZATION, DEMO_ADMIN, EXAMPLE_ORGANIZATION, type Contact, type SessionUser, type SetupStatus } from '@shared/types'
import { contactSchema, orgNameSchema, setupSchema } from '@shared/schemas'
import { audit } from './log'
import { hashPassword } from './auth'
import { parse, requireAdmin, requireUser, type Ctx } from './context'

const get = (db: Db, key: string): string | undefined => one<{ value: string }>(db, 'SELECT value FROM settings WHERE key = ?', key)?.value

export function putSetting(db: Db, key: string, value: string): void {
  run(db, 'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value)
}

/** Public: the sign-in screen shows it before anyone logs in. */
export function orgName(ctx: Ctx): string {
  return get(ctx.db, 'org_name') ?? DEFAULT_ORGANIZATION
}

export function setOrgName(ctx: Ctx, input: unknown): string {
  const admin = requireAdmin(ctx)
  const { name } = parse(orgNameSchema, input)
  putSetting(ctx.db, 'org_name', name)
  audit(ctx.db, ctx.now(), admin.id, 'Renamed organization', 'settings', null, name)
  return name
}

/** Who volunteers reach when they are late or can't come. Anyone signed in can read it; empty until someone fills it in. */
export function getContact(ctx: Ctx): Contact {
  requireUser(ctx)
  const part = (key: string): string => get(ctx.db, `contact_${key}`) ?? ''
  return { name: part('name'), phone: part('phone'), email: part('email') }
}

export function setContact(ctx: Ctx, input: unknown): Contact {
  const admin = requireAdmin(ctx)
  const contact = parse(contactSchema, input)
  tx(ctx.db, () => {
    for (const [key, value] of Object.entries(contact)) putSetting(ctx.db, `contact_${key}`, value)
    audit(ctx.db, ctx.now(), admin.id, 'update_contact', 'settings', null, Object.values(contact).filter(Boolean).join(', ') || 'Removed')
  })
  return contact
}

export const isExample = (db: Db): boolean => get(db, 'example_data') === '1'

export const hasUsers = (db: Db): boolean => one(db, 'SELECT 1 AS x FROM users LIMIT 1') !== undefined

/** Public: whether this install still needs setting up, and whether it holds the example organization. */
export function setupStatus(ctx: Ctx): SetupStatus {
  return { needed: !hasUsers(ctx.db), example: isExample(ctx.db), orgName: orgName(ctx) }
}

const alreadySetUp = (): AppError => new AppError('FORBIDDEN', 'Turnout is already set up on this computer. Sign in instead.')

/**
 * Public: names the nonprofit and creates its first coordinator, who is then signed in. Runs on an empty install, or
 * replaces the example organization and everything added to it. Never on a real organization, signed in or not, so
 * nobody can use it to make themselves a coordinator there.
 */
export function createOrganization(ctx: Ctx, input: unknown): SessionUser {
  const { db } = ctx
  const data = parse(setupSchema, input)
  const passwordHash = hashPassword(data.password)
  // One transaction, so a failure half-way leaves the example as it was. createUser runs its own, and they don't nest.
  return tx(db, () => {
    // Checked in here, so nothing can change between the check and the delete.
    // Anyone may replace the example, even signed out: its sign-ins are public, so asking for one would protect nothing.
    if (hasUsers(db) && !isExample(db)) throw alreadySetUp()
    clearData(db)
    addStarterSkills(db)
    putSetting(db, 'org_name', data.orgName)
    putSetting(db, 'example_data', '0')
    const id = run(
      db,
      "INSERT INTO users (email, password_hash, role, full_name, created_at) VALUES (?, ?, 'admin', ?, ?)",
      data.email,
      passwordHash,
      data.fullName,
      ctx.now()
    )
    audit(db, ctx.now(), id, 'Set up Turnout', 'settings', null, data.orgName)
    return { id, email: data.email, role: 'admin', fullName: data.fullName }
  })
}

/** Public, first run only: loads the example organization and its demo accounts. */
export function loadExample(ctx: Ctx): null {
  if (hasUsers(ctx.db)) throw alreadySetUp()
  seedDemo(ctx.db)
  return null
}

/**
 * Installs from before first-run setup were always demo-seeded; label them as the example. Only with the demo
 * coordinator there: the example can be replaced, and a setup cut off half-way also has an account and no label.
 */
export function migrateLegacyInstall(db: Db): void {
  if (hasUsers(db) && get(db, 'example_data') === undefined) {
    const demo = one(db, 'SELECT 1 AS x FROM users WHERE email = ?', DEMO_ADMIN.email) !== undefined
    putSetting(db, 'example_data', demo ? '1' : '0')
    if (demo && get(db, 'org_name') === undefined) putSetting(db, 'org_name', EXAMPLE_ORGANIZATION)
  }
}

/** Organizations set up before every new one got the starter skills: add them, unless there are skills already. */
export function backfillSkills(db: Db): void {
  if (get(db, 'example_data') === '0' && !one(db, 'SELECT 1 AS x FROM skills LIMIT 1')) tx(db, () => addStarterSkills(db))
}
