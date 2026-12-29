// PROTOTYPE (throwaway): Workbench notifications, help and account, inside the shell. Sign-in and set-up are in
// other-auth.tsx, sign-up in signup.tsx.
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ShowMore } from '@/components/page'
import { api } from '@/lib/api'
import { fmtWhen } from '@/lib/format'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { accountSchema, changePasswordSchema } from '@shared/schemas'
import { FAQS, search, type Faq } from '@shared/help'
import { Desk, Empty, Find, Item, Row, Section } from './ui'
import { Login, Welcome } from './other-auth'
import { Signup } from './signup'

/** The one-line preview skips the greeting every email opens with, so the news shows. */
function preview(body: string): string {
  const text = body.replace(/^Hi [^\n]*,\n+/, '').replace(/\n+/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function Notifications() {
  const q = useQuery('notifications.mine')
  const markAll = useMutation('notifications.markRead')
  // Rows whose mark-read is still being sent. Each row sends its own, so choosing a second one fast is never dropped.
  const [marking, setMarking] = useState<ReadonlySet<number>>(new Set())
  const [text, setText] = useState('')
  const [id, setId] = useState<number>()
  const list = q.data ?? []
  const needle = text.trim().toLowerCase()
  const found = needle ? list.filter((n) => `${n.subject} ${n.body}`.toLowerCase().includes(needle)) : list
  const page = useShowMore(found, needle)
  const active = found.find((n) => n.id === id) ?? found[0]
  const unread = list.filter((n) => !n.readAt).length
  const cols = 'minmax(0,1fr) 168px'

  // Choosing a notification opens it, and that marks it read.
  const openOne = async (n: (typeof list)[number]): Promise<void> => {
    setId(n.id)
    if (n.readAt || marking.has(n.id) || markAll.pending) return
    setMarking((s) => new Set(s).add(n.id))
    try {
      await api('notifications.markRead', [n.id])
      await q.reload()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setMarking((s) => {
        const next = new Set(s)
        next.delete(n.id)
        return next
      })
    }
  }

  return (
    <Desk
      title="Notifications"
      count={found.length}
      actions={
        unread > 0 && (
          <button
            type="button"
            className="wb-btn"
            disabled={markAll.pending || marking.size > 0}
            onClick={async () => {
              await markAll.run([])
              q.reload()
            }}
          >
            <CheckCheck size={15} aria-hidden /> Mark all read
          </button>
        )
      }
      detail={
        active ? (
          <>
            <h2>{active.subject}</h2>
            <div className="wb-kicker">
              {active.readAt ? 'Read' : 'Unread'}, {fmtWhen(active.createdAt)}
            </div>
            <p className="wb-copy">{active.body}</p>
          </>
        ) : null
      }
    >
      <div className="wb-bar">
        <Find value={text} set={setText} label="Search notifications" />
      </div>
      <div className="wb-scroll">
        <div className="wb-columns" style={{ gridTemplateColumns: cols }}>
        <span>Subject</span>
        <span>Sent</span>
      </div>
        {page.shown.map((n) => (
          <Row key={n.id} cols={cols} active={n.id === active?.id} select={() => void openOne(n)}>
            <Item title={n.subject} sub={preview(n.body)}>
              <span className={'size-2 shrink-0 rounded-full ' + (n.readAt ? '' : 'bg-primary')} aria-hidden />
              {!n.readAt && <span className="sr-only">Unread: </span>}
            </Item>
            <span className="wb-caption whitespace-nowrap">{fmtWhen(n.createdAt)}</span>
          </Row>
        ))}
        {found.length > page.shown.length && <ShowMore page={page} noun="notifications" />}
        {!found.length && (
          <Empty>
            {q.error?.message ||
              (q.loading
                ? 'Loading…'
                : needle
                  ? `No notification matches “${text.trim()}”.`
                  : 'No notifications. Sign up for a shift and your confirmation will show up here.')}
          </Empty>
        )}
      </div>
    </Desk>
  )
}

const SHORTCUTS = [
  ['Search shifts and pages', 'Ctrl K'],
  ['Search this list', '/'],
  ['Next or previous row', '↑ ↓ or J K'],
  ['Go to the details', 'Enter'],
  ['Back to the list', 'Esc'],
  ['Open help', '?']
]

function Answer({ faq, label }: { faq: Faq; label?: string }) {
  return (
    <>
      <h2>{faq.question}</h2>
      {label && <div className="wb-kicker">{label}</div>}
      <p className="wb-copy max-w-[65ch]">{faq.answer}</p>
      {faq.link && (
        <div className="wb-actions">
          <Link className="wb-btn wb-primary" to={faq.link}>
            Take me there
          </Link>
        </div>
      )}
    </>
  )
}

const REVIEW_SHORTCUTS = [['Approve the entry', 'A'], ['Send it back', 'S'], ['Tick the entry', 'X']]

function Shortcuts() {
  const { role } = useUser()
  return (
    <Section title="Keyboard shortcuts">
      <div className="wb-facts">
        {[...SHORTCUTS, ...(role === 'admin' ? REVIEW_SHORTCUTS : [])].map(([label, key]) => (
          <p key={label} className="wb-line justify-between">
            <span>{label}</span>
            <kbd>{key}</kbd>
          </p>
        ))}
      </div>
    </Section>
  )
}

export function Help() {
  const user = useUser()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  // A topic chosen from the list opens as itself; a typed question shows its matches and opens the best one.
  const [id, setId] = useState<string>()
  const found = useMemo(() => (asked ? search(asked, user.role) : { faqs: [], sure: false }), [asked, user.role])
  const mine = FAQS.filter((f) => f.roles.includes(user.role))
  const groups = [...new Set(mine.map((f) => f.group))]
  const picked = id === undefined ? undefined : mine.find((f) => f.id === id)
  const best = picked ?? (asked ? found.faqs[0] : mine.find((f) => f.group === groups[0]))
  const cols = 'minmax(0,1fr)'

  const ask = (e?: FormEvent, q = text): void => {
    e?.preventDefault()
    setText(q)
    setAsked(q.trim())
    setId(undefined)
  }
  const topic = (f: Faq) => (
    <Row key={f.id} cols={cols} active={best?.id === f.id} select={() => setId(f.id)}>
      {/* Under a group heading the group is not repeated; a search result has no heading, so it names its group. */}
      <Item title={f.question} sub={asked ? f.group : undefined} />
    </Row>
  )

  return (
    <Desk
      title="Help & questions"
      count={asked ? found.faqs.length : mine.length}
      detail={
        best ? (
          <><Answer key={best.id} faq={best} label={picked || !asked ? undefined : found.sure ? 'Best answer' : 'Did you mean'} /><Shortcuts /></>
        ) : (
          <Shortcuts />
        )
      }
    >
      <form role="search" className="wb-bar" onSubmit={ask}>
        <Find value={text} set={setText} label="Ask a question" />
        <button type="submit" className="wb-btn wb-primary">Ask</button>
      </form>
      <div className="wb-scroll">
        {!asked && (
          <p className="wb-caption px-[var(--wb-pad)] pb-3">
            Try:{' '}
            {(user.role === 'admin'
              ? ['find a Spanish translator', 'why can’t I delete an activity', 'export a report']
              : ['cancel a shift', 'how does the waitlist work', 'get a certificate']
            ).map((s, i) => (
              <span key={s}>
                {i > 0 && ', '}
                <button type="button" className="wb-link" onClick={() => ask(undefined, s)}>{s}</button>
              </span>
            ))}
          </p>
        )}
        {asked
          ? found.faqs.map(topic)
          : groups.map((g) => (
              <section key={g} aria-label={g}>
                <div className="wb-group">{g}</div>
                {mine.filter((f) => f.group === g).map(topic)}
              </section>
            ))}
        {asked && !found.faqs.length && (
          <Empty>
            No answer matched “{asked}”. Try one or two words, like “hours” or “password”, or clear the search to see every topic.
            {user.role === 'volunteer' && ' You can also ask your coordinator.'}
          </Empty>
        )}
      </div>
    </Desk>
  )
}

const BLANK = { currentPassword: '', password: '', confirmPassword: '' }

function SignIn() {
  const user = useUser()
  const { setUser } = useSession()
  const [form, setForm] = useState({ fullName: user.fullName, email: user.email, currentPassword: '' })
  const save = useMutation('account.update', { success: 'Account saved.' })
  const check = useLiveCheck(accountSchema, form, save.fieldErrors)
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    save.clearField(k)
  }
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    const u = await save.run(form)
    if (!u) return
    setUser(u)
    check.reset()
    setForm({ fullName: u.fullName, email: u.email, currentPassword: '' })
  }
  return (
    <Section title={user.role === 'admin' ? 'Name and email' : 'Email'}>
      <p className="wb-caption mb-3">The email is what you sign in with.</p>
      <form onSubmit={submit} noValidate className="wb-form">
        {/* A volunteer's name is part of My profile. */}
        {user.role === 'admin' && (
          <FormField label="Full name" error={check.error('fullName')}>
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
        )}
        <FormField label="Email" error={check.error('email')}>
          {(p) => (
            <Input
              {...p}
              className="wb-field"
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={set('email')}
              onBlur={check.touch('email')}
            />
          )}
        </FormField>
        <FormField label="Current password" error={check.error('currentPassword')} hint="To check it’s you.">
          {(p) => (
            <Input
              {...p}
              className="wb-field"
              type="password"
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={set('currentPassword')}
            />
          )}
        </FormField>
        <Button type="submit" className="wb-btn wb-primary w-fit" pending={save.pending}>Save changes</Button>
      </form>
    </Section>
  )
}

