// PROTOTYPE variant D: signing in and first-run setup. Logic and messages follow pages/auth.tsx.
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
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
import { Input } from '@/components/ui/input'
import { useLiveCheck, useMutation, usePageTitle } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { loginSchema, setupSchema } from '@shared/schemas'
import { DEMO_ADMIN, DEMO_VOLUNTEER, EXAMPLE_ORGANIZATION } from '@shared/types'
import { Big, Doorway, Quiet, Say, useLanding } from './shared'

const DEMO = { volunteer: DEMO_VOLUNTEER, admin: DEMO_ADMIN }

/** The example organization's two accounts, one press each. On a fresh install the press loads the example first. */
function Examples(): React.JSX.Element {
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
    { role: 'volunteer' as const, label: 'Try as a volunteer', who: 'Maria Lopez finds shifts and logs hours' },
    { role: 'admin' as const, label: 'Try as a coordinator', who: 'Dana Whitfield adds shifts and checks hours' }
  ]
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl font-medium">Try Turnout</h2>
        <p className="mt-2 text-base text-text-2">{EXAMPLE_ORGANIZATION}<span className="block text-sm">Example data</span></p>
      </div>
      <div className="flex flex-col gap-5">
        {roles.map((r) => (
          <div key={r.role} className="flex flex-col items-start">
            <Quiet
              className="w-full justify-between bg-secondary"
              type="button"
              pending={opening === r.role}
              disabled={opening !== null}
              aria-busy={opening === r.role || undefined}
              onClick={() => void open(r.role)}
            >
              {opening === r.role ? 'Opening…' : r.label}
            </Quiet>
            <span className="mt-1.5 text-sm text-text-2">{r.who}.</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function LoginPage(): React.JSX.Element {
  usePageTitle('Sign in')
  const { org, example } = useSession()
  const [form, setForm] = useState({ email: '', password: '' })
  const login = useMutation('auth.login')
  const check = useLiveCheck(loginSchema, form, login.fieldErrors)
  const land = useLanding()
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await login.run({ email: form.email, password: form.password })
    if (u) land(u)
  }

  return (
    <Doorway
      right={
        <Link to="/signup" className="shrink-0 rounded-full border border-input px-5 py-2.5 text-base font-medium hover:bg-secondary">
          Create an account
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <Say
          title="Sign in to Turnout"
          lead={org}
          // The examples sit in the picture column, so Sign in stays in view at 1280x800.
          art={
            example ? (
              <div className="flex flex-col gap-10">
                <Examples />
                <p className="text-base">
                  <Link to="/welcome" className="font-medium underline underline-offset-4 hover:no-underline">
                    Set up your own organization
                  </Link>
                </p>
              </div>
            ) : undefined
          }
          actions={
            <Big type="submit" pending={login.pending}>
              Sign in
            </Big>
          }
        >
          <div className="grid max-w-xl gap-6">
            <FormField label="Email" error={check.error('email')}>
              {(p) => (
                <Input
                  {...p}
                  type="email"
                  autoComplete="username"
                  placeholder="you@example.com"
                  className="h-13 text-lg md:text-lg"
                  value={form.email}
                  onBlur={check.touch('email')}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value })
                    login.clearField('email')
                  }}
                />
              )}
            </FormField>
            <FormField
              label="Password"
              error={check.error('password')}
              labelAction={<span className="text-base text-text-2">Forgot it? Ask a coordinator.</span>}
            >
              {(p) => (
                <Input
                  {...p}
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="h-13 text-lg md:text-lg"
                  value={form.password}
                  onBlur={check.touch('password')}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value })
                    login.clearField('password')
                  }}
                />
              )}
            </FormField>
          </div>
        </Say>
      </form>
    </Doorway>
  )
}

// One question per step. Each step lists the fields it asks, in order.
const STEPS: readonly (readonly string[])[] = [['orgName'], ['fullName', 'email'], ['password', 'confirmPassword']]

