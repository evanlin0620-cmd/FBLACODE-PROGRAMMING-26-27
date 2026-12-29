import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Building2, Database, Mail, MailOpen, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { RECENT_LIMIT } from '@shared/types'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { FormField } from '@/components/form'
import { useMutation, useQuery } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fmtWhen } from '@/lib/format'
import { Columns, Desk, Empty, Find, Item, Person, Row, Section } from './ui'

const mailTypes: Record<string, string> = {
  welcome: 'Welcome', shift_invite: 'Invitation', signup_confirmed: 'Sign-up',
  signup_waitlisted: 'Waitlist', signup_cancelled: 'Cancelled', waitlist_promoted: 'Moved up',
  hours_approved: 'Approved', hours_rejected: 'Not approved', hours_reopened: 'Reopened',
  shift_reminder: 'Reminder', password_reset: 'New password', activity_changed: 'Changed',
  activity_cancelled: 'Cancelled'
}

export function Outbox() {
  const [q, setQ] = useState('')
  const [id, setId] = useState<number>()
  const list = useQuery('notifications.outbox', q.trim())
  const rows = list.data ?? []
  const open = rows.find(n => n.id === id) ?? rows[0]
  const cols = 'minmax(0,1fr) 86px 144px'
  return <Desk title="Email outbox" count={list.data?.length} detail={open ? <article aria-label="Email preview">
    <h2>{open.subject}</h2>
    <div className="wb-kicker"><MailOpen size={17} />{mailTypes[open.type] ?? open.type}</div>
    <dl className="wb-facts grid-cols-[40px_minmax(0,1fr)]">
      <dt>From</dt><dd>Turnout &lt;no-reply@turnout.test&gt;</dd>
      <dt>To</dt><dd>{open.recipientEmail}</dd>
      <dt>Sent</dt><dd>{fmtWhen(open.createdAt)}</dd>
    </dl>
    <div className="border-t pt-4"><p className="wb-copy">{open.body}</p></div>
  </article> : <Empty>Choose a message to preview it.</Empty>}>
    <div className="wb-bar flex-wrap">
      <Find value={q} set={setQ} label="Search by recipient or subject" />
      <span className="wb-caption">Nothing is emailed.</span>
    </div>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Message</span><span>Type</span><span>Sent</span></Columns>
      {rows.map(n => <Row key={n.id} cols={cols} active={n.id === open?.id} select={() => setId(n.id)}>
        <Item title={n.subject} sub={n.recipientEmail}><span className="wb-mark"><Mail size={16} /></span></Item>
        <span className="truncate wb-caption">{mailTypes[n.type] ?? n.type}</span>
        <span className="wb-caption tabular-nums">{fmtWhen(n.createdAt)}</span>
      </Row>)}
      {!rows.length && <Empty>{list.error?.message ?? (list.loading ? 'Loading…' : 'No emails found.')}</Empty>}
      {rows.length >= RECENT_LIMIT && <p className="wb-caption px-[var(--wb-pad)] py-3">Showing the newest {RECENT_LIMIT}. Search for older messages.</p>}
    </div>
  </Desk>
}

const actionLabels: Record<string, string> = {
  invite: 'Invited volunteer', approve_hours: 'Approved hours', reject_hours: 'Sent back hours',
  reopen_hours: 'Reopened hours', create: 'Created activity', update: 'Edited activity',
  cancel: 'Cancelled activity', delete: 'Deleted activity', issue_certificate: 'Issued certificate',
  create_admin: 'Added coordinator', update_account: 'Changed own account',
  change_password: 'Changed own password', reset_password: 'Reset password',
  signup: 'Signed up', seed: 'Loaded demo data'
}

export function AuditLog() {
  const list = useQuery('audit.list')
  const [id, setId] = useState<number>()
  const rows = list.data ?? []
  const open = rows.find(r => r.id === id) ?? rows[0]
  const label = (action: string) => actionLabels[action] ?? action.replaceAll('_', ' ')
  const cols = 'minmax(0,1fr) minmax(0,.85fr) 144px'
  return <Desk title="Audit log" count={list.data?.length} detail={open ? <>
    <h2>{label(open.action)}</h2>
    <div className="wb-facts">
      <p>{open.actorName}</p>
      <p className="tabular-nums">{fmtWhen(open.at)}</p>
    </div>
    {open.detail && open.detail !== label(open.action) && <Section title="Details"><p className="wb-copy">{open.detail}</p></Section>}
  </> : null}>
    <div className="wb-bar"><span className="wb-caption">Who changed what, and when. Entries are read-only.</span></div>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Action</span><span>Who</span><span>When</span></Columns>
      {rows.map(r => {
        const action = label(r.action)
        return <Row key={r.id} cols={cols} active={r.id === open?.id} select={() => setId(r.id)}>
          <Item title={action} sub={r.detail === action ? undefined : r.detail} />
          <Item title={r.actorName}><Person name={r.actorName} /></Item>
          <span className="wb-caption tabular-nums">{fmtWhen(r.at)}</span>
        </Row>
      })}
      {!rows.length && <Empty>{list.error?.message ?? (list.loading ? 'Loading…' : 'No changes recorded yet.')}</Empty>}
      {rows.length >= RECENT_LIMIT && <p className="wb-caption px-[var(--wb-pad)] py-3">Showing the newest {RECENT_LIMIT} changes.</p>}
    </div>
  </Desk>
}

