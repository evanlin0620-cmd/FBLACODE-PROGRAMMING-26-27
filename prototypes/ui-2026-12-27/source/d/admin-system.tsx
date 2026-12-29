// PROTOTYPE variant D: messages written, the change log, and settings.
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ChevronDown, Search } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { Loader, ShowMore } from '@/components/page'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fmtWhen } from '@/lib/format'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'
import { RECENT_LIMIT } from '@shared/types'
import { Page } from './shared'

const TYPE_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  shift_invite: 'Invitation',
  signup_confirmed: 'Sign-up',
  signup_waitlisted: 'Waitlist',
  signup_cancelled: 'Sign-up cancelled',
  waitlist_promoted: 'Moved up',
  hours_approved: 'Hours approved',
  hours_rejected: 'Hours sent back',
  hours_reopened: 'Hours reopened',
  shift_reminder: 'Reminder',
  password_reset: 'New password',
  activity_changed: 'Shift changed',
  activity_cancelled: 'Shift cancelled'
}

export function Outbox(): React.JSX.Element {
  const [q, setQ] = useState('')
  const list = useQuery('notifications.outbox', q.trim())
  const [openId, setOpenId] = useState<number | null>()
  const page = useShowMore(list.data, q.trim(), 50)
  return (
    <Page title="Email outbox" lead="Every message Turnout has written, as volunteers read it in Notifications. Nothing is emailed.">
      <div className="max-w-3xl">
        <div className="relative mb-5 w-80" role="search">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2" aria-hidden />
          <Input data-page-search aria-label="Search emails by recipient or subject" placeholder="Recipient or subject" className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Loader query={list} skeleton="table">
          {(rows) =>
            rows.length === 0 ? (
              <div className="py-6">
                <p className="text-2xl font-medium">{q.trim() ? 'No email matches that.' : 'No emails yet.'}</p>
                <p className="d-lead mt-2">{q.trim() ? 'Try another recipient or subject.' : 'They appear when volunteers sign up or hours are reviewed.'}</p>
              </div>
            ) : (
              <>
                <ul className="divide-y border-y" aria-label="Emails">
                  {page.shown.map((n) => {
                    // The newest is open until another is picked.
                    const open = openId === undefined ? n.id === rows[0]!.id : n.id === openId
                    return (
                      <li key={n.id}>
                        <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : n.id)} className="group flex w-full items-center gap-5 py-3.5 text-left focus-visible:-outline-offset-2">
                          <span className="min-w-0 flex-1">
                            <span className="block text-lg font-medium [overflow-wrap:anywhere] group-hover:underline">{n.subject}</span>
                            <span className="block text-base [overflow-wrap:anywhere] text-text-2">
                              {TYPE_LABELS[n.type] ?? n.type}, to {n.recipientEmail}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm text-text-2">{fmtWhen(n.createdAt)}</span>
                          <ChevronDown className={cn('size-5 shrink-0', open && 'rotate-180')} aria-hidden />
                        </button>
                        {open && (
                          <div className="max-w-xl pb-6 text-base wrap-anywhere">
                            <p className="mb-3 text-text-2">From Turnout &lt;no-reply@turnout.test&gt;</p>
                            <p className="leading-relaxed whitespace-pre-line">{n.body}</p>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
                <ShowMore page={page} noun="emails" />
                {rows.length >= RECENT_LIMIT && <p className="mt-4 text-base text-text-2">Showing the newest {RECENT_LIMIT}. Search to find older emails.</p>}
              </>
            )
          }
        </Loader>
      </div>
    </Page>
  )
}

const ACTION_LABELS: Record<string, string> = {
  invite: 'invited a volunteer',
  approve_hours: 'approved hours',
  reject_hours: 'sent back hours',
  reopen_hours: 'reopened hours',
  create: 'created a shift',
  update: 'edited a shift',
  cancel: 'cancelled a shift',
  delete: 'deleted a shift',
  issue_certificate: 'issued a certificate',
  create_admin: 'added a coordinator',
  update_account: 'changed their account',
  change_password: 'changed their password',
  reset_password: 'reset a password',
  signup: 'signed up',
  seed: 'loaded the example data'
}

export function AuditLog(): React.JSX.Element {
  const list = useQuery('audit.list')
  const page = useShowMore(list.data)
  return (
    <Page title="Change history" lead="Who changed what, and when. Entries can’t be edited.">
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 ? (
            <div className="py-6">
              <p className="text-2xl font-medium">Nothing has changed yet.</p>
              <p className="d-lead mt-2">Changes made in Turnout are recorded here.</p>
            </div>
          ) : (
            <div className="max-w-3xl">
              <ul className="divide-y border-y">
                {page.shown.map((r) => (
                  <li key={r.id} className="flex items-baseline gap-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-medium [overflow-wrap:anywhere]">
                        {r.actorName} {ACTION_LABELS[r.action] ?? r.action.replaceAll('_', ' ').replace(/^./, (c) => c.toLowerCase())}
                      </p>
                      {r.detail && r.action !== 'seed' && <p className="text-base [overflow-wrap:anywhere] text-text-2">{r.detail}</p>}
                    </div>
                    <span className="shrink-0 text-sm text-text-2">{fmtWhen(r.at)}</span>
                  </li>
                ))}
              </ul>
              <ShowMore page={page} noun="changes" />
              {rows.length >= RECENT_LIMIT && <p className="mt-4 text-base text-text-2">Showing the newest {RECENT_LIMIT} changes.</p>}
            </div>
          )
        }
      </Loader>
    </Page>
  )
}

function OrgName(): React.JSX.Element {
  const { org, setOrg } = useSession()
  const [name, setName] = useState(org)
  const save = useMutation('org.update', { success: 'Organization name saved.' })
  return (
    <section>
      <h2 className="text-2xl font-medium">What’s your organization called?</h2>
      <p className="mt-1 mb-4 text-base text-text-2">It shows on the sign-in screen, the sidebar, reports and certificates.</p>
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const saved = await save.run({ name })
          if (saved !== undefined) {
            setOrg(saved)
            setName(saved)
          }
        }}
      >
        <FormField label="Organization name" error={save.fieldErrors.name}>
          {(p) => (
            <Input
              {...p}
              autoComplete="organization"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                save.clearField('name')
              }}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" pending={save.pending} disabled={name.trim() === org}>
          Save name
        </Button>
      </form>
    </section>
  )
}

export function Settings(): React.JSX.Element {
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const create = useMutation('auth.createAdmin', { success: 'Coordinator account created.' })
  const reset = useMutation('demo.reset')
  const [confirmReset, setConfirmReset] = useState(false)
  const { setUser, example } = useSession()
  const navigate = useNavigate()

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (await create.run(form)) setForm({ fullName: '', email: '', password: '' })
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    create.clearField(k)
  }

  return (
    <Page title="Settings">
      <div className="max-w-xl">
        <OrgName />
        <section className="mt-14">
          <h2 className="text-2xl font-medium">Add another coordinator</h2>
          <p className="mt-1 mb-4 text-base text-text-2">Coordinators can manage shifts, approve hours and see every volunteer.</p>
          <form onSubmit={submit} noValidate className="space-y-4">
            <FormField label="Full name" error={create.fieldErrors.fullName}>
              {(p) => <Input {...p} value={form.fullName} onChange={set('fullName')} />}
            </FormField>
            <FormField label="Email" error={create.fieldErrors.email}>
              {(p) => <Input {...p} type="email" value={form.email} onChange={set('email')} />}
            </FormField>
            <FormField label="Temporary password" error={create.fieldErrors.password} hint="At least 8 characters, with a letter and a number. They can change it in My account.">
              {(p) => <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />}
            </FormField>
            <Button type="submit" size="lg" pending={create.pending}>
              Add coordinator
            </Button>
          </form>
        </section>
        {/* Only the example organization can be reset; a real nonprofit's data is never replaced. */}
        {example && (
          <section className="mt-14">
            <h2 className="text-2xl font-medium">Example data</h2>
            <p className="mt-1 mb-4 text-base text-text-2">Put back the example organization, its volunteers and shifts. Use this before a presentation.</p>
            <AlertDialog open={confirmReset} onOpenChange={(open) => !reset.pending && setConfirmReset(open)}>
              <AlertDialogTrigger asChild>
                <Button size="lg" variant="outline">
                  Reset example data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent aria-busy={reset.pending}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                  <AlertDialogDescription>This deletes every account, shift and hour log, then loads the example data again. You’ll be signed out.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={reset.pending}>Keep my data</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
                    pending={reset.pending}
                    onClick={async (e) => {
                      e.preventDefault() // stay open with the spinner while the example data reloads
                      if ((await reset.run(undefined)) !== undefined) {
                        toast.success('Example data restored. Sign in again to continue.')
                        setUser(null)
                        navigate('/login')
                      }
                    }}
                  >
                    Reset everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </section>
        )}
      </div>
    </Page>
  )
}
