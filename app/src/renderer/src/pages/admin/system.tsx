/** The two day-by-day records (email outbox, audit log) and settings. */
import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ChevronDown, History, MailX, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { FormField } from '@/components/form'
import { RestoreBackup } from '@/components/restore-backup'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtDate, fmtTime, fmtWhen, today } from '@/lib/format'
import { contactSchema } from '@shared/schemas'
import { RECENT_LIMIT, type Contact } from '@shared/types'
import { Group, Masthead, Page, Panel, groupBy, longDay } from '@/components/kit'

// ---------- Day by day: outbox and audit ----------

/** Newest-first rows, a Group per day. */
function Days<T>({
  rows,
  stamp,
  children
}: {
  rows: readonly T[]
  stamp: (r: T) => string
  children: (r: T) => ReactNode
}): React.JSX.Element {
  return (
    <div>
      {groupBy(
        [...rows].sort((a, b) => stamp(b).localeCompare(stamp(a))),
        (r) => stamp(r).slice(0, 10)
      ).map(([day, items]) => (
        <Group
          key={day}
          title={day === today() ? 'Today' : day.slice(0, 4) === today().slice(0, 4) ? longDay(day) : fmtDate(day)}
        >
          <Panel>
            <ul className="divide-y">{items.map(children)}</ul>
          </Panel>
        </Group>
      ))}
    </div>
  )
}

const TYPE_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  shift_invite: 'Invitation',
  signup_confirmed: 'Sign-up',
  signup_waitlisted: 'Waitlist',
  signup_cancelled: 'Cancelled',
  waitlist_promoted: 'Moved up',
  hours_approved: 'Approved',
  hours_rejected: 'Sent back',
  hours_reopened: 'Reopened',
  shift_reminder: 'Reminder',
  password_reset: 'New password',
  activity_changed: 'Changed',
  activity_cancelled: 'Cancelled'
}

export function Outbox(): React.JSX.Element {
  const [q, setQ] = useState('')
  const list = useQuery('notifications.outbox', q.trim())
  const page = useShowMore(list.data, q.trim())
  return (
    <Page>
      <Masthead
        title="Sent messages"
        sub="Every message Turnout has written, as volunteers read it in Notifications. Nothing is emailed."
      />
      <div className="relative mb-8 max-w-sm" role="search">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
        <Input
          data-page-search
          aria-label="Search messages"
          className="h-10 rounded-full pr-4 pl-10"
          placeholder="Recipient or subject"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              icon={<MailX />}
              title="No messages found"
              description="Messages appear here when volunteers sign up or hours are reviewed."
            />
          ) : (
            <>
              <Days rows={page.shown} stamp={(n) => n.createdAt}>
                {(n) => (
                  <li key={n.id}>
                    <details className="group">
                      <summary className="grid cursor-pointer list-none grid-cols-[5rem_6.5rem_minmax(0,1fr)_1rem] items-baseline gap-4 px-5 py-4 hover:bg-accent focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
                        <span className="text-sm tabular-nums">{fmtTime(n.createdAt)}</span>
                        <span className="text-sm font-semibold">{TYPE_LABELS[n.type] ?? n.type}</span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          <span className="block text-base">{n.subject}</span>
                          <span className="block text-sm text-text-2">{n.recipientEmail}</span>
                        </span>
                        <ChevronDown className="size-4 self-center group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="border-t px-5 py-4 [overflow-wrap:anywhere] group-open:turnout-in group-open:duration-pop group-open:ease-snappy group-open:fade-in-0">
                        <dl className="grid grid-cols-[4rem_minmax(0,1fr)] gap-y-1 text-sm text-text-2">
                          <dt>From</dt>
                          <dd>Turnout &lt;no-reply@turnout.test&gt;</dd>
                          <dt>To</dt>
                          <dd>{n.recipientEmail}</dd>
                          <dt>Date</dt>
                          <dd>{fmtWhen(n.createdAt)}</dd>
                        </dl>
                        <p className="mt-4 max-w-[65ch] text-base leading-relaxed whitespace-pre-line">{n.body}</p>
                      </div>
                    </details>
                  </li>
                )}
              </Days>
              <ShowMore page={page} noun="messages" />
              {rows.length >= RECENT_LIMIT && (
                <p className="mt-4 text-sm text-text-2">
                  Showing the newest {RECENT_LIMIT}. Search by recipient or subject to find older messages.
                </p>
              )}
            </>
          )
        }
      </Loader>
    </Page>
  )
}

