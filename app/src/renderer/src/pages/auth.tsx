/**
 * First-run setup, log in and sign up. A fresh install opens on Welcome: name the nonprofit and create its
 * first coordinator, or open the example organization as either role. Public sign-up always creates a
 * volunteer account; admins are added by another admin in Settings.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Bus,
  Car,
  CarTaxiFront,
  Check,
  Eye,
  EyeOff,
  Footprints,
  Lock,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import { BrandMark } from '@/components/brand-mark'
import { cn, withViewTransition } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { TypeMark } from '@/components/activity'
import { TYPE_STYLE } from '@/lib/activity-style'
import { TallyMarks } from '@/components/journey'
import { Loader } from '@/components/page'
import { Slots } from '@/components/slots'
import { useLiveCheck, useMutation, useQuery } from '@/lib/hooks'
import { loginSchema, setupSchema, signupSchema } from '@shared/schemas'
import { useSession } from '@/lib/session'
import { fmtDay, fmtHours, fmtRange, fmtTime, spotsLabel, tallyUnit } from '@/lib/format'
import { FREE_DAY, scoreActivity } from '@shared/recommendations'
import { hoursBetween } from '@shared/time'
import {
  ACTIVITY_TYPES,
  EXAMPLE_ORGANIZATION,
  WEEKDAYS,
  type Activity,
  type ActivityType,
  type SessionUser
} from '@shared/types'
import { step } from '@/lib/motion'

/** The example organization's two accounts (src/main/db/seed.ts). Offered only while the example is loaded. */
const DEMO = {
  volunteer: { email: 'maria@servehub.test', password: 'Volunteer2026' },
  admin: { email: 'admin@servehub.test', password: 'ServeHub2026' }
}

function Brand({ className }: { className?: string }): React.JSX.Element {
  return (
    <p className={cn('flex items-center gap-2 text-[17px] font-medium', className)}>
      <BrandMark size={24} />
      Turnout
    </p>
  )
}

const SHEET = ['Maria Lopez', 'James Carter', 'Aisha Rahman', 'Tom Nguyen', '', '']
const NAMES = SHEET.filter(Boolean)

/** The sheet fills itself once per app session; after that (and with reduced motion) it simply shows filled. */
let sheetPlayed = false

/**
 * The one moment on the screen: a clipboard and sign-up sheet, built in code so it stays sharp and offline.
 * Each name writes itself in at an even pen speed; the moment it lands, its slot mark fills and the count drops.
 */
