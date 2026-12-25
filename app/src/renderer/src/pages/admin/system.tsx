/** Admin email outbox, audit log, and settings (add a coordinator, reset demo data). */
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { History, MailX, Search } from 'lucide-react'
import { toast } from 'sonner'
import { RECENT_LIMIT } from '@shared/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { FieldGroup } from '@/components/ui/field'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { EmptyState, Loader, PageBody, PageHeader, Panel } from '@/components/page'
import { Pill } from '@/components/status'
import { FormField } from '@/components/form'
import { useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtWhen } from '@/lib/format'
import { cn } from '@/lib/utils'

const TYPE_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  shift_invite: 'Invitation',
  signup_confirmed: 'Sign-up',
  signup_waitlisted: 'Waitlist',
  signup_cancelled: 'Cancelled',
  waitlist_promoted: 'Moved up',
  hours_approved: 'Approved',
  hours_rejected: 'Not approved',
  hours_reopened: 'Reopened',
  shift_reminder: 'Reminder',
  password_reset: 'New password',
  activity_changed: 'Changed',
  activity_cancelled: 'Cancelled'
}

export function Outbox(): React.JSX.Element {
  const [q, setQ] = useState('')
  const list = useQuery('notifications.outbox', q.trim())
  const [openId, setOpenId] = useState<number | null>(null)
  const open = list.data?.find((n) => n.id === openId) ?? list.data?.[0]

  return (
    <>
      <PageHeader
        title="Email outbox"
        subtitle="Every message Turnout has written, as volunteers read it in Notifications. No real email is sent."
      />
      <PageBody>
        <div className="relative mb-4 w-[320px]" role="search">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            data-page-search
            aria-label="Search emails"
            className="pl-9"
            placeholder="Search by recipient or subject"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <Loader query={list} skeleton="table">
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={<MailX />}
                title="No emails found"
                description="Emails appear here when volunteers sign up or hours are reviewed."
              />
            ) : (
              <div className="grid grid-cols-1 overflow-hidden rounded-2xl border bg-card lg:min-h-[480px] lg:grid-cols-[380px_minmax(0,1fr)]">
                <ul className="max-h-[28vh] divide-y overflow-y-auto border-b lg:max-h-[640px] lg:border-r lg:border-b-0" aria-label="Emails">
                  {rows.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        aria-current={open?.id === n.id}
                        onClick={() => setOpenId(n.id)}
                        className={cn(
                          'relative isolate w-full px-4 py-3 text-left focus-visible:-outline-offset-2 not-focus-visible:active:bg-muted',
                          open?.id === n.id
                            ? 'bg-accent before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-foreground/5 before:opacity-0 before:transition-opacity before:duration-feedback hover:before:opacity-100'
                            : 'hover:bg-muted/60'
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-medium">{n.recipientEmail}</span>
                          <Pill className="h-5">{TYPE_LABELS[n.type] ?? n.type}</Pill>
                        </span>
                        <span className="mt-0.5 block truncate text-sm">{n.subject}</span>
                        <span className="block text-xs text-muted-foreground">
                          {fmtWhen(n.createdAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                  {rows.length >= RECENT_LIMIT && (
                    <li className="p-4 text-sm text-muted-foreground">
                      Showing the newest {RECENT_LIMIT}. Search by recipient or subject to find
                      older emails.
                    </li>
                  )}
                </ul>
                {open && (
                  // Keyed by email so each pick fades in rather than swapping text in place; same quick fade as Help answers.
                  <article
                    key={open.id}
                    className="turnout-in p-4 wrap-anywhere duration-pop ease-snappy fade-in-0 max-lg:flex max-lg:flex-col lg:p-6"
                    aria-label="Email preview"
                  >
                    <dl className="grid grid-cols-[64px_minmax(0,1fr)] gap-y-1 border-b pb-4 text-sm">
                      <dt className="text-muted-foreground">From</dt>
                      <dd>Turnout &lt;no-reply@turnout.test&gt;</dd>
                      <dt className="text-muted-foreground">To</dt>
                      <dd>{open.recipientEmail}</dd>
                      <dt className="text-muted-foreground">Sent</dt>
                      <dd>{fmtWhen(open.createdAt)}</dd>
                    </dl>
                    <h2 className="text-lg font-medium max-lg:order-first max-lg:mb-3 lg:mt-4">{open.subject}</h2>
                    <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line">
                      {open.body}
                    </p>
                  </article>
                )}
              </div>
            )
          }
        </Loader>
      </PageBody>
    </>
  )
}

const ACTION_LABELS: Record<string, string> = {
  invite: 'Invited volunteer',
  approve_hours: 'Approved hours',
  reject_hours: 'Sent back hours',
  reopen_hours: 'Reopened hours',
  create: 'Created activity',
  update: 'Edited activity',
  cancel: 'Cancelled activity',
  delete: 'Deleted activity',
  issue_certificate: 'Issued certificate',
  create_admin: 'Added coordinator',
  update_account: 'Changed own account',
  change_password: 'Changed own password',
  reset_password: 'Reset password',
  signup: 'Signed up',
  seed: 'Loaded demo data'
}

export function AuditLog(): React.JSX.Element {
  const list = useQuery('audit.list')
  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Who changed what, and when. Entries can’t be edited."
      />
      <PageBody>
        <Loader query={list} skeleton="table">
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={<History />}
                title="No activity yet"
                description="Changes made in Turnout will be recorded here."
              />
            ) : (
              <div className="rounded-2xl border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">When</TableHead>
                      <TableHead>Who</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead className="pr-4">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => {
                      const action = ACTION_LABELS[r.action] ?? r.action.replaceAll('_', ' ')
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="pl-4 text-muted-foreground">
                            {fmtWhen(r.at)}
                          </TableCell>
                          <TableCell className="font-medium">{r.actorName}</TableCell>
                          <TableCell>{action}</TableCell>
                          <TableCell className="pr-4 whitespace-normal text-muted-foreground">
                            {r.detail !== action && r.detail}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                {rows.length >= RECENT_LIMIT && (
                  <p className="border-t p-4 text-sm text-muted-foreground">
                    Showing the newest {RECENT_LIMIT} changes.
                  </p>
                )}
              </div>
            )
          }
        </Loader>
      </PageBody>
    </>
  )
}

/** The organization's name: shown on sign-in, the sidebar, reports and certificates. */
function OrgName(): React.JSX.Element {
  const { org, setOrg } = useSession()
  const [name, setName] = useState(org)
  const save = useMutation('org.update', { success: 'Organization name saved.' })
  return (
    <Panel
      title="Your organization"
      description="Shown on the sign-in screen, the sidebar, reports, and certificates."
    >
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          const saved = await save.run({ name })
          if (saved !== undefined) {
            setOrg(saved)
            setName(saved)
          }
        }}
      >
        <FieldGroup className="gap-4">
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
          <Button
            type="submit"
            className="w-fit"
            pending={save.pending}
            disabled={name.trim() === org}
          >
            Save name
          </Button>
        </FieldGroup>
      </form>
    </Panel>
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
    <>
      <PageHeader title="Settings" />
      <PageBody className="mx-0 grid max-w-[1000px] gap-5 lg:grid-cols-2">
        <OrgName />
        <Panel
          title="Add a coordinator"
          description="Coordinators can manage activities, approve hours, and see every volunteer."
        >
          <form onSubmit={submit} noValidate>
            <FieldGroup className="gap-4">
              <FormField label="Full name" error={create.fieldErrors.fullName}>
                {(p) => <Input {...p} value={form.fullName} onChange={set('fullName')} />}
              </FormField>
              <FormField label="Email" error={create.fieldErrors.email}>
                {(p) => <Input {...p} type="email" value={form.email} onChange={set('email')} />}
              </FormField>
              <FormField
                label="Temporary password"
                error={create.fieldErrors.password}
                hint="At least 8 characters, with a letter and a number. They can change it in My account."
              >
                {(p) => (
                  <Input
                    {...p}
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={set('password')}
                  />
                )}
              </FormField>
              <Button type="submit" className="w-fit" pending={create.pending}>
                Add coordinator
              </Button>
            </FieldGroup>
          </form>
        </Panel>
        {/* Only the example organization can be reset; a real nonprofit's data is never replaced. */}
        {example && (
          <Panel
            title="Example data"
            description="Put back the example organization, its volunteers, and activities. Use this before a presentation."
          >
            <AlertDialog open={confirmReset} onOpenChange={(open) => !reset.pending && setConfirmReset(open)}>
              <AlertDialogTrigger asChild>
                <Button variant="outline">Reset demo data</Button>
              </AlertDialogTrigger>
              <AlertDialogContent aria-busy={reset.pending}>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This deletes every account, activity, and hour log, then loads the demo data
                    again. You’ll be logged out.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={reset.pending}>Keep my data</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
                    pending={reset.pending}
                    onClick={async (e) => {
                      e.preventDefault() // stay open with the spinner while the example data reloads
                      if ((await reset.run(undefined)) !== undefined) {
                        toast.success('Demo data restored. Log in again to continue.')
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
          </Panel>
        )}
      </PageBody>
    </>
  )
}