const ACTION_LABELS: Record<string, string> = {
  invite: 'Invited volunteer',
  approve_hours: 'Approved hours',
  reject_hours: 'Sent back hours',
  reopen_hours: 'Reopened hours',
  create: 'Created shift',
  update: 'Edited shift',
  cancel: 'Cancelled shift',
  delete: 'Deleted shift',
  issue_certificate: 'Issued certificate',
  create_admin: 'Added coordinator',
  update_account: 'Changed own account',
  change_password: 'Changed own password',
  reset_password: 'Reset password',
  add_volunteer: 'Added volunteer',
  update_contact: 'Changed coordinator contact',
  save_backup: 'Saved a backup',
  restore_backup: 'Restored a backup',
  signup: 'Signed up',
  seed: 'Loaded demo data'
}

export function AuditLog(): React.JSX.Element {
  const list = useQuery('audit.list')
  return (
    <Page>
      <Masthead title="Audit log" sub="Who changed what, and when. Entries can’t be edited." />
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon={<History />} title="Nothing recorded yet" description="Changes made in Turnout will be recorded here." />
          ) : (
            <>
              <Days rows={rows} stamp={(r) => r.at}>
                {(r) => {
                  const action = ACTION_LABELS[r.action] ?? r.action.replaceAll('_', ' ')
                  return (
                    <li key={r.id} className="grid grid-cols-[5rem_minmax(0,10rem)_minmax(0,1fr)] items-baseline gap-4 px-5 py-4 [overflow-wrap:anywhere]">
                      <span className="text-sm tabular-nums">{fmtTime(r.at)}</span>
                      <span className="font-semibold">{r.actorName}</span>
                      <span className="min-w-0">
                        {action}
                        {r.detail !== action && <span className="block text-sm text-text-2">{r.detail}</span>}
                      </span>
                    </li>
                  )
                }}
              </Days>
              {rows.length >= RECENT_LIMIT && <p className="mt-4 text-sm text-text-2">Showing the newest {RECENT_LIMIT} changes.</p>}
            </>
          )
        }
      </Loader>
    </Page>
  )
}

// ---------- Settings ----------

function Topic({ title, about, children }: { title: string; about: string; children: ReactNode }): React.JSX.Element {
  return (
    <section>
      <Panel className="p-6">
        <h2 className="type-section">{title}</h2>
        <p className="mt-1 mb-5 text-sm text-text-2">{about}</p>
        {children}
      </Panel>
    </section>
  )
}

/** The organization's name: shown on sign-in, the top bar, reports and certificates. */
function OrgName(): React.JSX.Element {
  const { org, setOrg } = useSession()
  const [name, setName] = useState(org)
  const save = useMutation('org.update', { success: 'Organization name saved.' })
  return (
    <Topic title="Your organization" about="Shown on the sign-in screen, the sidebar, reports, and certificates.">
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
          <Button type="submit" variant="outline" className="w-fit" pending={save.pending} disabled={name.trim() === org}>
            Save name
          </Button>
        </FieldGroup>
      </form>
    </Topic>
  )
}

