import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { signupSchema } from '@shared/schemas'
import { FormField } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLiveCheck } from '@/lib/hooks'
import { cn } from '@/lib/utils'

export type Account = { fullName: string; email: string; password: string }

export function AccountForm({
  account,
  setAccount,
  submit,
  actionLabel,
  stamping
}: {
  account: Account
  setAccount: (value: Account) => void
  submit: (value: Pick<Account, 'fullName' | 'email'>) => void
  actionLabel: string
  stamping: boolean
}): React.JSX.Element {
  const [show, setShow] = useState(false)
  const input = { ...account, confirmPassword: account.password }
  const check = useLiveCheck(signupSchema, input, {})
  const rules = [
    { label: '8+ characters', ok: account.password.length >= 8 },
    { label: 'a letter', ok: /[a-z]/i.test(account.password) },
    { label: 'a number', ok: /[0-9]/.test(account.password) }
  ]
  const missing = rules.filter((rule) => !rule.ok)
  const send = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (stamping) return
    const result = signupSchema.safeParse(input)
    if (!result.success) {
      check.touchAll()
      const firstField = event.currentTarget.elements.namedItem(
        String(result.error.issues[0]?.path[0])
      )
      if (firstField instanceof HTMLElement) firstField.focus()
      return
    }
    submit({ fullName: result.data.fullName, email: result.data.email })
  }
  return (
    <form noValidate onSubmit={send} className="mt-4 grid max-w-lg gap-3 lg:mt-6 lg:gap-4">
      {(['fullName', 'email'] as const).map((key) => (
        <FormField
          key={key}
          label={key === 'fullName' ? 'Full name' : 'Email'}
          error={check.error(key)}
        >
          {(props) => (
            <Input
              {...props}
              className="bg-card"
              name={key}
              value={account[key]}
              type={key === 'email' ? 'email' : 'text'}
              autoComplete={key === 'fullName' ? 'name' : 'email'}
              onBlur={check.touch(key)}
              onChange={(event) => setAccount({ ...account, [key]: event.target.value })}
            />
          )}
        </FormField>
      ))}
      <FormField
        label="Password"
        error={check.error('password')}
        hint={
          <span className="flex flex-wrap items-center gap-2 text-xs text-text-2">
            <span aria-hidden className="flex w-16 gap-0.5">
              {rules.map((rule, index) => (
                <span
                  key={rule.label}
                  className={cn(
                    'h-1.5 flex-1 rounded-sm',
                    index < rules.length - missing.length ? 'bg-primary' : 'bg-track'
                  )}
                />
              ))}
            </span>
            {missing.length ? 'Needs ' + missing.map((r) => r.label).join(', ') : 'Strong enough'}
          </span>
        }
      >
        {(props) => (
          <span className="relative block">
            <Input
              {...props}
              name="password"
              className="bg-card pr-10"
              autoComplete="new-password"
              type={show ? 'text' : 'password'}
              onBlur={check.touch('password')}
              value={account.password}
              onChange={(event) => setAccount({ ...account, password: event.target.value })}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-md"
              aria-label={show ? 'Hide password' : 'Show password'}
              aria-pressed={show}
              onClick={() => setShow(!show)}
            >
              {show ? (
                <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
              ) : (
                <Eye className="size-4" strokeWidth={1.75} aria-hidden />
              )}
            </button>
          </span>
        )}
      </FormField>
      <Button data-proto-next type="submit" disabled={stamping} className="h-10 justify-self-start">
        {actionLabel}
      </Button>
    </form>
  )
}