function Organization() {
  const { org, setOrg } = useSession()
  const [name, setName] = useState(org)
  const save = useMutation('org.update', { success: 'Organization name saved.' })
  return <>
    <h2>Your organization</h2>
    <p className="wb-copy mb-4">The name appears on sign-in, reports, and certificates.</p>
    <form className="wb-form" noValidate onSubmit={async e => {
      e.preventDefault()
      const saved = await save.run({ name })
      if (saved !== undefined) { setOrg(saved); setName(saved) }
    }}>
      <FormField label="Organization name" error={save.fieldErrors.name}>{p =>
        <input {...p} className="wb-field" autoComplete="organization" value={name} onChange={e => {
          setName(e.target.value)
          save.clearField('name')
        }} />
      }</FormField>
      <Button type="submit" className="wb-btn wb-primary justify-self-start disabled:opacity-55" pending={save.pending} disabled={name.trim() === org}>Save name</Button>
    </form>
  </>
}

const blankCoordinator = { fullName: '', email: '', password: '' }
function Coordinator() {
  const [form, setForm] = useState(blankCoordinator)
  const create = useMutation('auth.createAdmin', { success: 'Coordinator account created.' })
  return <>
    <h2>Add a coordinator</h2>
    <p className="wb-copy mb-4">Coordinators can manage activities, approve hours, and see every volunteer.</p>
    <form className="wb-form" noValidate onSubmit={async e => {
      e.preventDefault()
      if (await create.run(form)) setForm(blankCoordinator)
    }}>
      {([
        ['fullName', 'Full name', 'text', undefined],
        ['email', 'Email', 'email', undefined],
        ['password', 'Temporary password', 'password', 'At least 8 characters, with a letter and a number. They can change it in My account.']
      ] as const).map(([key, label, type, hint]) => <FormField key={key} label={label} hint={hint} error={create.fieldErrors[key]}>{p =>
        <input {...p} className="wb-field" type={type} autoComplete={key === 'password' ? 'new-password' : undefined}
          value={form[key]} onChange={e => {
            setForm({ ...form, [key]: e.target.value })
            create.clearField(key)
          }} />
      }</FormField>)}
      <Button type="submit" className="wb-btn wb-primary justify-self-start" pending={create.pending}>Add coordinator</Button>
    </form>
  </>
}

function ExampleData() {
  const { setUser } = useSession()
  const navigate = useNavigate()
  const reset = useMutation('demo.reset')
  const [open, setOpen] = useState(false)
  return <>
    <h2>Example data</h2>
    <p className="wb-copy mb-4">Restore the example organization, volunteers, and activities before a presentation.</p>
    <AlertDialog open={open} onOpenChange={next => !reset.pending && setOpen(next)}>
      <AlertDialogTrigger asChild><button type="button" className="wb-btn">Reset demo data</button></AlertDialogTrigger>
      <AlertDialogContent aria-busy={reset.pending}>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset all data?</AlertDialogTitle>
          <AlertDialogDescription>This deletes every account, activity, and hour log, then loads the demo data again. You’ll be logged out.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={reset.pending}>Keep my data</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" pending={reset.pending} onClick={async e => {
            e.preventDefault()
            if (await reset.run(undefined) !== undefined) {
              toast.success('Demo data restored. Log in again to continue.')
              setUser(null)
              navigate('/login')
            }
          }}>Reset everything</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
}

const settings = [
  { title: 'Organization', description: 'Name shown across Turnout', Icon: Building2, Detail: Organization },
  { title: 'Coordinators', description: 'Create a coordinator account', Icon: UserPlus, Detail: Coordinator },
  { title: 'Example data', description: 'Restore the example organization', Icon: Database, Detail: ExampleData }
]

export function Settings() {
  const { example } = useSession()
  const [choice, select] = useState(0)
  const rows = example ? settings : settings.slice(0, 2)
  const { Detail } = rows[choice] ?? rows[0]!
  const cols = 'minmax(0,1fr)'
  return <Desk title="Settings" detail={<Detail />}>
    <div className="wb-scroll">
      <Columns cols={cols}><span>Setting</span></Columns>
      {rows.map(({ title, description, Icon }, i) => <Row key={title} cols={cols} active={choice === i} select={() => select(i)}>
        <Item title={title} sub={description}><span className="wb-mark"><Icon size={17} /></span></Item>
      </Row>)}
    </div>
  </Desk>
}
