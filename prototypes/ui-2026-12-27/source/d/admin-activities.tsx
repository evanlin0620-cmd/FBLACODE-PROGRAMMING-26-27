// PROTOTYPE variant D: the coordinator's shifts, and one shift (who's going, who to invite, the edit form).
/* eslint-disable react-refresh/only-export-components */
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Loader, ShowMore } from '@/components/page'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { closedLabel, fmtCount, fmtRange, nowStamp } from '@/lib/format'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { LEAVE } from '@/lib/unsaved'
import type { Activity, SignupStatus } from '@shared/types'
import { ActivityForm } from './admin-shift-form'
import { Band, Blank, DayBlock, firstName, longDay, Page, Quiet, Tally } from './shared'

/** Where someone stands on a shift, in words. */
export function standing(status: SignupStatus, a: Activity, position?: number | null): string {
  const closed = closedLabel(a)
  if (closed === 'Cancelled') return 'Shift cancelled'
  if (status === 'cancelled') return 'Cancelled their spot'
  if (status === 'waitlisted') return closed === 'Finished' ? 'Stayed on the waitlist' : `Waitlist${position ? `, number ${fmtCount(position)}` : ''}`
  return closed === 'Finished' ? 'Signed up, finished' : 'Going'
}

export function AdminActivities(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [past, setPast] = useState('next')
  const filter = { q: q.trim() || undefined, includePast: past === 'all' }
  const list = useQuery('activities.list', filter)
  const page = useShowMore(list.data, filter, 40)
  return (
    <Page
      title="Shifts"
      action={
        <Button size="lg" asChild>
          <Link to="/admin/activities/new">
            <Plus aria-hidden /> Add a shift
          </Link>
        </Button>
      }
    >
      <div role="search" className="-mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <p className="d-lead text-[1.55rem]! leading-[1.75]!">
          Show me shifts <Blank label="Which shifts" value={past} onChange={setPast} options={[['next', 'coming up'], ['all', 'from any time']]} />
        </p>
        <div className="relative w-56">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-2" aria-hidden />
          <Input data-page-search aria-label="Search by name or place" placeholder="Name or place" className="pl-10" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <p className="mt-6 mb-3 text-base text-text-2" aria-live="polite">
        {list.data && `${fmtCount(page.total)} ${page.total === 1 ? 'shift' : 'shifts'}, soonest first`}
      </p>
      <Loader query={list} skeleton="table">
        {() =>
          page.total === 0 ? (
            <div className="py-10">
              <p className="text-2xl font-medium">{q ? 'No shift matches that.' : 'No shifts are coming up.'}</p>
              <p className="d-lead mt-2">{q ? 'Try another name or place.' : 'Add one so volunteers can sign up.'}</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {page.shown.map((a) => {
                const closed = a.status === 'cancelled' ? 'Cancelled' : a.endAt < nowStamp() ? 'Finished' : null
                return (
                  <li key={a.id}>
                    <Band
                      type={a.type}
                      to={`/admin/activities/${a.id}`}
                      side={<DayBlock stamp={a.startAt} />}
                      title={a.title}
                      detail={`${a.type}, ${fmtRange(a.startAt, a.endAt)}, ${a.location}`}
                      end={
                        <>
                          {!closed && <Tally filled={a.confirmed} total={a.capacity} max={20} label="" small className="h-7" />}
                          <span>
                            {closed ?? `${a.confirmed} of ${a.capacity} going${a.waitlisted ? `, ${a.waitlisted} waiting` : ''}`}
                          </span>
                        </>
                      }
                    />
                  </li>
                )
              })}
              <ShowMore page={page} noun="shifts" />
            </ul>
          )
        }
      </Loader>
    </Page>
  )
}

