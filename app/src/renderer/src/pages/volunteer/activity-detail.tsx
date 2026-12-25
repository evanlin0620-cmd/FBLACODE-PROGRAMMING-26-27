/** One activity in full: description, skills, capacity, and the sign-up controls. */
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Loader, PageBody, PageHeader, Panel } from '@/components/page'
import { Pill, SignupPill } from '@/components/status'
import { CalendarButton, SignupButton, TypeBand, WhenWhere } from '@/components/activity'
import { WhoIsGoing } from '@/components/journey'
import type { Activity } from '@shared/types'
import { useQuery } from '@/lib/hooks'
import { closedLabel, fmtDay, fmtRange } from '@/lib/format'

export function ActivityDetail(): React.JSX.Element {
  const id = Number(useParams().id)
  const fetched = useQuery('activities.get', id)
  // Opened from a card: draw from the card's copy right away (no skeleton, nothing jumps), then the fresh one.
  const preview = (useLocation().state as { preview?: Activity } | null)?.preview
  const q = {
    ...fetched,
    data: fetched.error ? undefined : (fetched.data ?? (preview?.id === id ? preview : undefined))
  }
  return (
    <>
      <PageHeader
        title={q.data?.title ?? 'Activity'}
        subtitle={q.data ? `${q.data.type}` : undefined}
        actions={
          <Button variant="outline" asChild>
            <Link to="/activities">
              <ArrowLeft aria-hidden /> All activities
            </Link>
          </Button>
        }
      />
      <PageBody>
        <Loader query={q} skeleton="form">
          {(a) => (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <TypeBand type={a.type} shared={a.id} className="h-24 rounded-2xl lg:col-span-2">
                {/* The band leads with the one thing people decide on, so it isn't an empty stripe. */}
                <p className="relative flex h-full items-end px-5 pb-4 font-serif text-2xl text-white lining-nums">
                  {fmtDay(a.startAt)} · {fmtRange(a.startAt, a.endAt)}
                </p>
              </TypeBand>
              <Panel title="About this shift">
                <p className="max-w-[65ch] leading-relaxed [overflow-wrap:anywhere]">{a.description}</p>
                {a.skills.length > 0 && (
                  <>
                    <h3 className="mt-6 text-sm font-medium">Skills that help</h3>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {a.skills.map((s) => (
                        <li key={s.id}>
                          <Pill>{s.name}</Pill>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <div className="mt-6 border-t pt-5">
                  <WhoIsGoing a={a} />
                </div>
              </Panel>
              <Panel title="When and where">
                <WhenWhere activity={a} withDate wrap />
                {a.myPlan && (
                  <p className="mt-3 text-sm">
                    <span className="text-muted-foreground">Your plan:</span> {a.myPlan}
                  </p>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {a.mySignup && <SignupPill status={a.mySignup} position={a.myWaitlistPosition} />}
                  {/* Only a held spot goes on the calendar; on the waitlist it would read as a reservation. */}
                  {a.mySignup === 'confirmed' && (
                    <CalendarButton activityId={a.id} size="default" />
                  )}
                  <SignupButton activity={a} onChange={q.reload} />
                </div>
                {a.mySignup === 'waitlisted' && !closedLabel(a) && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    You’re #{a.myWaitlistPosition} in line. If someone cancels, you move up
                    automatically and we’ll notify you.
                  </p>
                )}
              </Panel>
            </div>
          )}
        </Loader>
      </PageBody>
    </>
  )
}