function Clipboard(): React.JSX.Element {
  const [play] = useState(
    () => !sheetPlayed && !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [landed, setLanded] = useState(play ? 0 : NAMES.length)
  useEffect(() => {
    sheetPlayed = true
  }, [])
  return (
    // A picture of the product: one short description for screen readers instead of every line of the sheet.
    <div
      role="img"
      aria-label={`Example sign-up sheet for Creek Cleanup with ${NAMES.length} of ${SHEET.length} spots filled`}
      className={cn(
        'relative mx-auto w-full max-w-[340px] -rotate-1 rounded-2xl bg-[linear-gradient(180deg,#c9a57b,#bb9568)] p-4 pt-8 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_18px_40px_-14px_rgb(40_25_10/0.5)]',
        play && 'animate-settle'
      )}
    >
      <div className="absolute top-[-12px] left-1/2 h-10 w-28 -translate-x-1/2 rounded-lg bg-[linear-gradient(180deg,#e4e4e4,#a9a9a9)] shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_2px_4px_rgb(0_0_0/0.25)]">
        <div className="mx-auto mt-2.5 h-2 w-14 rounded-full bg-[#8f8f8f] shadow-[inset_0_1px_1px_rgb(0_0_0/0.35)]" />
      </div>
      {/* The sheet is paper in both themes: it is an object on the desk, not a surface of the app. */}
      <div className="rounded-[4px] bg-[#fffdf8] px-5 pt-4 pb-3 text-[#1f1b16] shadow-[0_1px_2px_rgb(0_0_0/0.1)]">
        <p className="font-mono text-[11px] text-[#5e554a]">Volunteer sign-up sheet</p>
        <p className="mt-0.5 font-serif text-[22px] leading-tight">Creek Cleanup</p>
        <p className="mt-0.5 text-xs text-[#5e554a]">Sat, Dec 5, 8:00 AM to 12:00 PM</p>
        <ol className="mt-3">
          {SHEET.map((name, i) => (
            <li key={i} className="flex h-7 items-end gap-3 border-b border-[#ddd5c6] pb-1">
              <span className="w-4 font-mono text-[11px] text-[#5e554a] tabular-nums">{i + 1}</span>
              {name && (
                <span
                  className={cn(
                    'font-hand text-[17px] leading-none text-[#26387a]',
                    play && 'animate-write'
                  )}
                  style={play ? { animationDelay: `${step('sign', i)}ms` } : undefined}
                  onAnimationEnd={() => setLanded((n) => Math.max(n, i + 1))}
                >
                  {name}
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-3 flex items-center justify-between">
          <span className="relative flex gap-[3px]">
            {SHEET.map((_, i) => (
              <span
                key={i}
                className="relative h-3 w-1.5 overflow-hidden rounded-[2px] bg-[#e2e2e2]"
              >
                {/* Fills from the bottom when its name lands. */}
                <span
                  className={cn(
                    'absolute inset-0 origin-bottom bg-[#404040] transition-transform duration-change ease-snappy',
                    i < landed ? 'scale-y-100' : 'scale-y-0'
                  )}
                />
              </span>
            ))}
            {landed === NAMES.length && (
              // The fifth stroke of a tally, as in the Turnout mark: once every name is in, the sheet is counted.
              <span
                aria-hidden
                className={cn(
                  'absolute top-1/2 left-[-3px] h-[2px] w-[39px] -translate-y-1/2 -rotate-[24deg] rounded-full bg-[#1d6a42]',
                  play && 'animate-strike'
                )}
              />
            )}
          </span>
          <span className="font-mono text-[11px] text-[#5e554a] tabular-nums">
            <span key={landed} className={cn('inline-block', play && landed > 0 && 'animate-tick')}>
              {SHEET.length - landed}
            </span>{' '}
            spots left
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * The example organization's two accounts, one click each. On a fresh install the click loads the example first.
 * Example data is labelled as such wherever it shows, so a real nonprofit never mistakes it for its own.
 */
function ExampleRoles(): React.JSX.Element {
  const { needsSetup, refreshSetup } = useSession()
  const login = useMutation('auth.login')
  const load = useMutation('setup.example')
  const land = useLanding()
  const [opening, setOpening] = useState<'volunteer' | 'admin' | null>(null)
  const open = async (role: 'volunteer' | 'admin'): Promise<void> => {
    setOpening(role)
    if (needsSetup && (await load.run(undefined)) === undefined) return setOpening(null)
    if (needsSetup) await refreshSetup()
    const u = await login.run(DEMO[role])
    if (u) land(u)
    else setOpening(null)
  }
  const roles = [
    {
      role: 'volunteer' as const,
      initials: 'ML',
      title: 'Try as a volunteer',
      who: 'Maria Lopez finds shifts and logs hours'
    },
    {
      role: 'admin' as const,
      initials: 'DW',
      title: 'Try as a coordinator',
      who: 'Dana Whitfield approves hours and reports impact'
    }
  ]
  return (
    <section aria-labelledby="example-org" className="grid gap-2">
      <p id="example-org" className="flex flex-wrap items-center gap-2 text-sm text-paper-ink-2">
        {EXAMPLE_ORGANIZATION}
        <span className="rounded bg-warning-bg px-1.5 text-xs leading-5 font-medium text-warning">
          Example data
        </span>
      </p>
      {roles.map((r) => (
        <button
          key={r.role}
          type="button"
          disabled={opening !== null}
          onClick={() => void open(r.role)}
          className="group flex items-center gap-3.5 rounded-xl border border-paper-ink/15 bg-paper-ink/[0.04] px-4 py-3 text-left transition-[border-color,background-color,scale] duration-feedback ease-snappy hover:border-paper-ink/30 hover:bg-paper-ink/[0.07] not-focus-visible:active:scale-[0.97] disabled:opacity-60"
        >
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-paper-ink/10 text-xs font-medium"
            aria-hidden
          >
            {r.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium">
              {opening === r.role ? 'Opening…' : r.title}
            </span>
            <span className="block truncate text-[13px] text-paper-ink-2">{r.who}</span>
          </span>
          <ArrowRight
            className="size-4 shrink-0 text-paper-ink-2 transition-transform duration-feedback ease-snappy group-hover:translate-x-0.5"
            strokeWidth={1.5}
            aria-hidden
          />
        </button>
      ))}
    </section>
  )
}

function AuthFrame({
  title,
  subtitle,
  children,
  footer,
  hero,
  aside,
  wide,
  anchored
}: {
  title: string
  subtitle: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Replaces the clipboard panel on the left. */
  hero?: ReactNode
  /** Under the sheet on the left: the example organization's accounts, when they are on offer. */
  aside?: ReactNode
  wide?: boolean
  /** Pin the form's top instead of centring it, so an error line grows downward and nothing jumps. */
  anchored?: boolean
}): React.JSX.Element {
  return (
    <main className="grid min-h-svh md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <section
        className="relative hidden flex-col overflow-hidden bg-paper px-12 pt-10 text-paper-ink md:sticky md:top-0 md:flex md:h-svh [@media(max-height:720px)]:pt-6"
        aria-label="About Turnout"
      >
        {hero ?? (
          <>
            <Brand />
            <p className="mt-10 max-w-[30rem] font-serif text-[44px] [@media(max-height:720px)]:mt-6 leading-[1.04] tracking-[-0.02em] lg:text-[52px]">
              Every shift’s sign-up sheet, in one place
            </p>
            {/* With the example on offer the sheet explains enough, so this line gives it the room. */}
            <p
              className={cn(
                'mt-5 max-w-[28rem] text-[17px] leading-7 text-paper-ink-2 [@media(max-height:720px)]:hidden',
                aside && 'hidden'
              )}
            >
              For any nonprofit’s volunteer program. Volunteers pick shifts and log their hours;
              coordinators approve them and see what the hours added up to.
            </p>
            {/* Under 720px tall (the 960x640 minimum) the explainer hides; with the example on offer, the sheet steps aside too. */}
            <div
              className={cn(
                'grid flex-1 place-items-center py-6 [@media(max-height:720px)]:py-4',
                // At 1280x800 the sheet plus both example tiles ran ~30px past the window; the sheet shrinks first.
                aside &&
                  '[@media(max-height:760px)]:hidden [@media(max-height:880px)]:py-3 [@media(max-height:880px)]:[zoom:0.84]'
              )}
            >
              <Clipboard />
            </div>
            {aside && (
              <div className="mt-auto pt-6 pb-10 [@media(max-height:720px)]:pb-6">{aside}</div>
            )}
          </>
        )}
      </section>
      <section
        className={cn(
          'flex flex-col bg-card px-6 py-10 md:px-12 lg:px-16',
          // shortcut: 214px is half the sign-in block's height, so it sits where centring put it; retune if that form grows.
          anchored ? 'justify-start pt-[max(40px,calc(50svh-214px))]' : 'justify-center'
        )}
      >
        <div className={cn('mx-auto w-full', wide ? 'max-w-[440px]' : 'max-w-[360px]')}>
          <Brand className="mb-8 md:hidden" />
          <h1 className="text-2xl font-medium">{title}</h1>
          <p className="mt-1 mb-8 text-sm text-text-2">{subtitle}</p>
          {children}
          {footer && <p className="mt-4 text-center text-sm text-text-2">{footer}</p>}
        </div>
        <p className="mx-auto mt-16 flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" strokeWidth={1.5} aria-hidden /> Works offline. Your data stays
          on this computer
        </p>
      </section>
    </main>
  )
}

function Org(): React.JSX.Element {
  const { org } = useSession()
  return (
    <span className="font-medium text-foreground">
      {org}
      {org === EXAMPLE_ORGANIZATION && (
        <span className="ml-1.5 rounded bg-warning-bg px-1.5 align-middle text-xs leading-5 font-medium text-warning">
          Example data
        </span>
      )}
    </span>
  )
}

function useLanding(): (u: SessionUser) => void {
  const { setUser } = useSession()
  const navigate = useNavigate()
  return (u) => {
    setUser(u)
    // Same `welcome` flag as PublicOnly's redirect, so whichever navigation lands last still plays the entrance.
    navigate(u.role === 'admin' ? '/admin' : '/dashboard', {
      replace: true,
      state: { welcome: true }
    })
  }
}

export function LoginPage(): React.JSX.Element {
  const { example } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation('auth.login')
  const land = useLanding()
  const check = useLiveCheck(loginSchema, { email, password }, login.fieldErrors)

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await login.run({ email, password })
    if (u) land(u)
  }

  return (
    <AuthFrame
      title="Sign in"
      subtitle={
        <>
          to <Org />. Volunteers and coordinators use the same sign-in.
        </>
      }
      aside={example ? <ExampleRoles /> : undefined}
      anchored
      footer={
        <>
          New here?{' '}
          <Link
            to="/signup"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-4">
          <FormField label="Email" error={check.error('email')}>
            {(p) => (
              <Input
                {...p}
                type="email"
                autoComplete="username"
                onBlur={check.touch('email')}
                autoFocus
                value={email}
                placeholder="you@example.com"
                onChange={(e) => {
                  setEmail(e.target.value)
                  login.clearField('email')
                }}
              />
            )}
          </FormField>
          <FormField label="Password" error={check.error('password')}>
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="current-password"
                onBlur={check.touch('password')}
                value={password}
                placeholder="Enter your password"
                onChange={(e) => {
                  setPassword(e.target.value)
                  login.clearField('password')
                }}
              />
            )}
          </FormField>
          <Button type="submit" className="mt-1 h-10 w-full" pending={login.pending}>
            Sign in
          </Button>
        </FieldGroup>
      </form>
    </AuthFrame>
  )
}

/** First run: name the nonprofit and create its first coordinator, or open the example organization. */
export function WelcomePage(): React.JSX.Element {
  const { refreshSetup } = useSession()
  const [form, setForm] = useState({
    orgName: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const create = useMutation('setup.create')
  const check = useLiveCheck(setupSchema, form, create.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const land = useLanding()
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    create.clearField(k)
  }
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await create.run(form)
    if (!u) return
    await refreshSetup()
    toast.success(`${form.orgName.trim()} is set up`, {
      description: 'Add activities, then share Turnout with your volunteers.'
    })
    land(u)
  }

  return (
    <AuthFrame
      title="Set up your organization"
      subtitle="Create the first coordinator account. Volunteers make their own accounts later."
      aside={<ExampleRoles />}
      wide
    >
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-4">
          <FormField label="Organization name" error={check.error('orgName')}>
            {(p) => (
              <Input
                {...p}
                autoFocus
                autoComplete="organization"
                value={form.orgName}
                placeholder="Eastside Food Shelf"
                onChange={set('orgName')}
                onBlur={check.touch('orgName')}
              />
            )}
          </FormField>
          {/* Name and email share a row, as on sign-up, so Create organization fits a 960x640 window. */}
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Your name" error={check.error('fullName')}>
              {(p) => (
                <Input
                  {...p}
                  autoComplete="name"
                  value={form.fullName}
                  onChange={set('fullName')}
                  onBlur={check.touch('fullName')}
                />
              )}
            </FormField>
            <FormField label="Email" error={check.error('email')}>
              {(p) => (
                <Input
                  {...p}
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  placeholder="you@example.org"
                  onChange={set('email')}
                  onBlur={check.touch('email')}
                />
              )}
            </FormField>
          </div>
          <FormField
            label="Password"
            error={check.error('password')}
            hint="At least 8 characters, with a letter and a number."
          >
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                onBlur={check.touch('password')}
              />
            )}
          </FormField>
          <FormField label="Confirm password" error={check.error('confirmPassword')}>
            {(p) => (
              <Input
                {...p}
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                onBlur={check.touch('confirmPassword')}
              />
            )}
          </FormField>
          <Button type="submit" className="mt-1 h-10 w-full" pending={create.pending}>
            Create organization
          </Button>
        </FieldGroup>
      </form>
    </AuthFrame>
  )
}

/** Mon to Sun on screen; the numbers are the app's weekdays (0 = Sunday). */
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** A round or pill toggle for the two sign-up questions. */
function Toggle({
  on,
  onClick,
  label,
  children,
  round
}: {
  on: boolean
  onClick: () => void
  label?: string
  children: ReactNode
  round?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'h-8 border text-sm transition-[background-color,border-color,color,scale] duration-feedback ease-snappy not-focus-visible:active:scale-[0.97]',
        round ? 'w-8 rounded-full' : 'flex items-center gap-1.5 rounded-full px-3',
        on
          ? 'border-foreground/25 bg-foreground/[0.06] font-medium text-foreground'
          : 'bg-card text-text-2 hover:border-input hover:text-foreground'
      )}
    >
      {on && !round && <Check className="size-3.5" strokeWidth={2.5} aria-hidden />}
      {children}
    </button>
  )
}

/** The three password rules the app enforces, filled in as they're met. */
const RULES: [string, (p: string) => boolean][] = [
  ['8+ characters', (p) => p.length >= 8],
  ['a letter', (p) => /[a-z]/i.test(p)],
  ['a number', (p) => /\d/.test(p)]
]
function Strength({ value }: { value: string }): React.JSX.Element {
  const missing = RULES.filter(([, ok]) => !ok(value)).map(([label]) => label)
  return (
    <>
      <span className="flex max-w-40 gap-1" aria-hidden>
        {RULES.map(([label], i) => (
          <span
            key={label}
            className={cn(
              'h-0.5 flex-1 rounded-full transition-colors duration-change',
              i < 3 - missing.length ? 'bg-primary' : 'bg-track'
            )}
          />
        ))}
      </span>
      <span className="mt-1.5 block">
        {missing.length ? `Still needs ${missing.join(', ')}` : 'Strong enough'}
      </span>
    </>
  )
}

/** How someone might get to a shift, said back in the plan line. */
const TRAVEL: { label: string; Icon: LucideIcon; said: string }[] = [
  { label: 'Walk', Icon: Footprints, said: 'walking' },
  { label: 'Bike', Icon: Bike, said: 'by bike' },
  { label: 'Bus', Icon: Bus, said: 'by bus' },
  { label: 'Ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { label: 'Drive', Icon: Car, said: 'driving' }
]
const COMPANY: { label: string; Icon: LucideIcon; said: string }[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]
/** Season goals offered at sign-up; 20 is the profile default, so skipping changes nothing. */
const GOALS = [10, 20, 40, 60]
const DEFAULT_GOAL = 20

const LONG_DAY = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'short',
  day: 'numeric'
})
/** "Saturday, Dec 19 · 9:00 AM at St. Mark's Kitchen" */
const sayWhen = (a: Activity): string =>
  `${LONG_DAY.format(new Date(a.startAt))} · ${fmtRange(a.startAt, a.endAt)} at ${a.location}`
const isFull = (a: Activity): boolean => a.confirmed >= a.capacity

/** A big tappable answer for the plan questions. */
function Choice({
  on,
  onClick,
  Icon,
  children
}: {
  on: boolean
  onClick: () => void
  Icon: LucideIcon
  children: ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border text-sm transition-[background-color,border-color,color,scale] duration-feedback ease-snappy not-focus-visible:active:scale-[0.97]',
        on
          ? 'border-foreground/25 bg-foreground/[0.06] font-medium text-foreground'
          : 'bg-card text-text-2 hover:border-input hover:text-foreground'
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      {children}
    </button>
  )
}

/**
 * The picked shift, honest about what it is: nothing is reserved until the account exists, and a full shift is a
 * place in line, never a "spot". `fresh` is the one motion moment (the green stroke and your mark landing).
 */
function PickedCard({
  a,
  fresh,
  onChange
}: {
  a: Activity
  fresh?: boolean
  onChange: () => void
}): React.JSX.Element {
  const full = isFull(a)
  return (
    <section
      aria-label="Your pick"
      className={cn(
        'relative overflow-hidden rounded-2xl border bg-card p-4',
        fresh && 'animate-flash'
      )}
    >
      <span
        aria-hidden
        className={cn('absolute inset-x-0 top-0 h-1 bg-primary', fresh && 'animate-strike')}
      />
      <div className="flex items-start gap-3">
        <TypeMark type={a.type} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-medium">{a.title}</h2>
          <p className="mt-0.5 text-sm text-text-2">{sayWhen(a)}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onChange}>
          Change
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        {full ? (
          <span className={cn('text-sm text-waiting-fg', fresh && 'inline-block animate-tick')}>
            Full · you’d be #{a.waitlisted + 1} on the waitlist
          </span>
        ) : (
          <>
            <Slots
              filled={a.confirmed + 1}
              total={a.capacity}
              label={`You’d be #${a.confirmed + 1} of ${a.capacity}`}
              lastClassName={cn('bg-primary', fresh && 'animate-tick')}
            />
            <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
              You’d be #{a.confirmed + 1} of {a.capacity}
            </span>
          </>
        )}
      </div>
    </section>
  )
}

type Stage = 'pick' | 'plan' | 'goal' | 'account'
const STAGE_LABEL: Record<Stage, string> = {
  pick: 'Pick a shift',
  plan: 'Make the plan',
  goal: 'Set a goal',
  account: 'Create your account'
}

/**
 * Sign-up, shift first (the onboarding prototype's winner, prototypes/onboarding/VERDICT.md): pick a real shift in
 * one tap, say how you'll get there, choose a season goal, and only then create the account, which signs you up.
 * Nothing is written until that last step. Skipping the shift is always one click away.
 */
export function SignupPage(): React.JSX.Element {
  const deck = useQuery('activities.preview')
  const [stage, setStage] = useState<Stage>('pick')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<Activity | null>(null)
  const [fresh, setFresh] = useState(false) // the picked card's arrival, once per pick
  const [travel, setTravel] = useState<string | null>(null)
  const [company, setCompany] = useState<string | null>(null)
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const head = useRef<HTMLHeadingElement>(null)
  // What the person narrowed the list by becomes their starting profile, as the two questions used to.
  const input = {
    ...form,
    confirmPassword: form.password,
    interests: types,
    freeDays: days,
    hourGoal: goal
  }
  const check = useLiveCheck(signupSchema, input, signup.fieldErrors)

  const skipped = stage !== 'pick' && !picked
  const stages: Stage[] = skipped
    ? ['pick', 'goal', 'account']
    : ['pick', 'plan', 'goal', 'account']
  const step = stages.indexOf(stage)
  // Each stage is a new screen: focus its heading so keyboard and screen-reader users start there.
  useEffect(() => {
    if (step > 0) head.current?.focus()
  }, [step])

  const flip = <V,>(list: V[], v: V): V[] =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  const narrowed = types.length + days.length > 0
  const profile = (i: ActivityType[], d: number[]): Parameters<typeof scoreActivity>[1] => ({
    skills: [],
    interests: i,
    availability: d.map((weekday) => ({ weekday, ...FREE_DAY }))
  })
  const open = deck.data ?? []
  // Soonest first; once the chips are used, the same scoring the dashboard uses puts fits on top. A row "matches"
  // only when it scores above what someone with no picks would get.
  const rows = open
    .map((a) => ({
      a,
      s: scoreActivity(a, profile(types, days)).score,
      base: scoreActivity(a, profile([], [])).score
    }))
    .sort((x, y) => (narrowed ? y.s - x.s : 0) || x.a.startAt.localeCompare(y.a.startAt))
    .slice(0, 8)
  const typesIn = ACTIVITY_TYPES.filter((t) => open.some((a) => a.type === t))
  const daysIn = WEEK.filter((d) => open.some((a) => new Date(a.startAt).getDay() === d))
  const rerank = (fn: () => void): void => void withViewTransition(async () => flushSync(fn))

  const pick = (a: Activity | null): void => {
    setPicked(a)
    setFresh(a !== null)
    setStage(a ? 'plan' : 'goal')
  }
  // Two taps to change your mind: Change, then pick another.
  const change = (): void => {
    setPicked(null)
    setStage('pick')
  }
  const back = (): void => {
    if (stage === 'plan') setPicked(null)
    setStage(stages[step - 1])
  }
  const said = [
    TRAVEL.find((t) => t.label === travel)?.said,
    COMPANY.find((c) => c.label === company)?.said
  ]
  const missing = [!travel && 'how you’ll get there', !company && 'who’s coming'].filter(Boolean)
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await signup.run(input)
    if (!u) return
    // The account (and its session) exists now, so the pick goes through the normal sign-up rules.
    const r = picked ? await join.run(picked.id) : undefined
    const plan = picked && travel ? ` Your plan: ${sayWhen(picked)}, ${said.join(', ')}.` : ''
    if (r && picked)
      toast.success(
        r.status === 'confirmed'
          ? `Account created. You’re signed up for ${picked.title}`
          : `Account created. You’re #${r.position} on the waitlist for ${picked.title}`,
        { description: plan.trim() || undefined }
      )
    else toast.success('Account created')
    land(u)
  }

  const heading = (text: string): React.JSX.Element => (
    <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
      {text}
    </h1>
  )

  return (
    <div className="h-svh overflow-y-auto bg-background pb-12 [scrollbar-gutter:stable]">
      <div className="mx-auto w-full max-w-3xl px-8 pt-6">
        <header className="flex items-center justify-between">
          <Brand />
          {step > 0 ? (
            <Button variant="ghost" size="sm" onClick={back}>
              <ArrowLeft aria-hidden /> Back
            </Button>
          ) : (
            <Link
              to="/login"
              className="text-sm text-text-2 underline-offset-4 hover:text-foreground hover:underline"
            >
              Already have an account? <span className="font-medium text-foreground">Sign in</span>
            </Link>
          )}
        </header>
        <ol aria-label="Sign-up progress" className="mt-4 flex gap-1.5">
          {stages.map((s, i) => (
            <li
              key={s}
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'h-1 flex-1 rounded-full transition-colors duration-change',
                i <= step ? 'bg-primary' : 'bg-track'
              )}
            >
              <span className="sr-only">{STAGE_LABEL[s]}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground tabular-nums">
          {step + 1} of {stages.length} · {STAGE_LABEL[stage]}
        </p>

        {stage === 'pick' && (
          <main className="mt-5 animate-page">
            <h1 className="text-xl font-medium">
              Pick a shift with <Org />. It takes one tap.
            </h1>
            <p className="mt-1 text-sm text-text-2">
              No account needed until the end, and nothing is saved before then. Not ready to pick?{' '}
              <button
                type="button"
                className="font-medium text-foreground underline underline-offset-4"
                onClick={() => pick(null)}
              >
                Create an account without a shift
              </button>
            </p>

            {open.length > 0 && (
              <div className="mt-4 space-y-2" role="group" aria-label="Narrow the list (optional)">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-10 text-xs text-muted-foreground">Type</span>
                  {typesIn.map((t) => (
                    <Toggle
                      key={t}
                      on={types.includes(t)}
                      onClick={() => rerank(() => setTypes(flip(types, t)))}
                    >
                      {t}
                    </Toggle>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-10 text-xs text-muted-foreground">Day</span>
                  {daysIn.map((d) => (
                    <Toggle
                      key={d}
                      on={days.includes(d)}
                      label={WEEKDAYS[d]}
                      onClick={() => rerank(() => setDays(flip(days, d)))}
                    >
                      {WEEKDAYS[d].slice(0, 3)}
                    </Toggle>
                  ))}
                  {narrowed && (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => rerank(() => (setTypes([]), setDays([])))}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-4">
              <Loader query={deck} skeleton="table">
                {() =>
                  rows.length ? (
                    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                      {rows.map(({ a, s, base }) => (
                        <li
                          key={a.id}
                          style={{ viewTransitionName: `pick-${a.id}` }}
                          className="flex items-stretch gap-4 pr-4"
                        >
                          <span
                            className="w-1 shrink-0"
                            style={{ background: TYPE_STYLE[a.type].tint }}
                            aria-hidden
                          />
                          <div className="w-[6.5rem] shrink-0 py-3 text-sm tabular-nums">
                            <p className="font-medium">{fmtDay(a.startAt)}</p>
                            <p className="text-text-2">{fmtTime(a.startAt)}</p>
                            <p className="text-xs text-text-2">to {fmtTime(a.endAt)}</p>
                          </div>
                          <div className="min-w-0 flex-1 self-center py-3">
                            <p className="truncate text-[15px] font-medium">{a.title}</p>
                            <p className="truncate text-sm text-text-2">
                              {a.type} · {a.location}
                            </p>
                            <div className="mt-1 flex items-center gap-3">
                              <Slots
                                filled={a.confirmed}
                                total={a.capacity}
                                label={spotsLabel(a)}
                              />
                              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                {spotsLabel(a)}
                              </span>
                              {narrowed && s > base && (
                                <span className="flex items-center gap-1 text-xs font-medium text-success-fg">
                                  <Check className="size-3.5" strokeWidth={2.5} aria-hidden />{' '}
                                  Matches your picks
                                </span>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            className="self-center"
                            aria-label={`${isFull(a) ? 'Join the waitlist for' : 'Pick'} ${a.title} on ${fmtDay(a.startAt)}`}
                            onClick={() => pick(a)}
                          >
                            {isFull(a) ? 'Join waitlist' : 'Pick'}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-2xl border bg-card px-4 py-8 text-center text-sm text-text-2">
                      No open shifts right now. Create your account and we’ll show new ones on your
                      home page.
                    </p>
                  )
                }
              </Loader>
            </div>
          </main>
        )}

        {stage === 'plan' && picked && (
          <main className="mt-4 animate-page space-y-4">
            <PickedCard a={picked} fresh={fresh} onChange={change} />
            <div>
              {heading('Make it real. Two quick taps.')}
              <p className="mt-1 text-sm text-text-2">
                People who decide how they’ll get there turn up more often.{' '}
                {isFull(picked)
                  ? 'If a spot opens, you move up automatically and we let you know.'
                  : 'You’ll get a reminder when you sign in during the week before.'}
              </p>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">How will you get there?</legend>
              <div className="flex gap-2">
                {TRAVEL.map((t) => (
                  <Choice
                    key={t.label}
                    on={travel === t.label}
                    Icon={t.Icon}
                    onClick={() => setTravel(t.label)}
                  >
                    {t.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Bringing anyone?</legend>
              <div className="flex max-w-md gap-2">
                {COMPANY.map((c) => (
                  <Choice
                    key={c.label}
                    on={company === c.label}
                    Icon={c.Icon}
                    onClick={() => setCompany(c.label)}
                  >
                    {c.label}
                  </Choice>
                ))}
              </div>
            </fieldset>
            <p className="min-h-5 text-sm" aria-live="polite">
              {missing.length ? (
                <span className="text-text-2">Still to pick: {missing.join(' and ')}.</span>
              ) : (
                <span className="inline-block animate-tick">
                  <span className="font-medium">Your plan:</span> {sayWhen(picked)},{' '}
                  {said.join(', ')}.
                </span>
              )}
            </p>
            <Button
              disabled={missing.length > 0}
              onClick={() => {
                setFresh(false)
                setStage('goal')
              }}
            >
              That’s my plan <ArrowRight aria-hidden />
            </Button>
          </main>
        )}

        {stage === 'goal' && (
          <main className="mt-5 animate-page space-y-5">
            <div>
              {heading('How many hours this season?')}
              <p className="mt-1 text-sm text-text-2">
                Your own goal. Your home page counts toward it, and you can change it any time in
                your profile.
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label="Season goal"
              className="grid grid-cols-4 gap-2"
              onKeyDown={(e) => {
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
                if (!step) return
                e.preventDefault()
                const i = (GOALS.indexOf(goal) + step + GOALS.length) % GOALS.length
                setGoal(GOALS[i]!)
                ;(e.currentTarget.children[i] as HTMLElement).focus()
              }}
            >
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={goal === g}
                  tabIndex={goal === g ? 0 : -1}
                  onClick={() => setGoal(g)}
                  className={cn(
                    'rounded-xl border px-3 py-3 text-left transition-[background-color,border-color,color] duration-feedback ease-snappy',
                    goal === g
                      ? 'border-foreground/25 bg-foreground/[0.06]'
                      : 'bg-card hover:border-input'
                  )}
                >
                  <span className="block text-lg font-medium tabular-nums">{g} h</span>
                  <span className={cn('block text-xs', 'text-text-2')}>
                    {picked && hours > 0
                      ? `about ${Math.ceil(g / hours)} shifts like this one`
                      : g === DEFAULT_GOAL
                        ? 'the usual start'
                        : `${g} hours`}
                  </span>
                </button>
              ))}
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <TallyMarks
                approved={0}
                pending={picked && !isFull(picked) ? hours : 0}
                goal={goal}
                intro={false}
              />
              <p className="mt-2 text-sm text-text-2">
                {picked && !isFull(picked)
                  ? `${picked.title} counts ${fmtHours(hours)} h toward it once it’s approved. ${fmtHours(Math.max(0, goal - hours))} to go after that.`
                  : `Each mark is ${tallyUnit(goal) === 1 ? 'an hour' : `${tallyUnit(goal)} hours`} you’ve given. ${goal} to go.`}
              </p>
            </div>
            <Button onClick={() => setStage('account')}>
              Set my goal <ArrowRight aria-hidden />
            </Button>
          </main>
        )}

        {stage === 'account' && (
          <main
            className={cn(
              'mt-5 animate-page grid items-start gap-6',
              picked && 'md:grid-cols-[20rem_1fr]'
            )}
          >
            {picked && <PickedCard a={picked} onChange={change} />}
            <form onSubmit={submit} noValidate>
              <FieldGroup className="gap-4">
                <div>
                  {heading(
                    picked
                      ? isFull(picked)
                        ? 'Save your place in line'
                        : 'Save your spot'
                      : 'Create your account'
                  )}
                  <p className="mt-1 text-sm text-text-2">
                    {picked ? (
                      `Your account signs you up for ${picked.title}. Nothing is saved until you create it.`
                    ) : (
                      <>
                        Volunteer with <Org />. Three fields and you’re in.
                      </>
                    )}
                  </p>
                </div>
                <FormField label="Full name" error={check.error('fullName')}>
                  {(p) => (
                    <Input
                      {...p}
                      autoComplete="name"
                      value={form.fullName}
                      onChange={(e) => (
                        setForm({ ...form, fullName: e.target.value }),
                        signup.clearField('fullName')
                      )}
                      onBlur={check.touch('fullName')}
                    />
                  )}
                </FormField>
                <FormField label="Email" error={check.error('email')}>
                  {(p) => (
                    <Input
                      {...p}
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => (
                        setForm({ ...form, email: e.target.value }),
                        signup.clearField('email')
                      )}
                      onBlur={check.touch('email')}
                    />
                  )}
                </FormField>
                <FormField
                  label="Password"
                  error={check.error('password')}
                  hint={<Strength value={form.password} />}
                >
                  {(p) => (
                    <span className="relative block">
                      <Input
                        {...p}
                        className="pr-10"
                        type={show ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) => (
                          setForm({ ...form, password: e.target.value }),
                          signup.clearField('password')
                        )}
                        onBlur={check.touch('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShow(!show)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                        aria-pressed={show}
                        className="absolute top-0.5 right-0.5 grid size-8 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                      >
                        {show ? (
                          <EyeOff className="size-4" strokeWidth={1.5} aria-hidden />
                        ) : (
                          <Eye className="size-4" strokeWidth={1.5} aria-hidden />
                        )}
                      </button>
                    </span>
                  )}
                </FormField>
                <Button
                  type="submit"
                  className="h-10 w-full"
                  pending={signup.pending || join.pending}
                >
                  <span className="truncate">
                    {picked
                      ? isFull(picked)
                        ? 'Create account and join the waitlist'
                        : 'Create account and sign up'
                      : 'Create account'}
                  </span>
                </Button>
              </FieldGroup>
            </form>
          </main>
        )}
      </div>
    </div>
  )
}
