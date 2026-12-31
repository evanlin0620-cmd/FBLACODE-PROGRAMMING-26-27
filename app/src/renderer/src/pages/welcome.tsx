/**
 * First-run setup: name the nonprofit on the right, or open the example organization on the left.
 * Keeps the example-data confirmation and both example accounts.
 */
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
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
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { RestoreBackup } from '@/components/restore-backup'
import { useLiveCheck, useMutation } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { setupSchema } from '@shared/schemas'
import { DEMO_ADMIN, DEMO_VOLUNTEER } from '@shared/types'
import { Door, Wall, useLanding } from './login'
import { TextLink } from '@/components/kit'

const DEMO = { volunteer: DEMO_VOLUNTEER, admin: DEMO_ADMIN }

/** The example organization's two accounts, one click each. On a fresh install the click loads the example first. */
function ExampleAccounts(): React.JSX.Element {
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
    { role: 'volunteer' as const, title: 'Try as a volunteer', who: 'Maria Lopez finds shifts and logs hours' },
    { role: 'admin' as const, title: 'Try as a coordinator', who: 'Dana Whitfield adds shifts and checks hours' }
  ]
  return (
    <section aria-label="Example accounts" className="mb-7">
      <div className="grid grid-cols-2 gap-3 max-lg:grid-cols-1">
        {roles.map((r) => (
          <Button
            key={r.role}
            variant="outline"
            className="h-auto justify-between rounded-2xl py-3 text-left whitespace-normal"
            disabled={opening !== null}
            aria-busy={opening === r.role || undefined}
            onClick={() => void open(r.role)}
          >
            <span className="min-w-0">
              <span className="block text-base font-semibold">{opening === r.role ? 'Opening…' : r.title}</span>
              <span className="block text-xs font-normal text-text-2">{r.who}</span>
            </span>
            {opening === r.role && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />}
          </Button>
        ))}
      </div>
    </section>
  )
}

// ---------- First-run setup ----------

/**
 * First run: name the nonprofit and create its first coordinator, or open the example organization.
 * Reached again from the example's sign-in, where creating an organization replaces the example after a confirmation.
 */
export function WelcomePage(): React.JSX.Element {
  const { org, example, refreshSetup } = useSession()
  const [confirming, setConfirming] = useState(false)
  const [form, setForm] = useState({ orgName: '', fullName: '', email: '', password: '', confirmPassword: '' })
  const create = useMutation('setup.create')
  const check = useLiveCheck(setupSchema, form, create.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const land = useLanding()
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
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
      description: 'Add a shift, then add your volunteers. They can also choose “Create an account” on the sign-in screen.'
    })
    land(u)
  }

  return (
    <Door title="Set up your organization" roomy wall={<Wall title={example ? org : 'Try Turnout'}><ExampleAccounts /></Wall>}>
      <h1 className="type-page">Set up your organization</h1>
      <p className="mt-3 text-text-2 [@media(max-height:720px)]:mt-1.5">
        {example ? (
          <>
            Create the first coordinator account.{' '}
            <span className="font-medium text-warning">
              This removes the example data and anything added to it.
            </span>
          </>
        ) : (
          'Create the first coordinator account. You can add volunteers after that.'
        )}
      </p>
      <form onSubmit={submit} noValidate className="mt-7 [@media(max-height:720px)]:mt-4">
        <FieldGroup className="gap-4 [@media(max-height:720px)]:gap-3">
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
          <div className="grid grid-cols-2 items-start gap-3">
            <FormField label="Your name" error={check.error('fullName')}>
            {(p) => (
              <Input {...p} autoComplete="name" value={form.fullName} onChange={set('fullName')} onBlur={check.touch('fullName')} />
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
          <FormField label="Password" error={check.error('password')} hint="At least 8 characters, with a letter and a number.">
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
          <Button type="submit" className="mt-1 h-11 self-start px-7" pending={create.pending}>
            Create organization
          </Button>
        </FieldGroup>
      </form>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm [@media(max-height:720px)]:mt-3">
        {/* The example's longer notice leaves no room for this line in a short window. */}
        <span className={cn('text-text-2', example && '[@media(max-height:720px)]:hidden')}>Moving from another computer?</span>
        <RestoreBackup size="sm" />
        {example && <span className="ml-auto"><TextLink to="/login">Back to sign in</TextLink></span>}
      </div>
      <AlertDialog open={confirming} onOpenChange={(open) => !create.pending && setConfirming(open)}>
        <AlertDialogContent aria-busy={create.pending}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the example data?</AlertDialogTitle>
            <AlertDialogDescription>
              {`This deletes everything in ${org}: every account, shift and hour log, including any you added. ${form.orgName.trim()} starts empty. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={create.pending}>Keep the example</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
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
    </Door>
  )
}
