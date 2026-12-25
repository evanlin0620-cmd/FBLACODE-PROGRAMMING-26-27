/** Hour approvals: review logged hours one by one or in bulk. Rejections need a reason. */
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ClipboardCheck, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { EmptyState, Loader, PageBody, PageHeader, ShowMore } from '@/components/page'
import { TypeMark } from '@/components/activity'
import { HourPill } from '@/components/status'
import { FormField } from '@/components/form'
import { refreshNavCounts, useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { fmtCount, fmtDate, fmtHours, initials } from '@/lib/format'
import { cn } from '@/lib/utils'
import { fold } from '@shared/fold'
import type { HourStatus } from '@shared/types'

export function Approvals(): React.JSX.Element {
  const [tab, setTab] = useState<HourStatus>('pending')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <>
      <PageHeader
        title="Hour approvals"
        subtitle="Check each entry, then approve it or send it back with a reason. Volunteers see your decision in Notifications."
      />
      <PageBody>
        {/* The table sits in a TabsContent so each tab's aria-controls points at a real panel. */}
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as HourStatus)}
          className="flex-wrap items-center gap-3 data-[orientation=horizontal]:flex-row"
        >
            <TabsList>
              <TabsTrigger disabled={busy} value="pending">Waiting</TabsTrigger>
              <TabsTrigger disabled={busy} value="approved">Approved</TabsTrigger>
              <TabsTrigger disabled={busy} value="rejected">Not approved</TabsTrigger>
            </TabsList>
            <div className="relative w-[280px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                data-page-search
                aria-label="Search by volunteer or activity"
                className="pl-9"
                placeholder="Search volunteer or activity"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          <ApprovalRows key={tab} tab={tab} q={q} clearSearch={() => setQ('')} busy={busy} setBusy={setBusy} />
        </Tabs>
      </PageBody>
    </>
  )
}

