/** How to reach the coordinator, from Settings. */
import { useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'

/** One line for a volunteer who is late or can't come. Shows nothing until a coordinator fills in the contact. */
export function ShiftContact({ className }: { className?: string }): React.JSX.Element | null {
  const { name, phone, email } = useQuery('org.contact').data ?? {}
  if (!phone && !email) return null
  const who = name ? `${name}, ` : ''
  return (
    <p className={cn('text-sm text-text-2 [overflow-wrap:anywhere]', className)}>
      Running late or can’t make it? {phone ? `Call ${who}` : `Email ${who}`}
      <span className="font-semibold whitespace-nowrap text-foreground">{phone}</span>
      {phone && email && ', or email '}
      <span className="font-semibold text-foreground">{email}</span>.
    </p>
  )
}
