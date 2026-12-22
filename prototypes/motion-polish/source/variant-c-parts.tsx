/**
 * PROTOTYPE, throwaway. Variant C ("Quiet") pieces: the shift sheet on the shadcn Dialog primitives (Radix gives the
 * focus trap, Escape and the inert page; no drag), the tally drawn with scale instead of stroke-dashoffset, and the
 * keyframes both use, timed only by existing tokens.
 */
import { Link } from 'react-router'
import { ArrowUpRight, User, X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { Button } from '@/components/ui/button'
import { Dialog, DialogDescription, DialogPortal, DialogTitle } from '@/components/ui/dialog'
import { CalendarButton } from '@/components/activity'
import { SpotsRow } from '@/components/slots'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtDay, fmtHours, fmtRange, tallyUnit } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn, returnFocusOnClose } from '@/lib/utils'
import type { Activity } from '@shared/types'

/**
 * Every keyframe variant C uses. The page fades (no rise) once per login; tally strokes grow from their base;
 * the sheet rises 24px in `change` and leaves 12px in `exit`, so it goes faster than it came.
 */
export const C_MOTION = `
.c-fade{animation:c-fade var(--transition-duration-pop) var(--ease-snappy) backwards}
.c-stroke{transform-box:fill-box;transform-origin:50% 100%;animation:c-stroke var(--transition-duration-change) var(--ease-snappy) backwards}
.c-cross{transform-box:fill-box;transform-origin:0 100%;animation:c-cross var(--transition-duration-change) var(--ease-snappy) backwards}
.c-scrim[data-state=open]{animation:c-fade var(--transition-duration-change) var(--ease-snappy)}
.c-scrim[data-state=closed]{animation:c-fade-out var(--transition-duration-exit) var(--ease-snappy) forwards}
.c-sheet[data-state=open]{animation:c-sheet-in var(--transition-duration-change) var(--ease-snappy)}
.c-sheet[data-state=closed]{animation:c-sheet-out var(--transition-duration-exit) var(--ease-snappy) forwards}
@keyframes c-fade{from{opacity:0}}
@keyframes c-fade-out{to{opacity:0}}
@keyframes c-stroke{from{scale:1 0}}
@keyframes c-cross{from{scale:0;opacity:0}}
@keyframes c-sheet-in{from{opacity:0;translate:0 1.5rem}}
@keyframes c-sheet-out{to{opacity:0;translate:0 .75rem}}
@media (prefers-reduced-motion:reduce){.c-stroke,.c-cross,.c-sheet[data-state=open]{animation-name:c-fade}.c-sheet[data-state=closed]{animation-name:c-fade-out}}
`

// ---------- Tally ----------

type Mark = 'approved' | 'pending' | 'open'

/** Same marks as components/journey.tsx TallyMarks; approved strokes grow from their base once per login. */
export function Tally({
  approved,
  pending,
  goal,
  intro
}: {
  approved: number
  pending: number
  goal: number
  intro: boolean
}): React.JSX.Element {
  const unit = tallyUnit(goal)
  const total = Math.max(5, Math.ceil(goal / unit / 5) * 5)
  const a = Math.floor(approved / unit)
  const p = Math.floor((approved + pending) / unit)
  const marks: Mark[] = Array.from({ length: total }, (_, i) => (i < a ? 'approved' : i < p ? 'pending' : 'open'))
  const groups = Array.from({ length: total / 5 }, (_, g) => marks.slice(g * 5, g * 5 + 5))
  const color = (m: Mark): string =>
    m === 'approved' ? 'var(--primary)' : m === 'pending' ? 'var(--pending-a)' : 'var(--track)'
  const draw = (i: number, m: Mark, cls: string): { className?: string; style?: React.CSSProperties } =>
    intro && m === 'approved' ? { className: cls, style: { animationDelay: `${step('tally', Math.min(i, 24))}ms` } } : {}
  const left = Math.max(0, goal - approved)

  return (
    <div
      className="flex flex-wrap gap-x-3 gap-y-2"
      role="img"
      aria-label={`Tally: ${fmtHours(approved)} hours approved, ${fmtHours(pending)} waiting, ${fmtHours(left)} to go${unit > 1 ? `. Each mark is ${unit} hours` : ''}`}
    >
      {groups.map((g, gi) => (
        <svg key={gi} width="35" height="24" viewBox="0 0 58 40" className="overflow-visible" aria-hidden>
          {g[4] === 'open' && (
            <line x1={2} y1={32} x2={52} y2={8} stroke={color('open')} strokeWidth={5} strokeLinecap="round" />
          )}
          {g.slice(0, 4).map((m, i) => (
            <line
              key={i}
              x1={8 + i * 12}
              x2={8 + i * 12}
              y1={4}
              y2={36}
              stroke={color(m)}
              strokeWidth={6}
              strokeLinecap="round"
              {...draw(gi * 5 + i, m, 'c-stroke')}
            />
          ))}
          {g[4] !== 'open' && (
            <line
              x1={2}
              y1={32}
              x2={52}
              y2={8}
              stroke={color(g[4]!)}
              strokeWidth={5}
              strokeLinecap="round"
              {...draw(gi * 5 + 4, g[4]!, 'c-cross')}
            />
          )}
        </svg>
      ))}
    </div>
  )
}

