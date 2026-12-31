/** "Restore a backup", for Settings and first-run setup: pick a file, see what is in it, then say yes. */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { ApiMap } from '@shared/api'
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
import { Button } from '@/components/ui/button'
import { fmtCount, fmtWhen } from '@/lib/format'
import { useMutation } from '@/lib/hooks'
import { useSession } from '@/lib/session'

export function RestoreBackup({ size }: { size?: 'sm' }): React.JSX.Element {
  const { org, setUser, refreshSetup } = useSession()
  const navigate = useNavigate()
  const pick = useMutation('backup.pick')
  const restore = useMutation('backup.restore')
  const [found, setFound] = useState<ApiMap['backup.pick']['out']>(null)
  const [open, setOpen] = useState(false) // apart from `found`, so the words stay while the dialog fades out

  const choose = async (): Promise<void> => {
    const file = await pick.run(undefined)
    if (!file) return
    setFound(file)
    setOpen(true)
  }
  const confirm = async (): Promise<void> => {
    const done = await restore.run(undefined)
    setOpen(false)
    if (!done) return
    await refreshSetup()
    setUser(null)
    navigate('/login')
    toast.success(`${done.orgName} is restored`, { description: 'Sign in with an email and password from the backup.' })
  }

  return (
    <>
      <Button type="button" variant="outline" size={size} className="w-fit" pending={pick.pending} onClick={() => void choose()}>
        Restore a backup
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !restore.pending && setOpen(next)}>
        {found && (
          <AlertDialogContent aria-busy={restore.pending}>
            <AlertDialogHeader>
              <AlertDialogTitle>Restore this backup?</AlertDialogTitle>
              <AlertDialogDescription>
                {found.copiesDir
                  ? `It replaces everything in ${org} on this computer and logs everyone out. After that, only sign-ins from the backup work.`
                  : 'It brings back everything in the file. Then sign in with an email and password from it.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-y-1.5 text-sm [overflow-wrap:anywhere]">
              <dt className="text-text-2">Organization</dt>
              <dd className="font-semibold">{found.orgName}</dd>
              <dt className="text-text-2">Sign in as</dt>
              <dd>{found.coordinators.join(', ')}</dd>
              <dt className="text-text-2">Volunteers</dt>
              <dd className="tabular-nums">{fmtCount(found.volunteers)}</dd>
              <dt className="text-text-2">Shifts</dt>
              <dd className="tabular-nums">{fmtCount(found.shifts)}</dd>
              <dt className="text-text-2">Saved</dt>
              <dd>{fmtWhen(found.savedAt)}</dd>
            </dl>
            <p className="text-sm font-semibold">Check that you know the password for {found.coordinators.length === 1 ? 'that account' : 'one of those accounts'}.</p>
            {found.copiesDir && (
              <p className="text-sm text-text-2 [overflow-wrap:anywhere]">
                First, Turnout keeps a copy of what’s here now in <span className="text-foreground">{found.copiesDir}</span>
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={restore.pending}>Don’t restore</AlertDialogCancel>
              <AlertDialogAction
                variant={found.copiesDir ? 'destructive' : 'default'}
                pending={restore.pending}
                onClick={(e) => {
                  e.preventDefault() // stay open with the spinner until it is done
                  void confirm()
                }}
              >
                {found.copiesDir ? 'Replace everything' : 'Restore'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  )
}
