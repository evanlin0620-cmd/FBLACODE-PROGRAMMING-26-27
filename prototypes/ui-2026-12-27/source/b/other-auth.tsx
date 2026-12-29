// PROTOTYPE (throwaway): Workbench sign-in and first-run set-up. The forms, checks and mutations are pages/auth.tsx's;
// its example-account block and landing are copied here because auth.tsx does not export them.
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { BrandMark } from '@/components/brand-mark'
import { FormField } from '@/components/form'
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShowMore } from '@/components/page'
import { useLiveCheck, useMutation, usePageTitle, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { loginSchema, setupSchema } from '@shared/schemas'
import { DEMO_ADMIN, DEMO_VOLUNTEER, EXAMPLE_ORGANIZATION, type SessionUser } from '@shared/types'
import { Fill, When } from './shifts'
import { Columns, Desk, Empty, Item, Mark, Section } from './ui'

const DEMO = { volunteer: DEMO_VOLUNTEER, admin: DEMO_ADMIN }

/** The signed-out workbench: the same bar, two panes and footer as inside, without the pages. */
export function Public({ right, children }: { right?: ReactNode; children: ReactNode }) {
  const { org, example } = useSession()
  return (
    <div className="wb-shell">
      <header className="wb-top">
        <p className="wb-brand"><BrandMark size={25} stroke="#9ebdff" />Turnout</p>
        <p className="wb-line mr-auto min-w-0 text-[#c9d5ed]"><span className="truncate">{org}</span>{example && <span className="shrink-0 text-xs">(example data)</span>}</p>
        {right}
      </header>
      <main>{children}</main>
      <footer className="wb-foot"><span className="wb-line"><Lock size={13} aria-hidden /> Works offline. Your data stays on this computer.</span></footer>
    </div>
  )
}

export function useLanding(): (u: SessionUser) => void {
  const { setUser } = useSession()
  const navigate = useNavigate()
  return (u) => {
    setUser(u)
    // Same `welcome` flag as PublicOnly's redirect, so whichever navigation lands last still plays the entrance.
    navigate(u.role === 'admin' ? '/admin' : '/dashboard', { replace: true, state: { welcome: true } })
  }
}

/** The example organization's two accounts, one click each. On a fresh install the click loads the example first. */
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
    { role: 'volunteer' as const, initials: 'ML', title: 'Try as a volunteer', who: 'Maria finds shifts and logs hours' },
    { role: 'admin' as const, initials: 'DW', title: 'Try as a coordinator', who: 'Dana adds shifts, checks hours' }
  ]
  return (
    <Section title={needsSetup ? 'Look around first' : 'Try the example'}>
      {needsSetup && <p className="wb-caption mb-3">{EXAMPLE_ORGANIZATION}, with made-up people and shifts.</p>}
      <div className="grid grid-cols-1 gap-2">
        {roles.map((r) => (
          <button key={r.role} type="button" disabled={opening !== null} aria-busy={opening === r.role || undefined} onClick={() => void open(r.role)} className="wb-btn wb-role">
            <span className="wb-avatar" aria-hidden>{r.initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{opening === r.role ? 'Opening…' : r.title}</span>
              <span className="wb-caption block">{r.who}</span>
            </span>
            {opening === r.role && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
          </button>
        ))}
      </div>
    </Section>
  )
}

/** Real open shifts beside the sign-in form. Choosing one starts sign-up with it. */
function OpenShifts({ children }: { children: ReactNode }) {
  const deck = useQuery('activities.preview')
  const list = useShowMore(deck.data, '', 50)
  const cols = 'minmax(0,1fr) 112px 108px'
  return (
    <Desk title="Open shifts" sub="Choose one to sign up as a new volunteer." detail={children} detailLabel="Sign in">
      <div className="wb-scroll">
        <Columns cols={cols}><span>Activity</span><span>Starts</span><span>Filled</span></Columns>
        {list.shown.map((a) => (
          <Link key={a.id} to="/signup" state={{ shift: a.id }} className="wb-row" style={{ gridTemplateColumns: cols }}>
            <Item title={a.title} sub={a.location}><Mark type={a.type} /></Item>
            <When stamp={a.startAt} />
            <Fill {...a} />
          </Link>
        ))}
        <ShowMore page={list} noun="shifts" />
        {!deck.data?.length && <Empty>{deck.error?.message || (deck.loading ? 'Loading…' : 'No open shifts right now. New ones show up here.')}</Empty>}
      </div>
    </Desk>
  )
}

export function Login(): React.JSX.Element {
  usePageTitle('Sign in')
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
    <Public right={example && <Link to="/welcome" className="wb-toplink">Set up your own organization</Link>}><OpenShifts>
      <h2 className="!mt-0 !mb-1">Sign in</h2>
      <p className="wb-caption mb-5">Volunteers and coordinators</p>
      <form onSubmit={submit} noValidate className="wb-form">
        <FormField label="Email" error={check.error('email')}>
          {(p) => (
            <Input
              {...p}
              className="wb-field"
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
              className="wb-field"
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
        <Button type="submit" className="wb-btn wb-primary w-full" pending={login.pending}>Sign in</Button>
      </form>
      <p className="wb-line mt-4 justify-between"><span className="text-text-2">New volunteer?</span><Link to="/signup" className="wb-link">Create an account</Link></p>
      {example && <ExampleRoles />}
    </OpenShifts></Public>
  )
}

/** First run: name the nonprofit and create its first coordinator, or open the example organization. */
export function Welcome(): React.JSX.Element {
  const { org, example, refreshSetup } = useSession()
  const [confirming, setConfirming] = useState(false)
  const [form, setForm] = useState({ orgName: '', fullName: '', email: '', password: '', confirmPassword: '' })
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
    <Public right={example && <Link to="/login" className="wb-toplink">Back to sign in</Link>}><Desk
      title="Set up your organization"
      detailLabel="Other ways to start"
      detail={<>
          <ExampleRoles />
          <Section title="What happens next">
            <ol className="wb-copy list-decimal pl-5">
              <li>Name your organization and create its first coordinator account.</li>
              <li>Add activities, then approve the hours volunteers log.</li>
              <li>Volunteers make their own accounts with “Create an account” on the sign-in screen.</li>
            </ol>
          </Section>
        </>}
    >
      <div className="wb-scroll px-[var(--wb-pad)]"><div className="max-w-[560px]">
      <p className="wb-copy mb-5">{
        example ? (
          <>
            Create the first coordinator account.{' '}
            <span className="font-medium text-warning">This removes the example data, and any accounts and hours added to it.</span>
          </>
        ) : (
          'Create the first coordinator account. Volunteers make their own accounts later.'
        )
      }</p>
      <form onSubmit={submit} noValidate className="wb-form">
        <FormField label="Organization name" error={check.error('orgName')}>
          {(p) => (
            <Input
              {...p}
              className="wb-field"
              autoFocus
              autoComplete="organization"
              value={form.orgName}
              placeholder="e.g. Eastside Food Shelf"
              onChange={set('orgName')}
              onBlur={check.touch('orgName')}
            />
          )}
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Your name" error={check.error('fullName')}>
            {(p) => (
              <Input
                {...p}
                className="wb-field"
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
                className="wb-field"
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
        <FormField label="Password" error={check.error('password')} hint="At least 8 characters, with a letter and a number.">
          {(p) => (
            <Input
              {...p}
              className="wb-field"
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
              className="wb-field"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              onBlur={check.touch('confirmPassword')}
            />
          )}
        </FormField>
        <div className="wb-line">
          <Button type="submit" className="wb-btn wb-primary" pending={create.pending}>Create organization</Button>
        </div>
      </form>
      <AlertDialog open={confirming} onOpenChange={(open) => !create.pending && setConfirming(open)}>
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
      </div></div>
    </Desk></Public>
  )
}