// ---------- Shift sheet ----------

/**
 * A bottom sheet that is a dialog: Escape, the scrim or Close put it away, Tab stays inside, and focus lands on
 * Add to calendar (the action people open it for) and returns to the row on close.
 */
export function Sheet({
  activity,
  open,
  onOpenChange
}: {
  activity: Activity | null
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {activity && (
        <DialogPortal>
          <DialogPrimitive.Overlay className="c-scrim fixed inset-0 z-50 bg-black/40 dark:bg-black/60" />
          <DialogPrimitive.Content
            className="c-sheet fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88vh] w-full max-w-[560px] overflow-y-auto rounded-t-3xl border border-b-0 bg-card text-foreground shadow-[0_-12px_40px_rgb(0_0_0/0.25)] outline-none"
            onOpenAutoFocus={(e) => {
              const primary = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[data-sheet-primary] button')
              if (primary) {
                e.preventDefault()
                primary.focus()
              }
            }}
            onCloseAutoFocus={returnFocusOnClose()}
          >
            <SheetBody a={activity} onLeave={() => onOpenChange(false)} />
          </DialogPrimitive.Content>
        </DialogPortal>
      )}
    </Dialog>
  )
}

function SheetBody({ a, onLeave }: { a: Activity; onLeave: () => void }): React.JSX.Element {
  return (
    <div className="px-6 pt-5 pb-6">
      <div className="flex items-start gap-3">
        <span className="mt-2 size-2.5 shrink-0 rounded-full" style={{ background: TYPE_STYLE[a.type].tint }} aria-hidden />
        <div className="min-w-0 flex-1">
          <DialogTitle className="text-xl leading-tight font-medium">{a.title}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-text-2">{a.type}</DialogDescription>
        </div>
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="icon-sm" className="-mt-1 -mr-2 rounded-full" aria-label="Close">
            <X />
          </Button>
        </DialogPrimitive.Close>
      </div>

      <dl className="mt-5 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt className="text-text-2">When</dt>
        <dd className="tabular-nums">
          {fmtDay(a.startAt)} · {fmtRange(a.startAt, a.endAt)}
        </dd>
        <dt className="text-text-2">Where</dt>
        <dd className="[overflow-wrap:anywhere]">{a.location}</dd>
      </dl>

      <WhoIsGoing a={a} />

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span data-sheet-primary className="contents">
          <CalendarButton activityId={a.id} size="default" />
        </span>
        <Button variant="ghost" asChild>
          <Link to={`/activities/${a.id}`} onClick={onLeave}>
            Full details <ArrowUpRight aria-hidden />
          </Link>
        </Button>
        <p className="ml-auto text-xs text-text-2">
          <kbd className="rounded border bg-background px-1.5 py-0.5 font-sans text-[11px]">Esc</kbd> to close
        </p>
      </div>
    </div>
  )
}

/** The real sheet's "Who's going", shown at once: in a tool people open often, the tiles never settle in. */
function WhoIsGoing({ a }: { a: Activity }): React.JSX.Element {
  const open = Math.max(0, a.capacity - a.confirmed)
  const mine = a.mySignup === 'confirmed'
  const status = mine
    ? 'Your spot is confirmed.'
    : `You’re #${a.myWaitlistPosition ?? '?'} on the waitlist. You’ll get the first spot that opens.`
  if (a.capacity > 40)
    return (
      <section aria-label="Who's going" className="mt-6 space-y-2">
        <SpotsRow confirmed={a.confirmed} capacity={a.capacity} waitlisted={a.waitlisted} />
        <p className={cn('text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
      </section>
    )
  const tiles: ('you' | 'taken' | 'open')[] = [
    ...(mine ? ['you' as const] : []),
    ...Array.from({ length: a.confirmed - (mine ? 1 : 0) }, () => 'taken' as const),
    ...Array.from({ length: open }, () => 'open' as const)
  ]
  return (
    <section aria-labelledby="c-going" className="mt-6">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 id="c-going" className="text-sm font-medium">
          Who&rsquo;s going
        </h3>
        <p className="text-xs text-text-2 tabular-nums">
          {open ? `${open} of ${a.capacity} spots open` : `Full · ${a.capacity} of ${a.capacity}`}
        </p>
      </div>
      <ul
        className="grid grid-cols-[repeat(10,2.75rem)] gap-1.5"
        aria-label={`${a.confirmed} of ${a.capacity} spots taken${mine ? ', one of them yours' : ''}`}
      >
        {tiles.map((t, i) => (
          <li
            key={i}
            aria-hidden
            className={cn(
              'grid size-11 place-items-center rounded-md text-xs',
              t === 'you' && 'bg-primary font-medium text-primary-foreground',
              t === 'taken' && 'bg-[var(--slot-filled)]/12 text-[var(--slot-filled)]',
              t === 'open' && 'border border-dashed border-input text-muted-foreground'
            )}
          >
            {t === 'you' ? 'You' : t === 'taken' ? <User className="size-[18px]" strokeWidth={1.75} /> : 'Open'}
          </li>
        ))}
      </ul>
      <p className={cn('mt-2 text-xs', mine ? 'text-success-fg' : 'text-warning')}>{status}</p>
    </section>
  )
}
