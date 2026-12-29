import { useEffect, useState } from 'react'
import { User } from 'lucide-react'
import type { Activity } from '@shared/types'
import { closedLabel } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn } from '@/lib/utils'

let swept = false

/** Only aggregate counts and the current volunteer's own place are public. */
export function WhoIsGoing({ a, sheet = false }: { a: Activity; sheet?: boolean }): React.JSX.Element | null {
  const show = !closedLabel(a)
  const grid = show && a.capacity <= 15 // past three rows the words say it better
  const [play] = useState(() => grid && !swept && !document.activeElement?.matches(':focus-visible'))
  useEffect(() => {
    if (play) swept = true
  }, [play])
  if (!show) return null

  const mine = a.mySignup === 'confirmed'
  const others = a.confirmed - Number(mine)
  const limit = sheet ? 10 : 5
  // Balance the rows so six people sit three across instead of leaving one on their own.
  const columns = Math.ceil(a.capacity / Math.ceil(a.capacity / limit))
  return (
    <div className={sheet ? 'mt-5' : 'mt-7 border-t pt-5'}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-semibold">Who’s going</h3>
        <p className="text-sm text-text-2 tabular-nums">
          {mine
            ? others ? `You and ${others} ${others === 1 ? 'other' : 'others'}` : 'Just you'
            : others ? `${others} ${others === 1 ? 'volunteer' : 'volunteers'}` : 'No one yet'}
        </p>
      </div>
      {grid && (
        <div
          aria-hidden
          className="mt-3 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 3.25rem))` }}
        >
          {Array.from({ length: a.capacity }, (_, i) => {
            const yours = mine && i === a.confirmed - 1
            const open = i >= a.confirmed
            const beat = Math.min(i % columns + Math.floor(i / columns), 12)
            return (
              <span
                key={i}
                className={cn(
                  'grid h-9 place-items-center rounded-md text-2xs',
                  play && 'animate-tile',
                  yours ? 'bg-primary font-bold text-primary-foreground'
                    : open ? 'border border-dashed border-input text-muted-foreground' : 'bg-foreground/10'
                )}
                style={play ? { animationDelay: `${step('tile', beat)}ms` } : undefined}
              >
                {yours ? 'You' : open ? 'Open' : <User className="size-4" />}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