/** First run: name the nonprofit and create its first coordinator, or open the example organization. */
export function WelcomePage(): React.JSX.Element {
  usePageTitle('Set up your organization')
  const { org, example, refreshSetup } = useSession()
  const [step, setStep] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [form, setForm] = useState({ orgName: '', fullName: '', email: '', password: '', confirmPassword: '' })
  const create = useMutation('setup.create')
  const check = useLiveCheck(setupSchema, form, create.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const land = useLanding()
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    create.clearField(k)
  }
  /** The step of the first field that doesn't pass (or came back wrong from the server), or -1. */
  const stepWithProblem = (): number => {
    const r = setupSchema.safeParse(form)
    const key = r.success ? Object.keys(create.fieldErrors)[0] : String(r.error.issues[0]?.path[0])
    return key === undefined ? -1 : STEPS.findIndex((keys) => keys.includes(key))
  }
  const submit = (e: FormEvent): void => {
    e.preventDefault()
    const bad = stepWithProblem()
    const last = step === STEPS.length - 1
    // A mistake on this step or an earlier one keeps the person there, with its lines shown.
    if (bad !== -1 && (last || bad <= step)) {
      check.touchAll()
      return setStep(bad)
    }
    if (!last) return setStep(step + 1)
    // Nothing is deleted without a yes.
    if (example) setConfirming(true)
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
  const named = form.orgName.trim()
  const back = step > 0 && (
    <Quiet type="button" onClick={() => setStep(step - 1)}>
      Back
    </Quiet>
  )

  return (
    <Doorway
      step={step}
      of={STEPS.length}
      right={
        example ? (
          <Link to="/login" className="shrink-0 text-base text-text-2 underline-offset-4 hover:text-foreground hover:underline">
            Back to sign in
          </Link>
        ) : undefined
      }
    >
      <form key={step} onSubmit={submit} noValidate className="flex flex-1 flex-col">
        {step === 0 && (
          <Say
            title="What’s your organization called?"
            lead={
              example ? (
                <>
                  Create the first coordinator account. <span className="font-medium text-warning">This removes the example data, and any accounts and hours added to it.</span>
                </>
              ) : (
                'Create the first coordinator account. Volunteers make their own accounts later.'
              )
            }
            art={<Examples />}
            actions={<Big type="submit">Next</Big>}
          >
            <div className="grid max-w-xl gap-6">
              <FormField label="Organization name" error={check.error('orgName')}>
                {(p) => (
                  <Input
                    {...p}
                    autoComplete="organization"
                    placeholder="e.g. Eastside Food Shelf"
                    className="h-13 text-lg md:text-lg"
                    value={form.orgName}
                    onChange={set('orgName')}
                    onBlur={check.touch('orgName')}
                  />
                )}
              </FormField>
            </div>
          </Say>
        )}
        {step === 1 && (
          <Say
            title={named ? `Who will coordinate ${named}?` : 'Who will coordinate it?'}
            lead="This makes the first coordinator account."
            actions={
              <>
                <Big type="submit">Next</Big>
                {back}
              </>
            }
          >
            <div className="grid max-w-xl gap-6">
              <FormField label="Your name" error={check.error('fullName')}>
                {(p) => (
                  <Input
                    {...p}
                    autoComplete="name"
                    className="h-13 text-lg md:text-lg"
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
                    placeholder="you@example.org"
                    className="h-13 text-lg md:text-lg"
                    value={form.email}
                    onChange={set('email')}
                    onBlur={check.touch('email')}
                  />
                )}
              </FormField>
            </div>
          </Say>
        )}
        {step === 2 && (
          <Say
            title="Last one. Choose a password."
            lead={`You’ll sign in with this to ${named || 'your organization'}. At least 8 characters, with a letter and a number.`}
            actions={
              <>
                <Big type="submit" pending={create.pending}>
                  Create organization
                </Big>
                {back}
              </>
            }
          >
            <div className="grid max-w-xl gap-6">
              <FormField label="Password" error={check.error('password')}>
                {(p) => (
                  <Input
                    {...p}
                    type="password"
                    autoComplete="new-password"
                    className="h-13 text-lg md:text-lg"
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
                    className="h-13 text-lg md:text-lg"
                    value={form.confirmPassword}
                    onChange={set('confirmPassword')}
                    onBlur={check.touch('confirmPassword')}
                  />
                )}
              </FormField>
            </div>
          </Say>
        )}
      </form>
      <AlertDialog open={confirming} onOpenChange={(open) => !create.pending && setConfirming(open)}>
        <AlertDialogContent aria-busy={create.pending}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the example data?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This deletes everything in ${org}: every account, activity and hour log, including any you added. ${named} starts empty. This can’t be undone.`}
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
    </Doorway>
  )
}
