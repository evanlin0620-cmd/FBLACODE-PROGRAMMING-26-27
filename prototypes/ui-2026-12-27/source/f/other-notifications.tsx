/**
 * PROTOTYPE variant F, notifications: the simulated emails, grouped by day with the day in a left column. Unread
 * rows say "New" in words. Opening a row marks it read, as before.
 */
import { useState } from 'react'
import { BellOff, CheckCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { api } from '@/lib/api'
import { fmtTime } from '@/lib/format'
import { refreshNavCounts, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import { groupBy, Masthead, Page, Sheet, dayWord } from './kit'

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
      refreshNavCounts()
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
    <Page>
      <Masthead
        title="Notifications"
        sub="Every email Turnout would send you. It all stays on this computer."
        actions={
          unread > 0 && (
            <Button
              variant="outline"
              pending={markAll.pending}
              disabled={marking.size > 0}
              onClick={async () => {
                await markAll.run([])
                await q.reload()
                refreshNavCounts()
              }}
            >
              <CheckCheck aria-hidden /> Mark all read
            </Button>
          )
        }
      >
        {unread > 0 ? `${unread} new ${unread === 1 ? 'email' : 'emails'}` : 'Notifications'}
      </Masthead>

      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <EmptyState
              icon={<BellOff />}
              title="No notifications"
              description="Sign up for a shift and your confirmation will show up here."
            />
          ) : (
            <>
              {groupBy(page.shown, (n) => n.createdAt.slice(0, 10)).map(([day, items]) => (
                <div
                  key={day}
                  className="grid grid-cols-1 gap-3 pb-5"
                >
                  <h2 className="c-h2 first-letter:uppercase">{dayWord(day)}</h2>
                  <Sheet className="px-5">
                    <ul className="divide-y">
                      {items.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            aria-expanded={open === n.id}
                            aria-busy={marking.has(n.id) || undefined}
                            onClick={() => openOne(n.id, !!n.readAt)}
                            className="f-press flex w-full items-start gap-4 rounded-lg px-2 py-4 text-left hover:bg-accent"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                {!n.readAt && (
                                  <span className="rounded-full bg-[var(--f-selection)] px-2 text-2xs font-semibold text-[#222326]">New</span>
                                )}
                                {marking.has(n.id) && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
                                <span className={cn('min-w-0 [overflow-wrap:anywhere]', !n.readAt && 'font-semibold')}>{n.subject}</span>
                              </span>
                              {open === n.id ? (
                                <span className="mt-2 block text-sm whitespace-pre-line [overflow-wrap:anywhere]">{n.body}</span>
                              ) : (
                                <span className="mt-1 block truncate text-sm text-text-2">{preview(n.body)}</span>
                              )}
                            </span>
                            <span className="shrink-0 text-sm tabular-nums">{fmtTime(n.createdAt)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Sheet>
                </div>
              ))}
              <ShowMore page={page} noun="notifications" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
