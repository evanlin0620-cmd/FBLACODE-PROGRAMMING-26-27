/** Asks before a form with unsaved changes is thrown away by a link, a shortcut, Back or logging out. */
import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { LEAVE, unsaved } from '@/lib/unsaved'

/** Put one in a form; `when` is whether it holds changes. */
export function UnsavedChanges({ when }: { when: boolean }): React.JSX.Element {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when &&
      currentLocation.pathname !== nextLocation.pathname &&
      !(nextLocation.state as Partial<typeof LEAVE> | null)?.leave
  )
  const [asked, setAsked] = useState<{ answer: (leave: boolean) => void } | null>(null)
  useEffect(() => {
    if (!when) return
    unsaved.ask = () => new Promise((answer) => setAsked({ answer }))
    return () => {
      unsaved.ask = null
    }
  }, [when])

  const decide = (leave: boolean): void => {
    asked?.answer(leave)
    setAsked(null)
    if (blocker.state !== 'blocked') return
    if (leave) blocker.proceed()
    else blocker.reset()
  }

  return (
    <AlertDialog
      open={asked !== null || blocker.state === 'blocked'}
      onOpenChange={(open) => !open && decide(false)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>What you changed on this page will be lost.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault() // closing would also answer "keep editing"
              decide(true)
            }}
          >
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
