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
  CircleQuestionMark,
  Eye,
  Loader2,
  EyeOff,
  Footprints,
  Lock,
  User,
  UserPlus,
  Users,
  type LucideIcon
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { BrandMark } from '@/components/brand-mark'
import { cn, withViewTransition } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { TypeMark } from '@/components/activity'
import { typeInk } from '@/lib/activity-style'
import { TallyMarks } from '@/components/journey'
import { Loader } from '@/components/page'
import { Slots } from '@/components/slots'
import { useLiveCheck, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { loginSchema, setupSchema, signupSchema } from '@shared/schemas'
import { useSession } from '@/lib/session'
import { fmtDay, fmtHours, fmtRange, spotsLabel, tallyUnit } from '@/lib/format'
import { rankByPicks } from '@shared/recommendations'
import { hoursBetween } from '@shared/time'
import {
  ACTIVITY_TYPES,
  DEMO_ADMIN,
  DEMO_VOLUNTEER,
  EXAMPLE_ORGANIZATION,
  WEEKDAYS,
  type Activity,
  type ActivityType,
  type SessionUser
} from '@shared/types'
import { step } from '@/lib/motion'

/** The example organization's two accounts. Offered only while the example is loaded. */
const DEMO = { volunteer: DEMO_VOLUNTEER, admin: DEMO_ADMIN }

function Brand({ className }: { className?: string }): React.JSX.Element {
  return (
    <p className={cn('flex items-center gap-2 text-base font-medium', className)}>
      <BrandMark size={24} />
      Turnout
    </p>
  )
}

const SHEET = ['Maria Lopez', 'James Carter', 'Aisha Rahman', 'Tom Nguyen', '', '']
const NAMES = SHEET.filter(Boolean)

/** The sheet fills itself once per app session; after that (and with reduced motion) it simply shows filled. */
let sheetPlayed = false
/** First name of whoever just signed up: written on the sheet's next open line once, then forgotten (the computer may be shared). */
let newcomer = ''

/**
 * The one moment on the screen: a clipboard and sign-up sheet, built in code so it stays sharp and offline.
 * Each name writes itself in at an even pen speed; the moment it lands, its slot mark fills and the count drops.
 */
function Clipboard(): React.JSX.Element {
  const [names] = useState(() => (newcomer ? [...NAMES, newcomer] : NAMES))
  // The first line still to write: all of them on the first visit, only the newcomer's after a sign-up.
  const [from] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches
      ? names.length
      : sheetPlayed
        ? NAMES.length
        : 0
  )
  const play = from < names.length
  const [landed, setLanded] = useState(from)
  // Held (paused on its first frame) until the fonts are in and a frame has painted: on a cold launch the first raster dropped a fifth of the entrance's frames.
  const [go, setGo] = useState(false)
  useEffect(() => {
    sheetPlayed = true
    newcomer = ''
    let id = 0
    void document.fonts.ready.then(() => (id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setGo(true))))))
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    // A picture of the product: one short description for screen readers instead of every line of the sheet.
    <div
      role="img"
      aria-label={`Example sign-up sheet for Creek Cleanup with ${names.length} of ${SHEET.length} spots filled`}
      className={cn(
        'relative mx-auto w-full max-w-[340px] -rotate-1 rounded-2xl bg-[linear-gradient(180deg,#c9a57b,#bb9568)] p-4 pt-8 shadow-[0_1px_2px_rgb(5_18_11/0.3),0_18px_40px_-14px_rgb(5_18_11/0.75)]',
        from === 0 && 'animate-settle',
        !go && '[animation-play-state:paused]! **:[animation-play-state:paused]!'
      )}
    >
      <div className="absolute top-[-12px] left-1/2 h-10 w-28 -translate-x-1/2 rounded-lg bg-[linear-gradient(180deg,#e7e3da,#ada79a)] shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_2px_4px_rgb(0_0_0/0.25)]">
        <div className="mx-auto mt-2.5 h-2 w-14 rounded-full bg-[#928c80] shadow-[inset_0_1px_1px_rgb(0_0_0/0.35)]" />
      </div>
      {/* The sheet is paper in both themes: it is an object on the desk, not a surface of the app. */}
      <div className="rounded-[4px] bg-[#fffdf8] px-5 py-3 text-[#1f1b16] shadow-[0_1px_2px_rgb(0_0_0/0.1)]">
        <p className="font-mono text-sm text-[#5e554a]">Volunteer sign-up sheet</p>
        <p className="mt-0.5 font-serif text-xl leading-tight">Creek Cleanup</p>
        <p className="mt-0.5 text-sm text-[#5e554a]">Saturday, 8:00 AM to 12:00 PM</p>
        <ol className="mt-2">
          {SHEET.map((_, i) => names[i] ?? '').map((name, i) => (
            <li key={i} className="flex h-7 items-end gap-3 border-b border-[#ddd5c6] pb-1">
              <span className="w-4 font-mono text-sm leading-none text-[#5e554a] tabular-nums">{i + 1}</span>
              {name && (
                // The pen: a window slides open left to right while the name inside stays put (transform only).
                <span
                  className={cn(
                    'min-w-0 overflow-clip font-hand text-base leading-none text-[#26387a]',
                    i >= from && 'wipe animate-write'
                  )}
                  style={i >= from ? { animationDelay: `${step('sign', i - from)}ms` } : undefined}
                  onAnimationEnd={(e) => e.target === e.currentTarget && setLanded((n) => Math.max(n, i + 1))}
                >
                  <span className="ink block truncate">{name}</span>
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex items-center justify-between">
          <span className="relative flex gap-[3px]">
            {SHEET.map((_, i) => (
              <span
                key={i}
                className="relative h-3 w-1.5 overflow-hidden rounded-[2px] bg-[#d7d0c3]"
              >
                {/* Fills from the bottom when its name lands. */}
                <span
                  className={cn(
                    'absolute inset-0 origin-bottom bg-[#373228] transition-transform duration-change ease-snappy',
                    i < landed ? 'scale-y-100' : 'scale-y-0'
                  )}
                />
              </span>
            ))}
            {landed === names.length && (
              // The fifth stroke of a tally, as in the Turnout mark: it rises from the foot of the first filled mark to the top of the last.
              <span
                aria-hidden
                style={{ width: `calc(${names.length} * (0.375rem + 3px) + 4px)` }}
                className={cn(
                  'absolute top-full left-[-3px] h-[2px] origin-left -translate-y-1/2 -rotate-[17deg] rounded-full bg-[#2f9a62]',
                  play && 'animate-strike'
                )}
              />
            )}
          </span>
          <span className="font-mono text-sm text-[#5e554a] tabular-nums">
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
    const u = await login.run(DEMO[role])
    // After the login, so setup doesn't flash its "replaces the example" notice on the way out.
    if (needsSetup) await refreshSetup()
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
      who: 'Dana Whitfield adds shifts and checks hours'
    }
  ]
  return (
    <section aria-labelledby="example-org" className="grid grid-cols-1 gap-2">
      <p id="example-org" className="flex flex-wrap items-center gap-2 text-sm text-text-2">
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
          aria-busy={opening === r.role || undefined}
          onClick={() => void open(r.role)}
          className="group flex items-center gap-3.5 rounded-xl border border-foreground/15 bg-foreground/[0.04] px-4 py-3 text-left transition-transform duration-feedback ease-snappy hover:border-foreground/30 hover:bg-foreground/[0.07] motion-safe:not-focus-visible:active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60"
        >
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/10 text-xs font-medium"
            aria-hidden
          >
            {r.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-medium">
              {opening === r.role ? 'Opening…' : r.title}
            </span>
            <span className="block truncate text-xs text-text-2 max-md:whitespace-normal">{r.who}</span>
          </span>
          {/* The tile that was pressed spins in the arrow's place; the other one just disables. */}
          {opening === r.role ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-text-2" aria-hidden />
          ) : (
            <ArrowRight
              className="size-4 shrink-0 text-text-2 transition-transform duration-feedback ease-snappy motion-safe:group-hover:translate-x-0.5"
              strokeWidth={1.5}
              aria-hidden
            />
          )}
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
  usePageTitle(title)
  return (
    // Its own scroller with a reserved gutter, so an error line that adds a scrollbar can't shift the form sideways.
    <main className="grid h-svh overflow-y-auto bg-card [scrollbar-gutter:stable] md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <section
        className="relative hidden flex-col overflow-hidden bg-paper px-12 pt-10 text-paper-ink on-green md:sticky md:top-0 md:flex md:h-svh [@media(max-height:720px)]:pt-6"
        aria-label="About Turnout"
      >
        {hero ?? (
          <>
            <Brand />
            <p className="mt-10 max-w-[30rem] font-serif text-4xl [@media(max-height:720px)]:mt-6 lg:text-5xl">
              Every shift’s sign-up sheet, in one place
            </p>
            {/* With the example on offer this line stands in for the sheet when that hides (large text leaves room for neither). */}
            <p
              className={cn(
                'mt-5 max-w-[28rem] text-base leading-relaxed text-paper-ink-2',
                aside
                  ? '[@media(max-height:580px)]:hidden [@media(min-height:761px)]:hidden'
                  : '[@media(max-height:720px)]:hidden'
              )}
            >
              For any nonprofit’s volunteer program. Volunteers pick shifts and log their hours;
              coordinators approve them and see what the hours added up to.
            </p>
            {/* Under 720px tall (the 960x640 minimum) the sheet and the explainer don’t both fit: with the example on offer the sheet steps aside, without it the explainer does. */}
            <div
              className={cn(
                'grid flex-1 place-items-center py-6 [@media(max-height:720px)]:py-4',
                // At 1280x800 the sheet plus both example tiles ran ~30px past the window; the sheet shrinks first.
                aside &&
                  '[@media(max-height:760px)]:hidden [@media(max-height:880px)]:pt-8 [@media(max-height:880px)]:pb-1 [@media(max-height:880px)]:[zoom:0.8]'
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
          'flex flex-col bg-card px-6 py-10 md:px-12 lg:px-16 [@media(max-height:720px)]:py-5',
          // shortcut: 238px is half the sign-in block's height with the example loaded, so it sits where centring would put it; retune if that form grows.
          anchored ? 'justify-start pt-[max(40px,calc(50svh-238px))]!' : 'justify-center'
        )}
      >
        <div className={cn('mx-auto w-full', wide ? 'max-w-[440px]' : 'max-w-[360px]')}>
          <Brand className="mb-8 md:hidden" />
          <h1 className="text-2xl font-medium">{title}</h1>
          <p className="mt-1 mb-8 text-sm text-text-2">{subtitle}</p>
          {children}
          {footer && <div className="mt-4 text-center text-sm text-text-2">{footer}</div>}
          {/* Large text (Ctrl +) can narrow the page until the left panel hides. */}
          {aside && <div className="mt-10 md:hidden">{aside}</div>}
        </div>
        <p className="mx-auto mt-16 flex [@media(max-height:720px)]:mt-7 items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" strokeWidth={1.5} aria-hidden /> Works offline. Your data stays
          on this computer
        </p>
      </section>
    </main>
  )
}

function Org({ header = false }: { header?: boolean }): React.JSX.Element {
  const { org, example } = useSession()
  return (
    <span
      className={
        header
          ? 'flex min-w-0 items-center border-l border-input/50 pl-4 text-sm text-text-2'
          : 'font-medium text-foreground'
      }
    >
      <span className={header ? 'truncate' : undefined}>{org}</span>
      {example && (
        <span className="ml-1.5 shrink-0 whitespace-nowrap rounded bg-warning-bg px-1.5 align-middle text-xs leading-5 font-medium text-warning">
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
          to <Org />
        </>
      }
      aside={example ? <ExampleRoles /> : undefined}
      anchored
      footer={
        <>
          <p>New volunteer?</p>
          <Button asChild variant="outline" className="mt-2 h-10 w-full">
            <Link to="/signup">Create an account</Link>
          </Button>
          {example && (
            <p className="mt-6 border-t pt-4">
              <Link
                to="/welcome"
                className="underline decoration-muted-foreground underline-offset-4 hover:text-foreground hover:decoration-current"
              >
                Set up your own organization
              </Link>
            </p>
          )}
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
          <FormField
            label="Password"
            error={check.error('password')}
            labelAction={<span className="text-xs text-text-2">Forgot it? Ask a coordinator.</span>}
          >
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

/**
 * First run: name the nonprofit and create its first coordinator, or open the example organization.
 * Reached again from the example's sign-in, where creating an organization replaces the example after a confirmation.
 */
export function WelcomePage(): React.JSX.Element {
  const { org, example, refreshSetup } = useSession()
  const [confirming, setConfirming] = useState(false)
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
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    check.touchAll()
    // Nothing is deleted without a yes, and a form with mistakes goes straight to its error lines instead.
    if (example && setupSchema.safeParse(form).success) setConfirming(true)
    else void save()
  }
  const save = async (): Promise<void> => {
    const u = await create.run(form)
    setConfirming(false)
    if (!u) return
    await refreshSetup()
    toast.success(`${form.orgName.trim()} is set up`, {
      description: 'Add an activity. Volunteers join with “Create an account” on the sign-in screen.'
    })
    land(u)
  }

  return (
    <AuthFrame
      title="Set up your organization"
      subtitle={
        example ? (
          <>
            Create the first coordinator account.{' '}
            <span className="font-medium text-warning">
              This removes the example data, and any accounts and hours added to it.
            </span>
          </>
        ) : (
          'Create the first coordinator account. Volunteers make their own accounts later.'
        )
      }
      aside={<ExampleRoles />}
      footer={
        example ? (
          <Link
            to="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        ) : undefined
      }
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
                placeholder="e.g. Eastside Food Shelf"
                onChange={set('orgName')}
                onBlur={check.touch('orgName')}
              />
            )}
          </FormField>
          {/* Name and email share a row so Create organization fits a 960x640 window. */}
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
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => !create.pending && setConfirming(open)}
      >
        <AlertDialogContent aria-busy={create.pending}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the example data?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This deletes everything in ${org}: every account, activity and hour log, including any you added. ${form.orgName.trim()} starts empty. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={create.pending}>Keep the example</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
              pending={create.pending}
              onClick={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              Delete and create
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AuthFrame>
  )
}

/** Mon to Sun on screen; the numbers are the app's weekdays (0 = Sunday). */
const WEEK = [1, 2, 3, 4, 5, 6, 0]

// All the sign-up choices use the same surface step, from the filters to the hours goal.
// `label`: the choice is a label around a native radio, which takes the focus, so the press guard looks inside it.
function selection(on: boolean, label = false): string {
  return cn(
    'border transition-transform duration-feedback ease-snappy',
    label
      ? 'motion-safe:not-has-focus-visible:active:scale-[0.97]'
      : 'motion-safe:not-focus-visible:active:scale-[0.97]',
    on
      ? 'border-foreground/60 bg-foreground/[0.06] text-foreground hover:border-foreground dark:bg-foreground/10'
      : 'bg-card text-text-2 hover:border-input hover:text-foreground dark:border-foreground/15'
  )
}

function Selected({ className }: { className: string }): React.JSX.Element {
  return <Check className={className} size={16} strokeWidth={1.75} aria-hidden />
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
    <span className="flex items-center gap-3 text-xs text-text-2">
      <span className="flex w-36 gap-1" aria-hidden>
        {RULES.map(([label], i) => (
          <span
            key={label}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              i < RULES.length - missing.length ? 'bg-primary' : 'bg-track dark:bg-foreground/20'
            )}
          />
        ))}
      </span>
      {missing.length ? `Still needs ${missing.join(', ')}` : 'Strong enough'}
    </span>
  )
}

/** How someone might get to a shift, said back in the plan line. */
type PlanOption = { label: string; Icon: LucideIcon; said: string }
const TRAVEL: PlanOption[] = [
  { label: 'Walk', Icon: Footprints, said: 'walking' },
  { label: 'Bike', Icon: Bike, said: 'by bike' },
  { label: 'Bus', Icon: Bus, said: 'by bus' },
  { label: 'Get a ride', Icon: CarTaxiFront, said: 'getting a ride' },
  { label: 'Drive', Icon: Car, said: 'driving' },
  // Also the answer for a remote shift.
  { label: 'Not sure yet', Icon: CircleQuestionMark, said: 'travel not decided yet' }
]
const COMPANY: PlanOption[] = [
  { label: 'Just me', Icon: User, said: 'on your own' },
  { label: 'A friend', Icon: UserPlus, said: 'with a friend' },
  { label: 'Family', Icon: Users, said: 'with family' }
]
/** Hour goals offered at sign-up; 20 is the profile default, so skipping changes nothing. */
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

function PlanQuestion({
  question,
  note,
  options,
  answer,
  onAnswer
}: {
  question: string
  note?: string
  options: PlanOption[]
  answer: PlanOption | null
  onAnswer: (option: PlanOption) => void
}): React.JSX.Element {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">
        {question}
        {note && <span className="font-normal text-text-2"> {note}</span>}
      </legend>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={answer === option}
            onClick={() => onAnswer(option)}
            className={cn(
              selection(answer === option),
              'relative flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-sm'
            )}
          >
            <option.Icon size={22} strokeWidth={1.75} aria-hidden />
            {option.label}
            {answer === option && <Selected className="absolute top-2 right-2" />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** The same row follows the volunteer through the remaining steps. A pick is only a projection. */
function SignupShift({
  shift,
  picked = false,
  match,
  fresh,
  disabled,
  onClick
}: {
  shift: Activity
  picked?: boolean
  match?: boolean
  fresh?: boolean
  disabled?: boolean
  onClick: () => void
}): React.JSX.Element {
  const full = isFull(shift)
  const addMark = picked && !full
  const label = full
    ? `Full · you’d be #${shift.waitlisted + 1} on the waitlist`
    : picked
      ? `You’d be #${shift.confirmed + 1} of ${shift.capacity}`
      : spotsLabel(shift)
  const action = picked ? 'Change' : full ? 'Join waitlist' : 'Pick'
  return (
    <div
      style={{ viewTransitionName: `signup-shift-${shift.id}` }}
      className={cn(
        'grid grid-cols-[4px_auto_minmax(0,1fr)_11rem_7rem] items-center gap-3 bg-card pr-4 text-sm [view-transition-class:shared]',
        picked && 'overflow-hidden rounded-2xl border'
      )}
    >
      <span className="self-stretch" style={{ background: typeInk(shift.type) }} aria-hidden />
      <TypeMark type={shift.type} size={40} />
      <div className="min-w-0 py-2 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-x-3">
          <span className="font-medium">{shift.title}</span>
          {match && (
            <span className="flex items-center gap-1 text-xs text-success-fg">
              <Check size={16} strokeWidth={1.75} aria-hidden /> Matches your picks
            </span>
          )}
        </div>
        <p className="text-text-2">
          {shift.type} · {shift.location}
        </p>
        <p className="truncate text-xs text-text-2" title={shift.description}>
          {shift.description}
        </p>
        {picked && shift.skills.length > 0 && (
          <p className="text-xs text-text-2">
            Skills that help: {shift.skills.map((s) => s.name).join(', ')}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Slots
            filled={shift.confirmed + (addMark ? 1 : 0)}
            total={shift.capacity}
            label={label}
            // The step's view transition hides the live row until the shared row settles (--vt-shared), so the tick waits for it.
            lastClassName={
              addMark
                ? cn(
                    'bg-primary',
                    fresh && 'motion-safe:animate-tick [animation-delay:var(--vt-shared)] [animation-fill-mode:backwards]'
                  )
                : undefined
            }
          />
          <span
            aria-hidden
            className={cn(
              'text-xs tabular-nums',
              full ? 'text-warning' : 'text-muted-foreground'
            )}
          >
            {label}
          </span>
        </div>
      </div>
      <div className="tabular-nums">
        <p className="font-medium">{fmtDay(shift.startAt)}</p>
        <p className="text-text-2">{fmtRange(shift.startAt, shift.endAt)}</p>
      </div>
      <Button
        type="button"
        variant={picked ? 'ghost' : 'outline'}
        className={cn('px-3 shadow-none', picked ? 'justify-self-end' : 'w-full')}
        disabled={disabled}
        aria-label={`${action}${!picked && full ? ' for' : ''} ${shift.title} on ${fmtDay(shift.startAt)}`}
        onClick={onClick}
      >
        {action}
      </Button>
    </div>
  )
}

function ShiftPicker({
  open,
  types,
  days,
  setTypes,
  setDays,
  onPick
}: {
  open: Activity[]
  types: ActivityType[]
  days: number[]
  setTypes: React.Dispatch<React.SetStateAction<ActivityType[]>>
  setDays: React.Dispatch<React.SetStateAction<number[]>>
  onPick: (shift: Activity) => void
}): React.JSX.Element {
  if (!open.length)
    return (
      <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-text-2">
        No open shifts right now. Create your account and we’ll show new ones on your home page.
      </p>
    )

  const flip = <V,>(list: V[], v: V): V[] =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
  const rerank = (fn: () => void): void => withViewTransition(async () => flushSync(fn))
  const typesIn = ACTIVITY_TYPES.filter((t) => open.some((a) => a.type === t))
  const daysIn = WEEK.filter((d) => open.some((a) => new Date(a.startAt).getDay() === d))
  const narrowed = types.length + days.length > 0
  const rows = rankByPicks(open, types, days).slice(0, 8)

  return (
    <>
      <div role="group" aria-label="Narrow the list (optional)" className="space-y-2 text-sm">
        <div role="group" aria-label="Type" className="grid grid-cols-3 gap-2 md:grid-cols-4">
          {typesIn.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={types.includes(type)}
              onClick={() => rerank(() => setTypes((t) => flip(t, type)))}
              className={cn(
                selection(types.includes(type)),
                'flex min-h-8 items-center gap-2 rounded-xl pr-2 pl-1 text-left'
              )}
            >
              <TypeMark type={type} size={26} />
              {type}
              {types.includes(type) && <Selected className="ml-auto" />}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Day" className="flex flex-wrap items-center gap-2">
          {daysIn.map((day) => (
            <button
              key={day}
              type="button"
              // Named by its visible "Mon": an aria-label of "Monday" wouldn't contain the text people see (WCAG 2.5.3).
              aria-pressed={days.includes(day)}
              onClick={() => rerank(() => setDays((d) => flip(d, day)))}
              className={cn(
                selection(days.includes(day)),
                'h-8 w-14 rounded-full aria-pressed:font-medium'
              )}
            >
              {WEEKDAYS[day].slice(0, 3)}
            </button>
          ))}
          {narrowed && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                rerank(() => {
                  setTypes([])
                  setDays([])
                })
              }
            >
              Clear
            </Button>
          )}
          <p className="min-w-56 flex-1 text-right text-xs text-balance text-text-2">
            Types and days become your profile interests and availability.
          </p>
        </div>
      </div>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
        {rows.map(({ activity: shift, match }) => (
          <li key={shift.id}>
            <SignupShift shift={shift} match={match} onClick={() => onPick(shift)} />
          </li>
        ))}
      </ul>
    </>
  )
}

type Stage = 'pick' | 'plan' | 'goal' | 'account'
const STAGE_LABEL: Record<Stage, string> = {
  pick: 'Pick a shift',
  plan: 'Make a plan',
  goal: 'Set a goal',
  account: 'Create account'
}

/**
 * Sign-up, shift first (the onboarding prototype's winner, prototypes/onboarding/VERDICT.md): pick a real shift in
 * one tap, say how you'll get there, choose an hours goal, and only then create the account, which signs you up.
 * Nothing is written until that last step. The first two steps offer an account without a shift; past them a stray click would throw the pick away.
 */
export function SignupPage(): React.JSX.Element {
  usePageTitle('Create an account')
  const deck = useQuery('activities.preview')
  const [stage, setStage] = useState<Stage>('pick')
  const [types, setTypes] = useState<ActivityType[]>([])
  const [days, setDays] = useState<number[]>([])
  const [picked, setPicked] = useState<Activity | null>(null)
  const [fresh, setFresh] = useState(false) // the picked card's arrival, once per pick
  const [travel, setTravel] = useState<PlanOption | null>(null)
  const [company, setCompany] = useState<PlanOption | null>(null)
  const [goal, setGoal] = useState(DEFAULT_GOAL)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const signup = useMutation('auth.signup')
  const join = useMutation('signups.join')
  const land = useLanding()
  const scroller = useRef<HTMLDivElement>(null)
  const listTop = useRef(0)
  const moving = useRef(false) // a step change is between its old and new picture
  const head = useRef<HTMLHeadingElement>(null)
  // The filters become the volunteer’s starting interests and availability.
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
  const pending = signup.pending || join.pending
  const full = picked && isFull(picked)
  const hours = picked ? hoursBetween(picked.startAt, picked.endAt) : 0
  // Saved with the sign-up, so the volunteer and the coordinator can see it later.
  const how = travel && company ? `${travel.said}, ${company.said}` : ''
  const plan = picked && how ? `${sayWhen(picked)}, ${how}.` : null

  // Keep the previous pick while browsing so choosing it again preserves its plan.
  const go = (next: Stage, shift = picked): void => {
    const pane = scroller.current
    if (!pane || pending) return
    if (stage === 'pick') listTop.current = pane.scrollTop
    moving.current = true // until the new step is in, a submit would still see the old pick
    withViewTransition(async () => {
      pane.dataset.signupDirection = stages.indexOf(next) < step ? 'back' : 'forward'
      flushSync(() => {
        if (shift?.id !== picked?.id) {
          setTravel(null)
          setCompany(null)
        }
        setPicked(shift)
        setFresh(stage === 'pick' && next === 'plan')
        setStage(next)
        setShow(false)
      })
      moving.current = false
      pane.scrollTop = next === 'pick' ? listTop.current : 0
      head.current?.focus({ preventScroll: true })
    })
  }

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (moving.current) return
    check.touchAll()
    const u = await signup.run(input)
    if (!u) return
    // The account (and its session) exists now, so the pick goes through the normal sign-up rules.
    const r = picked ? await join.run({ activityId: picked.id, plan: how }) : undefined
    if (r && picked)
      toast.success(
        r.status === 'confirmed'
          ? `Account created. You’re signed up for ${picked.title}`
          : `Account created. You’re #${r.position} on the waitlist for ${picked.title}`,
        { description: plan ? `Your plan: ${plan}` : undefined }
      )
    // The account exists but the shift said no (it filled or started meanwhile): never let "created" imply a spot.
    else if (picked) toast.warning(`Account created, but you’re not signed up for ${picked.title}. Pick another shift from Find activities.`)
    else toast.success('Account created')
    newcomer = u.fullName.split(/\s+/)[0]!
    land(u)
  }

  const titles = {
    pick: 'Pick your first shift',
    plan: 'Make your plan',
    goal: 'How many hours do you want to give?',
    account: picked ? (full ? 'Save your place in line' : 'Save your spot') : 'Create your account'
  }
  const descriptions = {
    pick: 'Choose in one tap. Nothing is saved until you create your account.',
    plan: full
      ? 'If a spot opens, you move up automatically and we let you know.'
      : 'You’ll get a reminder when you sign in during the week before your shift.',
    goal: 'Every approved hour counts toward it. Change it any time in your profile.',
    account: picked
      ? full
        ? 'Creating your account adds you to the waitlist.'
        : 'Creating your account signs you up for this shift.'
      : 'Three fields and you’re in. You can choose a shift later.'
  }

  // In each step's footer, opposite its main button. The arrow, not the hover fill, sits on the column's left edge.
  const back = (
    <Button
      type="button"
      variant="ghost"
      className="-ml-3"
      disabled={pending}
      onClick={() => go(stages[step - 1]!)}
    >
      <ArrowLeft strokeWidth={1.75} aria-hidden /> Back
    </Button>
  )

  return (
    <div
      ref={scroller}
      className="h-svh overflow-y-auto bg-background pb-6 [scrollbar-gutter:stable] motion-reduce:[&_button:active]:scale-100"
    >
      <div className="mx-auto w-full max-w-[52rem] px-6 pt-4 [@media(min-height:720px)]:pt-7">
        <header className="flex h-8 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Brand className="shrink-0" />
            <Org header />
          </div>
          {step === 0 && (
            <Link
              to="/login"
              className="shrink-0 text-sm text-text-2 underline-offset-4 hover:text-foreground hover:underline"
            >
              Already have an account? <span className="font-medium text-foreground">Sign in</span>
            </Link>
          )}
        </header>
        <ol aria-label="Sign-up progress" className="mt-4 flex gap-2 [@media(min-height:720px)]:mt-6">
          {stages.map((s, i) => (
            <li
              key={s}
              aria-current={s === stage ? 'step' : undefined}
              className={cn(
                'flex-1 text-xs tabular-nums',
                s === stage ? 'font-medium' : 'text-muted-foreground'
              )}
            >
              <span
                className={cn(
                  'mb-1.5 block h-1 rounded-full duration-change',
                  i <= step ? 'bg-primary' : 'bg-track'
                )}
              />
              {i + 1}. {STAGE_LABEL[s]}
            </li>
          ))}
        </ol>
        <main
          className="mt-4 space-y-4 [view-transition-class:signup-step] [@media(min-height:720px)]:mt-6 [@media(min-height:720px)]:space-y-5"
          style={{ viewTransitionName: `signup-${stage}` }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 ref={head} tabIndex={-1} className="text-xl font-medium outline-none">
                {titles[stage]}
              </h1>
              <p className="mt-1 text-sm text-text-2">{descriptions[stage]}</p>
            </div>
            {(stage === 'pick' || stage === 'plan') && (
              <Button
                type="button"
                variant="link"
                className="h-auto shrink-0 px-0 py-0 font-medium text-text-2 underline decoration-muted-foreground hover:text-foreground hover:decoration-current"
                onClick={() => go('goal', null)}
              >
                Create an account without a shift
              </Button>
            )}
          </div>

          {stage === 'pick' ? (
            <Loader query={deck} skeleton="table">
              {(open) => (
                <ShiftPicker
                  open={open}
                  types={types}
                  days={days}
                  setTypes={setTypes}
                  setDays={setDays}
                  onPick={(shift) => go('plan', shift)}
                />
              )}
            </Loader>
          ) : (
            picked && (
              <section aria-label="Your pick">
                <SignupShift
                  shift={picked}
                  picked
                  fresh={fresh}
                  disabled={pending}
                  onClick={() => go('pick')}
                />
              </section>
            )
          )}

          {stage === 'plan' && (
            <>
              <PlanQuestion
                question="How will you get there?"
                options={TRAVEL}
                answer={travel}
                onAnswer={setTravel}
              />
              <PlanQuestion
                question="Bringing anyone?"
                note="Everyone who comes needs their own account and spot."
                options={COMPANY}
                answer={company}
                onAnswer={setCompany}
              />
              <div className="flex items-center justify-between gap-4 border-t pt-3">
                {back}
                <p className="min-w-0 flex-1 text-sm text-text-2 [overflow-wrap:anywhere]" aria-live="polite">
                  {plan ? (
                    <span className="inline-block text-balance motion-safe:animate-tick">
                      <span className="font-medium text-foreground">Your plan:</span> {plan}
                    </span>
                  ) : !travel && !company ? (
                    'Choose how you’ll get there and who’s coming.'
                  ) : !travel ? (
                    'Choose how you’ll get there.'
                  ) : (
                    'Choose who’s coming.'
                  )}
                </p>
                <Button disabled={!plan} onClick={() => go('goal')}>
                  That’s my plan <ArrowRight strokeWidth={1.75} aria-hidden />
                </Button>
              </div>
            </>
          )}

          {stage === 'goal' && (
            <>
              <fieldset className="grid grid-cols-4 gap-2">
                <legend className="sr-only">Hours goal</legend>
                {GOALS.map((g) => {
                  const shifts = Math.ceil(g / (hours || 3))
                  return (
                    <label
                      key={g}
                      className={cn(
                        selection(goal === g, true),
                        'relative cursor-pointer rounded-xl p-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring'
                      )}
                    >
                      <input
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                        type="radio"
                        name="goal"
                        value={g}
                        checked={goal === g}
                        onChange={() => setGoal(g)}
                      />
                      <span className="block text-lg font-medium tabular-nums">{g} h</span>
                      {goal === g && <Selected className="absolute top-3 right-3" />}
                      <span className="block text-xs text-text-2">
                        About {shifts} {hours ? '' : 'three-hour '}
                        {shifts === 1 ? 'shift' : 'shifts'}
                        {hours ? ' like this one' : ''}
                      </span>
                    </label>
                  )
                })}
              </fieldset>
              <div className="rounded-2xl border bg-card p-4 dark:[--pending-a:color-mix(in_srgb,var(--primary)_70%,var(--card))]">
                <TallyMarks approved={0} pending={full ? 0 : hours} goal={goal} intro={false} />
                <p className="mt-2 text-sm text-text-2">
                  {picked && !full
                    ? `This shift counts for ${fmtHours(hours)} h once approved. You’ll have ${fmtHours(Math.max(0, goal - hours))} h left to reach your goal.`
                    : `Each mark is ${tallyUnit(goal) === 1 ? 'an hour' : `${tallyUnit(goal)} hours`} you’ve given. ${goal} to go.`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4">
                {back}
                <Button onClick={() => go('account')}>
                  Set my goal <ArrowRight strokeWidth={1.75} aria-hidden />
                </Button>
              </div>
            </>
          )}

          {stage === 'account' && (
            <form onSubmit={submit} noValidate>
              <FieldGroup className="gap-3 [&_[data-slot=field]]:gap-1.5 [@media(min-height:720px)]:gap-4">
                {/* As on Welcome: side by side, so the submit button stays on screen at 960x640 with every error showing. */}
                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Full name" error={check.error('fullName')}>
                    {(p) => (
                      <Input
                        {...p}
                        className="bg-card"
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
                        className="bg-card"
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
                </div>
                <FormField
                  label="Password"
                  error={check.error('password')}
                  hint={<Strength value={form.password} />}
                >
                  {(p) => (
                    <span className="relative block">
                      <Input
                        {...p}
                        className="bg-card pr-10"
                        type={show ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={(e) => (
                          setForm({ ...form, password: e.target.value }),
                          signup.clearField('password')
                        )}
                        onBlur={check.touch('password')}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setShow(!show)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                        aria-pressed={show}
                        className="absolute top-0.5 right-0.5 text-muted-foreground hover:text-foreground"
                      >
                        {show ? (
                          <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
                        ) : (
                          <Eye className="size-4" strokeWidth={1.75} aria-hidden />
                        )}
                      </Button>
                    </span>
                  )}
                </FormField>
                <div className="flex items-center justify-between gap-4">
                  {back}
                  <Button type="submit" pending={pending}>
                    {picked
                      ? full
                        ? 'Create account and join the waitlist'
                        : 'Create account and sign up'
                      : 'Create account'}
                  </Button>
                </div>
              </FieldGroup>
            </form>
          )}
        </main>
      </div>
    </div>
  )
}
