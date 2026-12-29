// PROTOTYPE variant D: /login, /welcome, /help, /notifications, /account. Logic and messages follow pages/*.tsx.
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { FormField } from '@/components/form'
import { Loader, ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { fmtWhen } from '@/lib/format'
import { useLiveCheck, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import { accountSchema, changePasswordSchema } from '@shared/schemas'
import { FAQS, search, type Faq, type HelpResult } from '@shared/help'
import type { ProtoVariant } from '../types'
import { Page, Quiet } from './shared'
import { LoginPage, WelcomePage } from './other-auth'

const SHORTCUTS = [
  ['Jump to search', '/'],
  ['Open help', '?'],
  ['Move to the next item', 'Tab'],
  ['Close a dialog or menu', 'Esc']
]

const TRY = {
  admin: ['find a Spanish translator', 'why can’t I delete an activity', 'export a report'],
  volunteer: ['cancel a shift', 'how does the waitlist work', 'get a certificate']
}

function Help(): React.JSX.Element {
  const user = useUser()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  // A topic picked from a list opens as itself; only typed questions are searched.
  const [picked, setPicked] = useState<Faq | null>(null)
  const found = useMemo<HelpResult>(() => (asked ? search(asked, user.role) : { faqs: [], sure: false }), [asked, user.role])
  const mine = FAQS.filter((f) => f.roles.includes(user.role))
  const groups = [...new Set(mine.map((f) => f.group))]
  const best = picked ?? found.faqs[0]
  const related = picked ? [] : found.faqs.slice(1)

  // The topic list is below the answer, so bring a newly opened answer back into view.
  const answerBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (picked) answerBox.current?.scrollIntoView({ block: 'nearest' })
  }, [picked])

  const ask = (e?: FormEvent, q = text): void => {
    e?.preventDefault()
    setText(q)
    setAsked(q.trim())
    setPicked(null)
  }
  const open = (f: Faq): void => {
    setText(f.question)
    setAsked('')
    setPicked({ ...f }) // a copy, so choosing the same topic again scrolls back to it
  }

  return (
    <Page title="Help & questions" lead="Ask in your own words. Answers come from the built-in guide and work offline.">
      <form onSubmit={ask} role="search" className="flex max-w-3xl items-center gap-3">
        <Input
          data-page-search
          autoFocus
          aria-label="Ask a question"
          placeholder={user.role === 'admin' ? 'e.g. how do I approve hours?' : 'e.g. how do I log my hours?'}
          className="h-14 text-lg md:text-lg"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" size="lg" className="h-14 px-7 text-base">
          Ask
        </Button>
      </form>

      <div ref={answerBox} aria-live="polite" className="mt-12 max-w-3xl scroll-my-6 space-y-10">
        {asked && !best && (
          <div>
            <p className="text-2xl font-medium">No answer matched “{asked}”.</p>
            <p className="d-lead mt-2">
              Try one or two words, like “hours” or “password”, or choose a topic from the list below.
              {user.role === 'volunteer' && ' You can also ask your coordinator.'}
            </p>
          </div>
        )}
        {best && (
          <article>
            {!picked && !found.sure && <p className="d-lead mb-2">Did you mean this one?</p>}
            <h2 className="text-2xl font-medium">{best.question}</h2>
            <p className="mt-3 max-w-[65ch] text-lg leading-relaxed">{best.answer}</p>
            {best.link && (
              <Quiet asChild className="mt-5">
                <Link to={best.link}>Take me there</Link>
              </Quiet>
            )}
          </article>
        )}
        {related.length > 0 && (
          <section aria-labelledby="related">
            <h2 id="related" className="text-2xl font-medium">
              Related questions
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map((f) => (
                <Quiet key={f.id} type="button" onClick={() => open(f)}>
                  {f.question}
                </Quiet>
              ))}
            </div>
          </section>
        )}
        {!asked && !picked && (
          <p className="text-lg text-text-2">
            Try:{' '}
            {TRY[user.role].map((s, i) => (
              <span key={s}>
                {i > 0 && ', '}
                <button
                  type="button"
                  className="text-primary underline underline-offset-4 transition-opacity duration-feedback hover:decoration-2 not-focus-visible:active:opacity-70"
                  onClick={() => ask(undefined, s)}
                >
                  {s}
                </button>
              </span>
            ))}
          </p>
        )}
      </div>

      <section aria-labelledby="topics" className="mt-16">
        <h2 id="topics" className="text-2xl font-medium">
          All topics
        </h2>
        <div className="mt-5 gap-x-12 md:columns-2">
          {groups.map((g) => (
            <section key={g} aria-label={g} className="break-inside-avoid pb-8">
              <h3 className="text-lg font-medium">{g}</h3>
              <ul className="mt-2 divide-y border-y">
                {mine
                  .filter((f) => f.group === g)
                  .map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        aria-current={best?.id === f.id ? 'true' : undefined}
                        onClick={() => open(f)}
                        className="group flex w-full items-center py-3 text-left text-base text-text-2 hover:text-foreground aria-current:font-medium aria-current:text-foreground"
                      >
                        <span className="group-hover:underline">{f.question}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section aria-labelledby="keys" className="mt-12 max-w-xl">
        <h2 id="keys" className="text-2xl font-medium">
          Keyboard shortcuts
        </h2>
        <dl className="mt-4 divide-y border-y">
          {SHORTCUTS.map(([label, key]) => (
            <div key={key} className="flex items-center justify-between gap-5 py-3">
              <dt className="text-base text-text-2">{label}</dt>
              <dd>
                <kbd className="rounded border bg-muted px-2 py-1 font-mono text-sm">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  )
}

function Notifications(): React.JSX.Element {
  const q = useQuery('notifications.mine')
  const markAll = useMutation('notifications.markRead')
  // Rows whose mark-read is still being sent. Each row sends its own, so opening a second one fast is never dropped.
  const [marking, setMarking] = useState<ReadonlySet<number>>(new Set())
  const [open, setOpen] = useState<number | null>(null)
  const unread = q.data?.filter((n) => !n.readAt).length ?? 0
  const page = useShowMore(q.data)

  const openOne = async (id: number, read: boolean): Promise<void> => {
    setOpen(open === id ? null : id)
    if (read || marking.has(id) || markAll.pending) return
    setMarking((s) => new Set(s).add(id))
    try {
      await api('notifications.markRead', [id])
      await q.reload()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setMarking((s) => {
        const next = new Set(s)
        next.delete(id)
        return next
      })
    }
  }

  return (
    <Page
      title="Notifications"
      lead="Every email Turnout would send you. It all stays on this computer."
      action={
        unread > 0 && (
          <Button
            size="lg"
            variant="outline"
            pending={markAll.pending}
            disabled={marking.size > 0}
            onClick={async () => {
              await markAll.run([])
              q.reload()
            }}
          >
            Mark all read
          </Button>
        )
      }
    >
      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <div className="py-10">
              <p className="text-2xl font-medium">No notifications yet.</p>
              <p className="d-lead mt-2">Sign up for a shift and your confirmation will show up here.</p>
            </div>
          ) : (
            <>
              <ul className="divide-y border-y">
                {page.shown.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      aria-expanded={open === n.id}
                      aria-busy={marking.has(n.id) || undefined}
                      onClick={() => openOne(n.id, !!n.readAt)}
                      className="group flex w-full items-start gap-5 py-4 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-3">
                          <span className={cn('text-lg group-hover:underline', !n.readAt && 'font-medium')}>{n.subject}</span>
                          {!n.readAt && <span className="text-sm font-medium text-primary">New</span>}
                        </span>
                        {open === n.id ? (
                          <span className="mt-2 block text-base whitespace-pre-line text-text-2">{n.body}</span>
                        ) : (
                          <span className="mt-1 block truncate text-base text-text-2">{preview(n.body)}</span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-2 pt-1 text-base text-text-2">
                        {marking.has(n.id) && <Loader2 className="size-4 animate-spin" aria-hidden />}
                        {fmtWhen(n.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {page.shown.length < page.total && (
                <ShowMore page={page} noun="notifications" className="justify-start text-base" />
              )}
            </>
          )
        }
      </Loader>
    </Page>
  )
}

/** The one-line preview skips the greeting every email opens with, so the news shows. */
function preview(body: string): string {
  const text = body.replace(/^Hi [^\n]*,\n+/, '').replace(/\n+/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function Field({
  form,
  set,
  check,
  name,
  label,
  auto,
  hint,
  type = 'password'
}: {
  form: Record<string, string>
  set: (k: string) => (e: ChangeEvent<HTMLInputElement>) => void
  check: { error: (k: string) => string | undefined; touch: (k: string) => () => void }
  name: string
  label: string
  auto: string
  hint?: string
  type?: string
}): React.JSX.Element {
  return (
    <FormField label={label} error={check.error(name)} hint={hint}>
      {(p) => (
        <Input
          {...p}
          type={type}
          autoComplete={auto}
          className="h-12 text-base md:text-base"
          value={form[name]}
          onBlur={check.touch(name)}
          onChange={set(name)}
        />
      )}
    </FormField>
  )
}

function SignInDetails(): React.JSX.Element {
  const user = useUser()
  const { setUser } = useSession()
  const [form, setForm] = useState({ fullName: user.fullName, email: user.email, currentPassword: '' })
  const save = useMutation('account.update', { success: 'Account saved.' })
  const check = useLiveCheck(accountSchema, form, save.fieldErrors)
  const set = (k: string) => (e: ChangeEvent<HTMLInputElement>) => {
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
  const admin = user.role === 'admin'
  return (
    <section aria-labelledby="who" className="max-w-md">
      <h2 id="who" className="text-2xl font-medium">
        {admin ? 'Name and email' : 'Email'}
      </h2>
      <p className="mt-2 text-base text-text-2">The email is what you sign in with.</p>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-5">
        {/* A volunteer's name is part of My profile. */}
        {admin && <Field form={form} set={set} check={check} name="fullName" label="Full name" auto="name" type="text" />}
        <Field form={form} set={set} check={check} name="email" label="Email" auto="username" type="email" />
        <Field form={form} set={set} check={check} name="currentPassword" label="Current password" auto="current-password" hint="To check it’s you." />
        <Button type="submit" pending={save.pending} className="h-12 w-fit justify-self-start px-7 text-base">
          Save changes
        </Button>
      </form>
    </section>
  )
}

const BLANK = { currentPassword: '', password: '', confirmPassword: '' }

function Password(): React.JSX.Element {
  const [form, setForm] = useState(BLANK)
  const save = useMutation('account.password', { success: 'Password changed.' })
  const check = useLiveCheck(changePasswordSchema, form, save.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const set = (k: string) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    save.clearField(k)
  }
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    check.touchAll()
    if ((await save.run(form)) === undefined) return
    check.reset()
    setForm(BLANK)
  }
  return (
    <section aria-labelledby="pw" className="max-w-md">
      <h2 id="pw" className="text-2xl font-medium">
        Password
      </h2>
      <p className="mt-2 text-base text-text-2">If you forget it, a coordinator can set a new one.</p>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-5">
        <Field form={form} set={set} check={check} name="currentPassword" label="Current password" auto="current-password" />
        <Field form={form} set={set} check={check} name="password" label="New password" auto="new-password" hint="At least 8 characters, with a letter and a number." />
        <Field form={form} set={set} check={check} name="confirmPassword" label="Type it again" auto="new-password" />
        <Button type="submit" pending={save.pending} className="h-12 w-fit justify-self-start px-7 text-base">
          Change password
        </Button>
      </form>
    </section>
  )
}

function Account(): React.JSX.Element {
  return (
    <Page title="My account" lead="How you sign in to Turnout.">
      <div className="grid max-w-3xl gap-x-16 gap-y-14 lg:grid-cols-2">
        <SignInDetails />
        <Password />
      </div>
    </Page>
  )
}

export const pages: ProtoVariant['pages'] = {
  '/login': LoginPage,
  '/welcome': WelcomePage,
  '/help': Help,
  '/notifications': Notifications,
  '/account': Account
}
