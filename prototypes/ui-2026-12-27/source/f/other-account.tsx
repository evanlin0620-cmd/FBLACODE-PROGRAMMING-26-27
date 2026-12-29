/**
 * PROTOTYPE variant F, my account, for both roles: two sheets side by side, the email someone signs in with and
 * their password. Forms, checks and messages are the current page's.
 */
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { useLiveCheck, useMutation } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { accountSchema, changePasswordSchema } from '@shared/schemas'
import { Masthead, Page, Section, Sheet } from './kit'

function SignInDetails(): React.JSX.Element {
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
    <Section title={user.role === 'admin' ? 'Name and email' : 'Email'} className="mt-0">
      <Sheet className="p-5">
        <p className="text-sm text-text-2">The email is what you sign in with.</p>
        <form onSubmit={submit} noValidate className="mt-5">
          <FieldGroup className="gap-4">
            {/* A volunteer's name is part of My profile. */}
            {user.role === 'admin' && (
              <FormField label="Full name" error={check.error('fullName')}>
                {(p) => (
                  <Input
                    {...p}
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
                  type="password"
                  autoComplete="current-password"
                  value={form.currentPassword}
                  onChange={set('currentPassword')}
                />
              )}
            </FormField>
            <Button type="submit" className="w-fit" pending={save.pending}>
              Save changes
            </Button>
          </FieldGroup>
        </form>
      </Sheet>
    </Section>
  )
}

const BLANK = { currentPassword: '', password: '', confirmPassword: '' }

function Password(): React.JSX.Element {
  const [form, setForm] = useState(BLANK)
  const save = useMutation('account.password', { success: 'Password changed.' })
  const check = useLiveCheck(changePasswordSchema, form, save.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const field = (k: keyof typeof form, label: string, autoComplete: string, hint?: string): React.JSX.Element => (
    <FormField label={label} error={check.error(k)} hint={hint}>
      {(p) => (
        <Input
          {...p}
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
    <Section title="Password" className="mt-0">
      <Sheet className="p-5">
        <p className="text-sm text-text-2">If you forget it, a coordinator can set a new one.</p>
        <form onSubmit={submit} noValidate className="mt-5">
          <FieldGroup className="gap-4">
            {field('currentPassword', 'Current password', 'current-password')}
            {field('password', 'New password', 'new-password', 'At least 8 characters, with a letter and a number.')}
            {field('confirmPassword', 'Type it again', 'new-password')}
            {/* The one ink button is the details' save; this one is outlined so the page keeps a single primary action. */}
            <Button type="submit" variant="outline" className="w-fit" pending={save.pending}>
              Change password
            </Button>
          </FieldGroup>
        </form>
      </Sheet>
    </Section>
  )
}

export function AccountPage(): React.JSX.Element {
  return (
    <Page>
      <Masthead title="My account" sub="How you sign in to Turnout." />
      <div className="grid grid-cols-1 items-start gap-5 min-[1100px]:grid-cols-2">
        <SignInDetails />
        <Password />
      </div>
    </Page>
  )
}
