/** My account, for both roles: the email someone signs in with, and their password. */
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FieldGroup } from '@/components/ui/field'
import { FormField } from '@/components/form'
import { PageBody, PageHeader, Panel } from '@/components/page'
import { useLiveCheck, useMutation } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { accountSchema, changePasswordSchema } from '@shared/schemas'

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
    <Panel
      title={user.role === 'admin' ? 'Name and email' : 'Email'}
      description="The email is what you sign in with."
    >
      <form onSubmit={submit} noValidate>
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
          <FormField
            label="Current password"
            error={check.error('currentPassword')}
            hint="To check it’s you."
          >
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
    </Panel>
  )
}

const BLANK = { currentPassword: '', password: '', confirmPassword: '' }

function Password(): React.JSX.Element {
  const [form, setForm] = useState(BLANK)
  const save = useMutation('account.password', { success: 'Password changed.' })
  const check = useLiveCheck(changePasswordSchema, form, save.fieldErrors, {
    confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined
  })
  const field = (
    k: keyof typeof form,
    label: string,
    autoComplete: string,
    hint?: string
  ): React.JSX.Element => (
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
    <Panel title="Password" description="If you forget it, a coordinator can set a new one.">
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-4">
          {field('currentPassword', 'Current password', 'current-password')}
          {field(
            'password',
            'New password',
            'new-password',
            'At least 8 characters, with a letter and a number.'
          )}
          {field('confirmPassword', 'Type it again', 'new-password')}
          <Button type="submit" className="w-fit" pending={save.pending}>
            Change password
          </Button>
        </FieldGroup>
      </form>
    </Panel>
  )
}

export function AccountPage(): React.JSX.Element {
  return (
    <>
      <PageHeader title="My account" subtitle="How you sign in to Turnout." />
      <PageBody className="mx-0 grid max-w-[1000px] items-start gap-5 lg:grid-cols-2">
        <SignInDetails />
        <Password />
      </PageBody>
    </>
  )
}