function Invites({ activityId }: { activityId: number }): React.JSX.Element {
  const q = useQuery('volunteers.suggest', activityId)
  const invite = useMutation('volunteers.invite')
  const [inviting, setInviting] = useState<number | null>(null)
  return (
    <section className="mt-14" aria-labelledby="invite-h">
      <h2 id="invite-h" className="text-2xl font-medium">Who could you invite?</h2>
      <p className="mt-1 mb-4 text-base text-text-2">Strong matches who haven’t signed up, scored on skills, free times and interests.</p>
      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <p className="text-base">Nobody else is a 50% match or better right now.</p>
          ) : (
            <ol className="divide-y border-y">
              {list.map((v) => (
                <li key={v.userId} className="flex items-center gap-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <Link to={`/admin/volunteers/${v.userId}`} className="text-lg font-medium hover:underline">
                      {v.fullName}
                    </Link>
                    <p className="text-base [overflow-wrap:anywhere] text-text-2">
                      {v.score}% match. {v.note}
                    </p>
                  </div>
                  {v.invited ? (
                    <span className="shrink-0 text-base text-text-2">Invited</span>
                  ) : (
                    <Button
                      variant="outline"
                      size="lg"
                      className="shrink-0"
                      disabled={invite.pending}
                      pending={inviting === v.userId}
                      aria-label={`Invite ${v.fullName}`}
                      onClick={async () => {
                        setInviting(v.userId)
                        const result = await invite.run({ activityId, userId: v.userId })
                        setInviting(null)
                        if (result === undefined) return
                        toast.success(`Invite sent to ${v.fullName}.`, { description: 'They’ll see it in Notifications when they next sign in.' })
                        q.reload()
                      }}
                    >
                      Invite {firstName(v.fullName)}
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          )
        }
      </Loader>
    </section>
  )
}

function CancelOrDelete({ activity, onChanged }: { activity: Activity; onChanged: () => void }): React.JSX.Element {
  const cancel = useMutation('activities.cancel', { success: 'Shift cancelled. Everyone signed up was notified.' })
  const del = useMutation('activities.delete', { success: 'Shift deleted.' })
  const navigate = useNavigate()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const signed = activity.confirmed + activity.waitlisted
  return (
    <section className="mt-14 border-t pt-6">
      <p className="mb-3 max-w-xl text-base text-text-2">Cancelling keeps the history. Deleting removes the shift completely and isn’t allowed once hours are logged.</p>
      <div className="-ml-4 flex flex-wrap gap-2">
        <AlertDialog open={confirmCancel} onOpenChange={(open) => !cancel.pending && setConfirmCancel(open)}>
          <AlertDialogTrigger asChild>
            <Quiet disabled={activity.status === 'cancelled'}>{activity.status === 'cancelled' ? 'Already cancelled' : 'Cancel this shift'}</Quiet>
          </AlertDialogTrigger>
          <AlertDialogContent aria-busy={cancel.pending}>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel {activity.title}?</AlertDialogTitle>
              <AlertDialogDescription>
                {signed === 0 ? 'Nobody has signed up yet.' : `${fmtCount(signed)} signed up. They’ll see it’s cancelled when they next sign in, so call anyone who needs to know sooner.`} The shift stays in your records.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancel.pending}>Keep it</AlertDialogCancel>
              <AlertDialogAction
                pending={cancel.pending}
                onClick={async (e) => {
                  e.preventDefault() // stay open with the spinner while every sign-up is notified
                  if ((await cancel.run(activity.id)) === undefined) return
                  setConfirmCancel(false)
                  onChanged()
                }}
              >
                Cancel shift
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog open={confirmDelete} onOpenChange={(open) => !del.pending && setConfirmDelete(open)}>
          <AlertDialogTrigger asChild>
            <Quiet className="text-destructive">Delete this shift</Quiet>
          </AlertDialogTrigger>
          <AlertDialogContent aria-busy={del.pending}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {activity.title}?</AlertDialogTitle>
              <AlertDialogDescription>This removes the shift and its sign-ups for good. It can’t be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={del.pending}>Keep it</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
                pending={del.pending}
                onClick={async (e) => {
                  e.preventDefault()
                  if ((await del.run(activity.id)) !== undefined) navigate('/admin/activities', { state: LEAVE })
                }}
              >
                Delete for good
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  )
}

export function ManageActivity(): React.JSX.Element {
  const id = Number(useParams().id)
  const activity = useQuery('activities.get', id)
  const roster = useQuery('activities.roster', id)
  const skills = useQuery('skills.list')
  const created = (useLocation().state as { created?: boolean } | null)?.created
  const reloadAll = (): void => {
    activity.reload()
    roster.reload()
  }
  const shift = activity.data
  return (
    <Page
      title={shift?.title ?? 'Shift'}
      lead={shift && `${longDay(shift.startAt)}, ${fmtRange(shift.startAt, shift.endAt)}, at ${shift.location}.`}
      action={
        <Quiet asChild>
          <Link to="/admin/activities">
            <ArrowLeft aria-hidden /> All shifts
          </Link>
        </Quiet>
      }
    >
      <div className="max-w-3xl">
        {created && (
          <p role="status" className="-mt-3 mb-8 text-lg font-medium">
            Shift created. Volunteers can sign up now.{' '}
            <Link to="/admin/activities/new" className="underline underline-offset-4">
              Add another
            </Link>
          </p>
        )}
        <Loader
          query={{
            data: shift && skills.data ? { a: shift, s: skills.data } : undefined,
            error: activity.error ?? skills.error,
            loading: activity.loading,
            reload: reloadAll
          }}
          skeleton="form"
        >
          {({ a, s }) => {
            const past = a.endAt < nowStamp()
            const open = a.capacity - a.confirmed
            return (
              <>
                <section aria-labelledby="roster-h">
                  <h2 id="roster-h" className="text-2xl font-medium">
                    {a.confirmed} of {a.capacity} {past ? 'signed up' : 'going'}
                    {a.waitlisted > 0 && `, ${a.waitlisted} on the waitlist`}
                  </h2>
                  <Tally filled={a.confirmed} total={a.capacity} max={30} label="" small className="mt-3 mb-5 h-10" />
                  <Loader query={roster} skeleton="table">
                    {(r) =>
                      r.length === 0 ? (
                        <p className="text-base">Nobody has signed up yet.</p>
                      ) : (
                        <ol className="divide-y border-y">
                          {r.map((p) => (
                            <li key={p.userId} className="flex items-center gap-5 py-3.5">
                              <div className="min-w-0 flex-1">
                                <Link to={`/admin/volunteers/${p.userId}`} className="text-lg font-medium hover:underline">
                                  {p.fullName}
                                </Link>
                                <p className="text-base [overflow-wrap:anywhere] text-text-2">{p.email}</p>
                                {p.plan && <p className="text-base text-text-2">Plan: {p.plan}</p>}
                              </div>
                              <span className="shrink-0 text-base">{standing(p.status, a, p.position)}</span>
                            </li>
                          ))}
                        </ol>
                      )
                    }
                  </Loader>
                </section>

                {a.status === 'open' && a.startAt > nowStamp() && open > 0 && <Invites activityId={a.id} />}

                <section className="mt-14" aria-labelledby="details-h">
                  <h2 id="details-h" className="text-2xl font-medium">
                    {past || a.status === 'cancelled' ? 'The details' : 'Change the details'}
                  </h2>
                  {past && <p className="mt-1 text-base text-text-2">This shift already happened, so it can’t be edited.</p>}
                  {past || a.status === 'cancelled' ? (
                    <dl className="mt-4 grid grid-cols-[8rem_minmax(0,1fr)] gap-y-2 text-base">
                      <dt className="text-text-2">Kind of work</dt>
                      <dd>{a.type}</dd>
                      <dt className="text-text-2">Location</dt>
                      <dd>{a.location}</dd>
                      <dt className="text-text-2">Description</dt>
                      <dd className="[overflow-wrap:anywhere]">{a.description}</dd>
                    </dl>
                  ) : (
                    <ActivityForm key={a.id + a.startAt + a.capacity} activity={a} skills={s} onSaved={reloadAll} />
                  )}
                </section>

                {!past && <CancelOrDelete activity={a} onChanged={reloadAll} />}
              </>
            )
          }}
        </Loader>
      </div>
    </Page>
  )
}