function Password() {
  const [form, setForm] = useState(BLANK)
  const save = useMutation('account.password', { success: 'Password changed.' })
  const check = useLiveCheck(changePasswordSchema, form, save.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const field = (k: keyof typeof form, label: string, autoComplete: string, hint?: string) => (
    <FormField label={label} error={check.error(k)} hint={hint}>
      {(p) => (
        <Input
          {...p}
          className="wb-field"
          type="password"
          autoComplete={autoComplete}
          value={form[k]}
          onBlur={check.touch(k)}
          onChange={(e) => {
            setForm({ ...form, [k]: e.target.value })
            save.clearField(k)
          }}
        />
      )}
    </FormField>
  )
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    if ((await save.run(form)) === undefined) return
    check.reset()
    setForm(BLANK)
  }
  return (
    <Section title="Password">
      <p className="wb-caption mb-3">If you forget it, a coordinator can set a new one.</p>
      <form onSubmit={submit} noValidate className="wb-form">
        {field('currentPassword', 'Current password', 'current-password')}
        {field('password', 'New password', 'new-password', 'At least 8 characters, with a letter and a number.')}
        {field('confirmPassword', 'Type it again', 'new-password')}
        <Button type="submit" className="wb-btn wb-primary w-fit" pending={save.pending}>Change password</Button>
      </form>
    </Section>
  )
}

export function Account() {
  return (
    <Desk title="My account" sub="How you sign in to Turnout">
      <div className="wb-scroll px-[var(--wb-pad)]">
        <div className="grid max-w-[1000px] grid-cols-1 items-start gap-x-12 gap-y-9 min-[1000px]:grid-cols-2">
          <SignIn />
          <Password />
        </div>
      </div>
    </Desk>
  )
}

export const pages = {
  '/login': Login,
  '/signup': Signup,
  '/welcome': Welcome,
  '/help': Help,
  '/notifications': Notifications,
  '/account': Account
}
