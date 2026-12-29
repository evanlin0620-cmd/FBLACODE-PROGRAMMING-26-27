/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant F, sign-in. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/form'
import { BrandMark } from '@/components/brand-mark'
import { useLiveCheck, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import { loginSchema } from '@shared/schemas'
import { ACTIVITY_TYPES, DEMO_ADMIN, DEMO_VOLUNTEER, type SessionUser } from '@shared/types'
import { Cutout, Poster } from '../kit'

/** Sign-in, sign-up and first-run setup share this: the board on the left, the task on white at the right. */
export function Door({ title, children, wall, roomy }: { title: string; children: ReactNode; wall?: ReactNode; roomy?: boolean }): React.JSX.Element {
  usePageTitle(title)
  return (
    <main className={cn('grid h-svh grid-cols-1 overflow-hidden', roomy ? 'md:grid-cols-[minmax(0,1fr)_minmax(27rem,1fr)]' : 'md:grid-cols-[minmax(0,1.5fr)_minmax(24rem,1fr)]')}>
      <section className="relative hidden min-w-0 focus-visible:-outline-offset-4 overflow-y-auto bg-[var(--f-nav)] px-6 md:block lg:px-10" aria-label="What’s on" tabIndex={0}>
        {wall ?? <Wall />}
      </section>
      <section data-task className="min-w-0 overflow-y-auto bg-card [scrollbar-gutter:stable]">
        <div className={cn('mx-auto flex min-h-full w-full flex-col px-6 pt-6 pb-12 [@media(max-height:720px)]:pt-4', roomy ? 'max-w-[35rem] lg:px-9' : 'max-w-[30rem] lg:px-10')}>
          <p className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <BrandMark size={26} stroke="var(--c-mark)" /> Turnout
          </p>
          <div className="my-auto py-4 [@media(max-height:720px)]:py-2">{children}</div>
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground [@media(max-height:720px)]:sr-only">
            <Lock className="size-3.5" aria-hidden /> Works offline. Your data stays on this computer.
          </p>
        </div>
      </section>
    </main>
  )
}

/** The next real shifts on a scrollable board. Before any exist, the eight kinds of work. */
export function Wall({ children }: { children?: ReactNode }): React.JSX.Element {
  const { org, needsSetup } = useSession()
  const q = useQuery('activities.preview')
  const shifts = (q.data ?? []).slice(0, 9)
  return (
    <>
      <h2 className="c-h2 pt-7 pb-4 [overflow-wrap:anywhere]">{needsSetup ? 'Ways to volunteer' : org}</h2>
      {children}
      {q.data && shifts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 pb-16 xl:grid-cols-2">
          {shifts.map((a, i) => {
            const e = entrance(true, step('enter', i), 14)
            return (
              <div key={a.id} style={e.style} className={cn('flex min-w-0', i === 0 && 'xl:col-span-2', e.className)}>
                <Poster a={a} wide className="flex-1" />
              </div>
            )
          })}
        </div>
      )}
      {q.data && shifts.length === 0 && (
        <ul className="grid grid-cols-2 gap-3 pb-16 min-[900px]:grid-cols-4">
          {ACTIVITY_TYPES.map((t) => (
            <li key={t} data-poster={t} className="min-w-0">
              <div className="c-paper flex h-full flex-col items-center rounded-2xl px-3 pt-3 pb-2">
                <Cutout type={t} className="w-full max-w-24" />
                <p className="mt-auto pt-2 text-center text-xs font-semibold">{t}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function useLanding(): (u: SessionUser) => void {
  const { setUser } = useSession()
  const navigate = useNavigate()
  return (u) => {
    setUser(u)
    navigate(u.role === 'admin' ? '/admin' : '/dashboard', { replace: true, state: { welcome: true } })
  }
}

export function Login(): React.JSX.Element {
  const { org, example } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation('auth.login')
  const demo = useMutation('auth.login')
  const [trying, setTrying] = useState<string | null>(null)
  const land = useLanding()
  const check = useLiveCheck(loginSchema, { email, password }, login.fieldErrors)
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await login.run({ email, password })
    if (u) land(u)
  }
  const enter = async (who: typeof DEMO_ADMIN): Promise<void> => {
    setTrying(who.email)
    const u = await demo.run(who)
    if (u) land(u)
  }
  return (
    <Door title="Sign in">
      <h1 className="text-4xl leading-tight font-bold tracking-tight">Sign in</h1>
      <p className="mt-1.5 text-sm text-text-2 [overflow-wrap:anywhere]">to {org}</p>
      <form onSubmit={(e) => void submit(e)} noValidate className="mt-6 space-y-4 [@media(max-height:720px)]:mt-4">
        <FormField label="Email" error={check.error('email')}>
          {(p) => (
            <Input
              {...p}
              type="email"
              autoComplete="username"
              autoFocus
              className="h-11"
              value={email}
              placeholder="you@example.com"
              onBlur={check.touch('email')}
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
              className="h-11"
              value={password}
              onBlur={check.touch('password')}
              onChange={(e) => {
                setPassword(e.target.value)
                login.clearField('password')
              }}
            />
          )}
        </FormField>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
          <Button type="submit" className="h-11 px-7" pending={login.pending}>
            Sign in
          </Button>
          <Link to="/signup" className="text-sm font-semibold underline decoration-2 underline-offset-4 hover:decoration-4">
            Create an account
          </Link>
        </div>
      </form>
      {example && (
        <section aria-label="Example accounts" className="mt-8 [@media(max-height:720px)]:mt-5 border-t pt-4">
          <p className="text-sm">
            <b className="font-semibold">Example data.</b> Try Turnout as either role.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="outline" className="h-11" disabled={demo.pending} pending={trying === DEMO_VOLUNTEER.email && demo.pending} onClick={() => void enter(DEMO_VOLUNTEER)}>
              A volunteer
            </Button>
            <Button variant="outline" className="h-11" disabled={demo.pending} pending={trying === DEMO_ADMIN.email && demo.pending} onClick={() => void enter(DEMO_ADMIN)}>
              A coordinator
            </Button>
          </div>
          <p className="mt-4 text-sm">
            <Link to="/welcome" className="underline underline-offset-4 hover:decoration-2">
              Set up your own organization
            </Link>
          </p>
        </section>
      )}
    </Door>
  )
}