function ApprovalRows({
  tab, q, clearSearch, busy, setBusy
}: {
  tab: HourStatus
  q: string
  clearSearch: () => void
  busy: boolean
  setBusy: (busy: boolean) => void
}): React.JSX.Element {
  const [selected, setSelected] = useState<number[]>([])
  const [rejecting, setRejecting] = useState<number[] | null>(null)
  const [reason, setReason] = useState('')
  const list = useQuery('hours.forReview', tab)
  const review = useMutation('hours.review')
  const reopen = useMutation('hours.reopen')
  // One dialog asks for the reason: sending back waiting entries, or reopening an approved one.
  const reopening = tab === 'approved'
  const asking = reopening ? reopen : review
  const [approving, setApproving] = useState<number | 'bulk' | null>(null)

  const rows = useMemo(() => {
    const term = fold(q.trim())
    return (list.data ?? []).filter(
      (h) =>
        !term ||
        fold(h.volunteerName).includes(term) ||
        fold(h.activityTitle).includes(term)
    )
  }, [list.data, q])
  const page = useShowMore(rows, [tab, q])
  // Bulk actions only touch rows on screen: a selection hidden by a later search or a page not yet shown is never
  // approved unseen.
  const shownIds = new Set(page.shown.map((r) => r.id))
  const picked = selected.filter((id) => shownIds.has(id))
  const allChecked = page.shown.length > 0 && page.shown.every((r) => selected.includes(r.id))

  const decide = async (
    ids: number[],
    decision: 'approved' | 'rejected' | 'reopened',
    note = ''
  ): Promise<boolean> => {
    setBusy(true)
    const r =
      decision === 'reopened'
        ? await reopen.run({ id: ids[0]!, note })
        : await review.run({ ids, decision, note })
    if (r === undefined) {
      setApproving(null)
      setBusy(false)
      return false
    }
    setSelected((s) => s.filter((id) => !ids.includes(id)))
    // No view transition here on purpose: the bordered card snaps shorter before rows can slide up,
    // so a sliding row hung outside it. A clean instant removal beats a glitchy one.
    await list.reload()
    refreshNavCounts()
    setApproving(null)
    setBusy(false)
    return true
  }

  return (
    <>
            {tab === 'pending' && picked.length > 0 && (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{picked.length} selected</span>
                <Button
                  variant="outline"
                  className="border-destructive/40 text-destructive hover:bg-destructive/5"
                  disabled={busy}
                  onClick={() => setRejecting(picked)}
                >
                  Send back selected
                </Button>
                <Button
                  disabled={busy}
                  pending={approving === 'bulk'}
                  onClick={() => {
                    setApproving('bulk')
                    void decide(picked, 'approved')
                  }}
                >
                  Approve {picked.length} selected
                </Button>
              </div>
            )}
          <TabsContent value={tab} className="mt-1 w-full basis-full" aria-busy={busy || list.loading}>
            <Loader query={list.error ? { ...list, data: undefined } : list} skeleton="table">
              {() =>
                rows.length === 0 && q.trim() && list.data?.length ? (
                  // A search that matches nothing must not read as an empty queue while entries still wait.
                  <EmptyState
                    icon={<SearchX />}
                    title="No entries match"
                    description={`Nothing matches “${q.trim()}”. ${fmtCount(list.data.length)} ${list.data.length === 1 ? 'entry is' : 'entries are'} in this tab.`}
                    action={<Button onClick={clearSearch}>Clear search</Button>}
                  />
                ) : rows.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardCheck />}
                    title={tab === 'pending' ? 'All caught up' : 'Nothing here yet'}
                    description={
                      tab === 'pending'
                        ? 'New hour logs will appear here for review.'
                        : 'Reviewed entries will be listed here.'
                    }
                  />
                ) : (
                  <div className="rounded-2xl border bg-card">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {tab === 'pending' && (
                            <TableHead className="w-10 pl-4">
                              <Checkbox
                                aria-label="Select all"
                                disabled={busy}
                                checked={allChecked ? true : picked.length > 0 ? 'indeterminate' : false}
                                onCheckedChange={(c) =>
                                  setSelected(c ? page.shown.map((r) => r.id) : [])
                                }
                              />
                            </TableHead>
                          )}
                          {/* A set share, so one very long name can't squeeze the activity and the actions in every row. */}
                          <TableHead className={cn('lg:w-[28%]', tab !== 'pending' && 'pl-4')}>
                            Volunteer
                          </TableHead>
                          <TableHead>Activity</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Hours</TableHead>
                          {/* Every Waiting row is "Pending", so that tab trades the status column for actions to fit 960px. */}
                          {tab !== 'pending' && <TableHead>Status</TableHead>}
                          {tab !== 'rejected' && (
                            <TableHead className="pr-4 text-right">Actions</TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {page.shown.map((h) => (
                          <TableRow
                            key={h.id}
                            data-state={selected.includes(h.id) ? 'selected' : undefined}
                          >
                            {tab === 'pending' && (
                              <TableCell className="pl-4">
                                <Checkbox
                                  aria-label={`Select ${h.volunteerName}, ${h.activityTitle}`}
                                  disabled={busy}
                                  checked={selected.includes(h.id)}
                                  onCheckedChange={(c) =>
                                    setSelected(
                                      c ? [...selected, h.id] : selected.filter((x) => x !== h.id)
                                    )
                                  }
                                />
                              </TableCell>
                            )}
                            <TableCell
                              className={cn(
                                'min-w-32 whitespace-normal',
                                tab !== 'pending' && 'pl-4'
                              )}
                            >
                              <Link
                                to={`/admin/volunteers/${h.userId}`}
                                className="flex items-center gap-2.5 font-medium hover:underline"
                              >
                                <span
                                  className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-2xs font-medium text-accent-foreground"
                                  aria-hidden
                                >
                                  {initials(h.volunteerName)}
                                </span>
                                {h.volunteerName}
                              </Link>
                            </TableCell>
                            <TableCell className="min-w-32 whitespace-normal">
                              <div className="flex items-center gap-3">
                                {/* At 960px the mark gives its room to the title and the actions. */}
                                <span className="max-lg:hidden">
                                  <TypeMark type={h.activityType} />
                                </span>
                                <div className="min-w-0">
                                  {h.activityTitle}
                                  {h.note && (
                                    // The negative indent hangs the opening quote, so the note's words line up with the title.
                                    <p className="-indent-[0.4em] text-xs text-muted-foreground [overflow-wrap:anywhere]">
                                      “{h.note}”
                                    </p>
                                  )}
                                  {h.status === 'rejected' && h.reviewNote && (
                                    <p className="text-xs text-destructive [overflow-wrap:anywhere]">Reason: {h.reviewNote}</p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {fmtDate(h.date)}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {fmtHours(h.hours)}
                            </TableCell>
                            {tab !== 'pending' && (
                              <TableCell>
                                <HourPill status={h.status} />
                              </TableCell>
                            )}
                            {reopening && (
                              <TableCell className="pr-4 text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => setRejecting([h.id])}
                                  aria-label={`Reopen ${h.volunteerName}, ${h.activityTitle}`}
                                >
                                  Reopen
                                </Button>
                              </TableCell>
                            )}
                            {tab === 'pending' && (
                              <TableCell className="pr-4 text-right">
                                {/* Wraps to a stack when a long name or note squeezes the table at 960px, so Approve stays on screen. */}
                                <div className="flex flex-wrap justify-end gap-1 lg:flex-nowrap">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() => setRejecting([h.id])}
                                    aria-label={`Send back ${h.volunteerName}, ${h.activityTitle}`}
                                  >
                                    Send back
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    pending={approving === h.id}
                                    onClick={() => {
                                      setApproving(h.id)
                                      void decide([h.id], 'approved')
                                    }}
                                    disabled={busy}
                                    aria-label={`Approve ${h.volunteerName}, ${h.activityTitle}`}
                                  >
                                    Approve
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <ShowMore page={page} noun="entries" className="border-t" />
                  </div>
                )
              }
            </Loader>
          </TabsContent>

      <Dialog
        open={rejecting !== null}
        onOpenChange={(o) => {
          if (!o && !busy) {
            setRejecting(null)
            setReason('')
            asking.clearField('note')
          }
        }}
      >
        <DialogContent aria-busy={busy} showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>
              {reopening
                ? 'Reopen these hours?'
                : `Send ${rejecting && rejecting.length > 1 ? `${rejecting.length} entries` : 'this entry'} back?`}
            </DialogTitle>
            <DialogDescription>
              {reopening
                ? 'They go back to Waiting and don’t count until you approve them again. The volunteer sees your reason. A certificate already made still lists them.'
                : 'The volunteer sees your reason and can log the hours again.'}
            </DialogDescription>
          </DialogHeader>
          <FormField label="Reason" error={asking.fieldErrors.note}>
            {(p) => (
              <Textarea
                {...p}
                autoFocus
                rows={3}
                value={reason}
                placeholder="e.g. The sign-in sheet shows 2 hours, not 3."
                onChange={(e) => {
                  setReason(e.target.value)
                  asking.clearField('note')
                }}
              />
            )}
          </FormField>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => {
              setRejecting(null)
              setReason('')
              asking.clearField('note')
            }}>
              {reopening ? 'Keep approved' : 'Keep reviewing'}
            </Button>
            <Button
              variant={reopening ? 'default' : 'destructive'}
              pending={(review.pending || reopen.pending || busy) && approving === null}
              onClick={async () => {
                if (rejecting && (await decide(rejecting, reopening ? 'reopened' : 'rejected', reason))) {
                  setRejecting(null)
                  setReason('')
                }
              }}
            >
              {reopening ? 'Reopen' : 'Send back'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
