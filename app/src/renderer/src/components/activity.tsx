/**
 * Activity pieces shared by the volunteer screens: the catalog card, the
 * sign-up button (which knows about waitlists), and small detail rows.
 */
import { useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, CalendarPlus, Clock, MapPin, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { CapacityBar, Pill, SignupPill } from '@/components/status'
import { ACTION_ERROR, pendingCancels, refreshNavCounts, refreshSignups, useMutation } from '@/lib/hooks'
import { closedLabel, fmtDay, fmtRange } from '@/lib/format'
import { cn, withViewTransition } from '@/lib/utils'
import type { Activity, ActivityType } from '@shared/types'
import { TYPE_STYLE, typeGradient } from '@/lib/activity-style'

/** How long a cancel waits for Undo before it's sent. */
const UNDO_MS = 5000

/** Names a band for the card-to-page flight; the `shared` class times it in main.css. */
const sharedBand = (id: number): React.CSSProperties =>
  ({ viewTransitionName: `band-${id}`, viewTransitionClass: 'shared' }) as React.CSSProperties

/** The tinted art band at the top of a shift card, with an optional badge (a match score) in the corner. */
export function TypeBand({
  type,
  badge,
  className,
  shared,
  children
}: {
  type: ActivityType
  badge?: React.ReactNode
  className?: string
  /** Text set on the band (the activity page's when), white over the type's colour. */
  children?: React.ReactNode
  /** The activity's id when this band should fly between a card and its page (shared element transition). */
  shared?: number
}): React.JSX.Element {
  const { Icon } = TYPE_STYLE[type]
  return (
    <div
      className={cn('relative h-20 shrink-0 overflow-hidden', className)}
      style={{
        background: typeGradient(type),
        ...(shared !== undefined && sharedBand(shared))
      }}
    >
      <Icon
        className="absolute -right-3 -bottom-4 size-24 text-white opacity-20"
        strokeWidth={1}
        aria-hidden
      />
      {badge && (
        <span className="absolute top-3 right-3 rounded-full bg-[#fffdf9] px-2 py-0.5 text-xs font-medium text-[#1e1b16] tabular-nums">
          {badge}
        </span>
      )}
      {children}
    </div>
  )
}

export function WhenWhere({
  activity,
  withDate = false,
  wrap = false
}: {
  activity: Activity
  withDate?: boolean
  /** Show the whole location over several lines (the activity page); cards keep it to one. */
  wrap?: boolean
}): React.JSX.Element {
  return (
    <ul className="space-y-1 text-sm text-muted-foreground">
      {withDate && (
        <li className="flex items-center gap-2">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {fmtDay(activity.startAt)}
        </li>
      )}
      <li className="flex items-center gap-2">
        <Clock className="size-4 shrink-0" aria-hidden />
        <span className="tabular">{fmtRange(activity.startAt, activity.endAt)}</span>
      </li>
      {wrap ? (
        <li className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span className="min-w-0 [overflow-wrap:anywhere]">{activity.location}</span>
        </li>
      ) : (
        <li className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0" aria-hidden />
          <span className="truncate" title={activity.location}>{activity.location}</span>
        </li>
      )}
    </ul>
  )
}

/** Sign up, join the waitlist, or cancel, depending on where the volunteer stands. */
export function SignupButton({
  activity,
  onChange,
  size = 'default',
  variant
}: {
  activity: Activity
  /** Reloads the list; passed to withViewTransition so the button-to-pill swap and moved rows animate. */
  onChange: () => Promise<unknown>
  size?: 'default' | 'sm'
  /** Overrides Sign up's filled look, e.g. outline when something louder (hours to log) shares the page. */
  variant?: 'default' | 'outline'
}): React.JSX.Element {
  const join = useMutation('signups.join')
  const cancel = useMutation('signups.cancel')
  // Set only while Undo can still take the cancel back; cleared the moment it's sent.
  const [leaving, setLeaving] = useState<{ undo: () => void } | null>(null)
  const full = activity.confirmed >= activity.capacity

  const doJoin = async (): Promise<void> => {
    const r = await join.run({ activityId: activity.id })
    if (!r) return
    if (r.status === 'confirmed')
      toast.success(`You’re signed up for ${activity.title}.`, {
        description: 'A confirmation is in your notifications.'
      })
    else
      toast.success(`You’re #${r.position} on the waitlist.`, {
        description: 'We’ll notify you if a spot opens.'
      })
    withViewTransition(onChange)
    refreshNavCounts()
  }

  // Undo instead of "are you sure?": cancelling waits UNDO_MS before it reaches the backend, because once it does,
  // the spot goes to the next person on the waitlist and they're notified, which can't be taken back.
  const leave = (): void => {
    // The page can stay open past the start: say no now, not after five seconds of "Cancelled".
    if (closedLabel(activity)) {
      toast.error('This shift has already started, so it can’t be cancelled here.', { id: ACTION_ERROR })
      void onChange()
      return
    }
    const waitlisted = activity.mySignup === 'waitlisted'
    let state: 'waiting' | 'undone' | 'sent' = 'waiting'
    const undo = (): void => {
      if (state !== 'waiting') return
      state = 'undone'
      pendingCancels.delete(commit)
      toast.dismiss(id)
      setLeaving(null)
      toast.success(waitlisted ? 'You’re still on the waitlist' : 'Your spot is still yours')
    }
    let sending: Promise<boolean> | undefined
    const commit = (quiet = false): Promise<boolean> => {
      if (state !== 'waiting') return sending ?? Promise.resolve(true)
      state = 'sent'
      // Past the point of no return: Undo goes now, and the button shows its spinner while the cancel is sent.
      setLeaving(null)
      sending = cancel
        .run(activity.id)
        .then((result) => {
          if (result === undefined) return false
          if (!quiet) {
            refreshSignups()
            refreshNavCounts()
          }
          return true
        })
        .finally(() => pendingCancels.delete(commit))
      return sending
    }
    const id = toast(
      waitlisted ? `Left the waitlist for ${activity.title}` : `Cancelled ${activity.title}`,
      {
        description: waitlisted
          ? 'Your place in line goes when this closes.'
          : `Your spot on ${fmtDay(activity.startAt)} goes to the next person when this closes.`,
        duration: UNDO_MS,
        action: { label: 'Undo', onClick: undo },
        // Closing it early, or leaving the page (which clears messages), sends the cancel straight away.
        onAutoClose: () => void commit(),
        onDismiss: () => void commit()
      }
    )
    pendingCancels.add(commit)
    setLeaving({ undo })
  }

  const closed = closedLabel(activity)
  if (closed && !leaving) return <span className="text-sm text-muted-foreground">{closed}</span>

  if (activity.mySignup) {
    const label = activity.mySignup === 'waitlisted' ? 'Leave waitlist' : 'Cancel sign-up'
    return leaving ? (
      <Button
        variant="outline"
        size={size}
        onClick={leaving.undo}
        aria-label={`Undo: keep ${activity.title}`}
      >
        <Undo2 aria-hidden /> Undo
      </Button>
    ) : (
      <Button
        variant="outline"
        size={size}
        onClick={leave}
        pending={cancel.pending}
        aria-label={`${label} for ${activity.title}`}
      >
        {label}
      </Button>
    )
  }

  return (
    // The visible label starts the accessible name, so voice control still matches "Sign up".
    <Button
      variant={full ? 'outline' : (variant ?? 'default')}
      size={size}
      onClick={doJoin}
      pending={join.pending}
      aria-label={`${full ? 'Join waitlist' : 'Sign up'} for ${activity.title}`}
    >
      {full ? 'Join waitlist' : 'Sign up'}
    </Button>
  )
}

/** The catalog card from the Browse mockup. */
export function ActivityCard({
  activity,
  onChange
}: {
  activity: Activity
  onChange: () => Promise<unknown>
}): React.JSX.Element {
  return (
    // Named so signing up crossfades this card (button to pill, bar growing) in place.
    <article
      className="flex flex-col overflow-hidden rounded-2xl border bg-card duration-feedback hover:border-foreground/15"
      style={{ viewTransitionName: `card-${activity.id}` }}
    >
      <TypeBand type={activity.type} className="h-16" shared={activity.id} />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{activity.type}</span>
          <span className="text-xs text-muted-foreground">{fmtDay(activity.startAt)}</span>
        </div>
        <h2 className="mt-1 font-medium">
          {/* The card becomes the page: its band flies into place, and the page draws at once from this card's data. */}
          <Link
            to={`/activities/${activity.id}`}
            state={{ preview: activity }}
            viewTransition
            className="hover:underline"
          >
            {activity.title}
          </Link>
        </h2>
        <div className="mt-2">
          <WhenWhere activity={activity} />
        </div>
        {activity.skills.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills needed">
            {/* Capped so one skill-heavy card doesn't stretch its whole grid row; the detail page lists them all. */}
            {activity.skills.slice(0, 3).map((s) => (
              <li key={s.id}>
                <Pill>{s.name}</Pill>
              </li>
            ))}
            {activity.skills.length > 3 && (
              <li>
                <Pill tone="outline">
                  +{activity.skills.length - 3}
                  <span className="sr-only">
                    {' '}
                    more skills:{' '}
                    {activity.skills
                      .slice(3)
                      .map((s) => s.name)
                      .join(', ')}
                  </span>
                </Pill>
              </li>
            )}
          </ul>
        )}
        {/* Wraps instead of squeezing: 185px is the 20 slot marks and their gaps, so the label never breaks first. */}
        <div className="mt-auto flex flex-wrap items-end gap-4 pt-4">
          <CapacityBar activity={activity} className="flex-1 basis-[185px]" />
          {/* A pill and a button are the same height here, so neighbouring cards' capacity lines stay level. */}
          <div className="ml-auto flex min-h-9 items-center">
            {activity.mySignup ? (
              <SignupPill status={activity.mySignup} position={activity.myWaitlistPosition} />
            ) : (
              <SignupButton activity={activity} onChange={onChange} />
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

/** Big date tile used in shift lists. */
export function DateTile({ stamp }: { stamp: string }): React.JSX.Element {
  const d = new Date(stamp)
  return (
    <div className="w-10 shrink-0 text-center leading-tight" aria-hidden>
      <span className="block text-xs text-muted-foreground">
        {d.toLocaleDateString('en-US', { month: 'short' })}
      </span>
      <span className="block text-lg font-medium tabular-nums">{d.getDate()}</span>
    </div>
  )
}

/** Saves one of the volunteer's own shifts as an .ics file for Outlook, Google or Apple Calendar. */
export function CalendarButton({
  activityId,
  size = 'sm',
  variant = 'outline',
  className
}: {
  activityId: number
  size?: 'default' | 'sm'
  variant?: 'outline' | 'ghost'
  className?: string
}): React.JSX.Element {
  const cal = useMutation('signups.calendar')
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      pending={cal.pending}
      onClick={async () => {
        const r = await cal.run(activityId)
        if (r?.saved)
          toast.success('Calendar event saved. Open it to add the shift to your calendar.', {
            description: r.path
          })
      }}
    >
      <CalendarPlus aria-hidden /> Add to calendar
    </Button>
  )
}

/** The activity type's mark on its tint at row size: the same signature as the shift-card band. */
export function TypeMark({
  type,
  size = 28
}: {
  type: ActivityType
  size?: number
}): React.JSX.Element {
  const { tint, Icon } = TYPE_STYLE[type]
  return (
    <span
      className="grid shrink-0 place-items-center rounded-lg text-white"
      style={{ background: tint, width: size, height: size }}
      aria-hidden
    >
      <Icon className="size-[55%]" strokeWidth={1.75} />
    </span>
  )
}
