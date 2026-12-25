/** The volunteer's inbox of simulated emails: confirmations, waitlist moves, approvals. */
import { useState } from 'react'
import { BellOff, CheckCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState, Loader, PageBody, PageHeader, ShowMore } from '@/components/page'
import { api } from '@/lib/api'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtWhen } from '@/lib/format'
import { cn } from '@/lib/utils'

/** The one-line preview skips the greeting every email opens with, so the news shows. */
function preview(body: string): string {
  const text = body.replace(/^Hi [^\n]*,\n+/, '').replace(/\n+/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function NotificationsPage(): React.JSX.Element {
  const q = useQuery('notifications.mine')
  const markAll = useMutation('notifications.markRead')
  // Rows whose mark-read is still being sent. Each row sends its own, so opening a second one fast is never dropped.
  const [marking, setMarking] = useState<ReadonlySet<number>>(new Set())
  const [open, setOpen] = useState<number | null>(null)
  const unread = q.data?.filter((n) => !n.readAt).length ?? 0
  const page = useShowMore(q.data)

  const openOne = async (id: number, read: boolean): Promise<void> => {
    setOpen(open === id ? null : id)
    if (read || marking.has(id) || markAll.pending) return
    setMarking((s) => new Set(s).add(id))
    try {
      await api('notifications.markRead', [id])
      await q.reload()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setMarking((s) => {
        const next = new Set(s)
        next.delete(id)
        return next
      })
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Every email Turnout would send you. It all stays on this computer."
        actions={
          unread > 0 && (
            <Button
              variant="outline"
              pending={markAll.pending}
              disabled={marking.size > 0}
              onClick={async () => {
                await markAll.run([])
                q.reload()
              }}
            >
              <CheckCheck aria-hidden /> Mark all read
            </Button>
          )
        }
      />
      <PageBody className="mx-0 max-w-[900px]">
        <Loader query={q} skeleton="table">
          {(list) =>
            list.length === 0 ? (
              <EmptyState
                icon={<BellOff />}
                title="No notifications"
                description="Sign up for a shift and your confirmation will show up here."
              />
            ) : (
              <ul className="divide-y rounded-2xl border bg-card">
                {page.shown.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      aria-expanded={open === n.id}
                      aria-busy={marking.has(n.id) || undefined}
                      onClick={() => openOne(n.id, !!n.readAt)}
                      className="flex w-full items-start gap-3 p-4 text-left transition-colors duration-feedback hover:bg-muted/50 not-focus-visible:active:bg-foreground/10"
                    >
                      {/* The unread dot stays mounted and fades once the read is saved; a spinner holds its place meanwhile. */}
                      <span className="mt-1 grid size-3.5 shrink-0 place-items-center">
                        {marking.has(n.id) ? (
                          <Loader2 aria-hidden className="size-3.5 animate-spin text-muted-foreground" />
                        ) : (
                          <span
                            className={cn(
                              'size-2 rounded-full bg-primary transition-opacity duration-feedback',
                              n.readAt ? 'opacity-0' : 'opacity-100'
                            )}
                            aria-label={n.readAt ? undefined : 'Unread'}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block', !n.readAt && 'font-semibold')}>
                          {n.subject}
                        </span>
                        {open === n.id ? (
                          <span className="mt-2 block text-sm whitespace-pre-line text-muted-foreground">
                            {n.body}
                          </span>
                        ) : (
                          <span className="block truncate text-sm text-muted-foreground">
                            {preview(n.body)}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {fmtWhen(n.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
                {page.shown.length < page.total && (
                  <li>
                    <ShowMore page={page} noun="notifications" />
                  </li>
                )}
              </ul>
            )
          }
        </Loader>
      </PageBody>
    </>
  )
}