/** Who volunteers reach when they're late or can't come: shown to them beside their shifts and in Help. */
function ContactForm({ initial }: { initial: Contact }): React.JSX.Element {
  const [saved, setSaved] = useState(initial)
  const [form, setForm] = useState(initial)
  const save = useMutation('org.setContact', { success: 'Contact saved.' })
  const check = useLiveCheck(contactSchema, { ...form }, save.fieldErrors)
  const field = (k: keyof Contact): React.ComponentProps<typeof Input> => ({
    value: form[k],
    onBlur: check.touch(k),
    onChange: (e) => {
      setForm({ ...form, [k]: e.target.value })
      save.clearField(k)
      if (k !== 'phone') save.clearField('phone') // "a name needs a phone or an email" sits there
    }
  })
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        check.touchAll()
        const next = await save.run(form)
        if (!next) return
        setSaved(next)
        setForm(next)
      }}
    >
      <FieldGroup className="gap-4">
        <FormField label="Name" error={check.error('name')}>
          {(p) => <Input {...p} {...field('name')} />}
        </FormField>
        <div className="grid grid-cols-2 items-start gap-3">
          <FormField label="Phone" error={check.error('phone')}>
            {(p) => <Input {...p} type="tel" {...field('phone')} />}
          </FormField>
          <FormField label="Email" error={check.error('email')}>
            {(p) => <Input {...p} type="email" {...field('email')} />}
          </FormField>
        </div>
        <Button
          type="submit"
          variant="outline"
          className="w-fit"
          pending={save.pending}
          disabled={(Object.keys(form) as (keyof Contact)[]).every((k) => form[k].trim() === saved[k])}
        >
          Save contact
        </Button>
      </FieldGroup>
    </form>
  )
}

function ContactTopic(): React.JSX.Element {
  const contact = useQuery('org.contact')
  return (
    <Topic title="Coordinator contact" about="Who volunteers reach if they’re late or can’t come. Every volunteer can see it. Leave it empty to show nothing.">
      <Loader query={contact} skeleton="form">
        {(c) => <ContactForm initial={c} />}
      </Loader>
    </Topic>
  )
}

function Backup(): React.JSX.Element {
  const save = useMutation('backup.save')
  return (
    <Topic
      title="Backup"
      about="One file with everything in Turnout. Restore it if this computer breaks, or to move to a new one. It holds everyone’s names, emails, phone numbers and hours, so keep it somewhere safe and private."
    >
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          pending={save.pending}
          onClick={async () => {
            const file = await save.run(undefined)
            if (file?.saved) toast.success('Backup saved.', { description: file.path })
          }}
        >
          Save a backup
        </Button>
        <RestoreBackup />
      </div>
    </Topic>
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
    <Page>
      <Masthead title="Settings" />
      <div className="flex max-w-[680px] flex-col gap-5">
      <OrgName />
      <ContactTopic />
      <Topic title="Add a coordinator" about="Coordinators can manage shifts, approve hours, and see every volunteer.">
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
                <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
              )}
            </FormField>
            <Button type="submit" className="w-fit" pending={create.pending}>
              Add coordinator
            </Button>
          </FieldGroup>
        </form>
      </Topic>
      <Backup />
      {/* Only the example organization can be reset; a real nonprofit's data is never replaced. */}
      {example && (
        <section className="mt-9 px-6">
          <h2 className="type-name">Example data</h2>
          <p className="mt-1 mb-4 text-sm text-text-2">
            Put back the example organization, its volunteers, and shifts. Use this before a presentation.
          </p>
          <AlertDialog open={confirmReset} onOpenChange={(open) => !reset.pending && setConfirmReset(open)}>
            <AlertDialogTrigger asChild>
              <Button data-slot="button" variant="outline" size="sm">Reset demo data</Button>
            </AlertDialogTrigger>
            <AlertDialogContent aria-busy={reset.pending}>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This deletes every account, shift, and hour log, then loads the demo data again. You’ll be logged out.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={reset.pending}>Keep my data</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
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
        </section>
      )}
      </div>
    </Page>
  )
}
