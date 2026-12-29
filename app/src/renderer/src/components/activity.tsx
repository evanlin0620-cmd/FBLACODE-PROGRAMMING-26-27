/** The two buttons every screen about a shift shares: sign up (which knows about waitlists) and add to calendar. */
import { useRef, useState } from 'react'
import { CalendarPlus, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { usePull, type Pull } from '@/components/pull-tab'
import { ACTION_ERROR, pendingCancels, refreshNavCounts, refreshSignups, useKeepFocus, useMutation } from '@/lib/hooks'
import { closedLabel, fmtDay } from '@/lib/format'
import type { Activity } from '@shared/types'

/** How long a cancel waits for Undo before it's sent. */
const UNDO_MS = 5000

/** Sign up, join the waitlist, or cancel, depending on where the volunteer stands. */
export function SignupButton({
  activity,
  onChange,
  size = 'default',
  pull
}: {
  activity: Activity
  /** Reloads the list. */
  onChange: () => Promise<unknown>
  size?: 'default' | 'sm'
  /** The flyer's tab, when it has one: the button then plays the same pull. */
  pull?: Pull
}): React.JSX.Element {
  const own = usePull(activity, onChange)
  const { join, pending } = pull ?? own
  const cancel = useMutation('signups.cancel')
  // Set only while Undo can still take the cancel back; cleared the moment it's sent.
  const [leaving, setLeaving] = useState<{ undo: () => void } | null>(null)
  const full = activity.confirmed >= activity.capacity
  const box = useRef<HTMLSpanElement>(null)
  useKeepFocus(box, pending || cancel.pending)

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

  const label = activity.mySignup === 'waitlisted' ? 'Leave waitlist' : 'Cancel sign-up'
  return (
    <span ref={box} className="inline-flex">
      {leaving ? (
        <Button variant="outline" size={size} onClick={leaving.undo} aria-label={`Undo: keep ${activity.title}`}>
          <Undo2 aria-hidden /> Undo
        </Button>
      ) : activity.mySignup ? (
        <Button variant="outline" size={size} onClick={leave} pending={cancel.pending} aria-label={`${label} for ${activity.title}`}>
          {label}
        </Button>
      ) : (
        // The visible label starts the accessible name, so voice control still matches "Sign up".
        <Button
          variant={full ? 'outline' : 'default'}
          size={size}
          onClick={() => void join()}
          pending={pending}
          aria-label={`${full ? 'Join waitlist' : 'Sign up'} for ${activity.title}`}
        >
          {full ? 'Join waitlist' : 'Sign up'}
        </Button>
      )}
    </span>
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
