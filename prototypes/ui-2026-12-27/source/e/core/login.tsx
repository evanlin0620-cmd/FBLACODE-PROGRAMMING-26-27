/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant E, sign-in: the next real shifts on the app's green frame, beside a plain form. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/form'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useLiveCheck, useMutation, usePageTitle, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { step } from '@/lib/motion'
import { cn, entrance } from '@/lib/utils'
import { loginSchema } from '@shared/schemas'
import { ACTIVITY_TYPES, DEMO_ADMIN, DEMO_VOLUNTEER, type SessionUser } from '@shared/types'
import { Poster } from '../kit'
import { Brand, ExampleTag } from '../shell'

/** Sign-in and first-run setup share this: the green frame with what's on at the left, the task on white at the right. */
export function Door({ title, children, wall, roomy }: { title: string; children: ReactNode; wall?: ReactNode; roomy?: boolean }): React.JSX.Element {
  usePageTitle(title)
  return (
    <main className={cn('grid h-svh grid-cols-1 overflow-hidden', roomy ? 'md:grid-cols-[minmax(0,1fr)_minmax(27rem,1fr)]' : 'md:grid-cols-[minmax(0,1.3fr)_minmax(24rem,1fr)]')}>
      <section className="e-frame hidden flex-col overflow-y-auto px-10 pt-7 pb-10 max-lg:px-7 md:flex [@media(max-height:720px)]:pt-6" aria-label="What’s on">
        <Brand />
        <div className="my-auto w-full max-w-[40rem] pt-8 [@media(max-height:720px)]:pt-6">{wall ?? <Wall />}</div>
      </section>
      <section data-task className="overflow-y-auto [scrollbar-gutter:stable]">
        <div className={cn('mx-auto flex min-h-full w-full flex-col px-7 py-7 [@media(max-height:720px)]:py-3', roomy ? 'max-w-[36rem]' : 'max-w-[28rem]')}>
          <div className="md:hidden"><Brand /></div>
          <div className="my-auto py-4 [@media(max-height:720px)]:py-2">{children}</div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground [@media(max-height:720px)]:sr-only">
            <Lock className="size-3.5" aria-hidden /> Works offline. Your data stays on this computer.
          </p>
        </div>
      </section>
    </main>
  )
}

/** The next real shifts, one row or two by window height. Before any exist, the eight kinds of work. */
export function Wall({ title, children }: { title?: string; children?: ReactNode }): React.JSX.Element {
  const { org, example } = useSession()
  const q = useQuery('activities.preview')
  const shifts = (q.data ?? []).slice(0, children ? 2 : 4)
  return (
    <>
      <h2 className="c-h1 [overflow-wrap:anywhere]">{title ?? org}</h2>
      {example && <div className="mt-3"><ExampleTag /></div>}
      <div className="mt-7 [@media(max-height:720px)]:mt-5">
        {children}
        {shifts.length > 0 && (
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 max-lg:gap-4 [@media(max-height:900px)]:[&>:nth-child(n+3)]:hidden">
            {shifts.map((a, i) => {
              const e = entrance(true, step('enter', i), 14)
              return (
                <div key={a.id} style={e.style} className={cn('flex min-w-0', e.className)}>
                  <Poster a={a} className="flex-1" />
                </div>
              )
            })}
          </div>
        )}
        {q.data && shifts.length === 0 && (
          <>
            <h3 className="mb-3 font-semibold">Ways to volunteer</h3>
            <ul className="grid grid-cols-4 gap-3 max-lg:gap-2">
              {ACTIVITY_TYPES.map((t) => {
                const { Icon } = TYPE_STYLE[t]
                return (
                  <li key={t} data-poster={t} className="c-paper flex h-28 min-w-0 flex-col justify-between rounded-2xl p-3 max-lg:h-24 max-lg:p-2">
                    <Icon className="size-10 max-lg:size-8" strokeWidth={1.2} aria-hidden />
                    <p className="text-xs leading-tight font-bold max-lg:text-2xs">{t}</p>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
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
      <h1 className="c-h1">Sign in</h1>
      <p className="mt-1.5 text-sm text-text-2 md:sr-only">to {org}</p>
      <form onSubmit={(e) => void submit(e)} noValidate className="mt-7 space-y-4 [@media(max-height:720px)]:mt-4">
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
        <section aria-label="Example accounts" className="mt-10 rounded-[var(--e-round)] bg-card p-5 [@media(max-height:720px)]:mt-6 [@media(max-height:720px)]:p-4">
          <p className="text-sm">
            <b className="font-semibold">Just looking?</b> {org} is example data. Open it as:
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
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
