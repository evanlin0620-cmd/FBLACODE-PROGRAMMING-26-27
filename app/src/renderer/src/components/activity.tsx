/** The two buttons every screen about a shift shares: sign up (which knows about waitlists) and add to calendar. */
import { useRef } from 'react'
import { CalendarPlus, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { usePull, type Pull } from '@/components/pull-tab'
import { ACTION_ERROR, LEAVE_TOAST, pendingCancels, refreshNavCounts, refreshSignups, useKeepFocus, useMutation, useSettled } from '@/lib/hooks'
import { api, type ApiError } from '@/lib/api'
import { closedLabel } from '@/lib/format'
import { setLeaving, useLeaving, type Leaving } from '@/lib/leaving'
import type { Activity } from '@shared/types'

/** How long a cancel waits for Undo before it's sent. */
const UNDO_MS = 5000

let leaves = 0

/**
 * Undo instead of "are you sure?": cancelling waits UNDO_MS before it reaches the backend, because once it does,
 * the spot goes to the next person on the waitlist and they're notified, which can't be taken back.
 * Belongs to no page: the message and its Undo stay up while the volunteer looks around.
 */
function leave(activity: Activity): void {
  const waitlisted = activity.mySignup === 'waitlisted'
  let sending: Promise<boolean> | undefined
  let undone = false
  const mark = (stage: Leaving['stage']): void =>
    setLeaving(activity.id, { stage, undo, startAt: activity.startAt, endAt: activity.endAt, send: () => {
      const saved = commit()
      toast.dismiss(id)
      return saved
    } })
  const undo = (): void => {
    if (undone || sending) return
    undone = true
    pendingCancels.delete(commit)
    toast.dismiss(id)
    setLeaving(activity.id, undefined)
    toast.success(waitlisted ? 'You’re still on the waitlist' : 'Your spot is still yours')
  }
  const send = async (quiet: boolean): Promise<boolean> => {
    mark('sending') // past the point of no return: the button shows its spinner
    try {
      await api('signups.cancel', activity.id)
      mark('sent')
      if (!quiet) {
        refreshSignups()
        refreshNavCounts()
      }
      return true
    } catch (e) {
      setLeaving(activity.id, undefined)
      toast.error((e as ApiError).message, { id: ACTION_ERROR })
      return false
    } finally {
      pendingCancels.delete(commit)
    }
  }
  const commit = (quiet = false): Promise<boolean> => (undone ? Promise.resolve(true) : (sending ??= send(quiet)))
  const id = toast(waitlisted ? `Left the waitlist for ${activity.title}` : `Cancelled ${activity.title}`, {
    id: `${LEAVE_TOAST}${++leaves}`, // numbered, since the same shift can be left twice
    description: waitlisted
      ? 'Your place in line goes when this closes.'
      : 'Your spot goes when this closes.',
    duration: UNDO_MS,
    action: { label: 'Undo', onClick: undo },
    // Closing it early sends the cancel straight away.
    onAutoClose: () => void commit(),
    onDismiss: () => void commit()
  })
  pendingCancels.add(commit)
  mark('waiting')
}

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
  const entry = useLeaving().get(activity.id)
  const leaving = entry?.stage === 'sent' ? undefined : entry
  const mine = activity.mySignup === 'confirmed' || activity.mySignup === 'waitlisted'
  const full = activity.confirmed >= activity.capacity
  const box = useRef<HTMLSpanElement>(null)
  useKeepFocus(box, pending || leaving?.stage === 'sending')
  const settled = useSettled(leaving ? 'undo' : mine ? 'leave' : 'join')

  const closed = closedLabel(activity)
  if (closed && !leaving) return <span className="text-sm text-muted-foreground">{closed}</span>

  const label = activity.mySignup === 'waitlisted' ? 'Leave waitlist' : 'Cancel sign-up'
  return (
    <span ref={box} className="inline-flex" {...settled}>
      {leaving ? (
        <Button variant="outline" size={size} onClick={leaving.undo} pending={leaving.stage === 'sending'} aria-label={`Undo: keep ${activity.title}`}>
          <Undo2 aria-hidden /> Undo
        </Button>
      ) : mine ? (
        <Button
          variant="outline"
          size={size}
          onClick={() => {
            // The page can stay open past the start: say no now, not after five seconds of "Cancelled".
            if (closedLabel(activity)) {
              toast.error('This shift has already started, so it can’t be cancelled here.', { id: ACTION_ERROR })
              void onChange()
            } else leave(activity)
          }}
          aria-label={`${label} for ${activity.title}`}
        >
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
