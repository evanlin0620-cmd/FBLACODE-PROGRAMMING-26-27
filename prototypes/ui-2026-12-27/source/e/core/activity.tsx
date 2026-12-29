/** PROTOTYPE variant E, one shift: its flyer at full size with the sign-up on it, and what there is to know beside it. */
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { CalendarButton, SignupButton } from '@/components/activity'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtRange } from '@/lib/format'
import { useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { spotsLabel } from '../../spots'
import { DateMark, Masthead, Page, Reasons, Sheet, TearTabs, flight, spotsText, standing } from '../kit'

function ActivityFlyer({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const closed = closedLabel(a)
  return (
    <article data-poster={a.type} className="c-poster min-w-0" style={flight(a.id)}>
      <div className="c-paper p-7 max-lg:p-6">
        <div className="flex items-start justify-between gap-4">
          <DateMark stamp={a.startAt} size="clamp(6.5rem, 11vw, 9rem)" className="pt-2" />
          <div className="flex shrink-0 flex-col items-end gap-1.5 text-right">
            <Icon className="size-28 max-lg:size-20" strokeWidth={1} aria-hidden />
            <span className="text-sm font-semibold">{a.type}</span>
          </div>
        </div>
        <p className="mt-8 text-2xl leading-tight font-bold tracking-tight tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
        <p className="mt-1 text-lg [overflow-wrap:anywhere]">{a.location}</p>
        {a.myPlan && <p className="mt-3 text-sm [overflow-wrap:anywhere]"><strong className="font-semibold">Your plan:</strong> {a.myPlan}</p>}
        <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
          <p className="text-sm font-semibold">
            {standing(a) && <span className="block">{standing(a)}</span>}
            {closed ? spotsLabel(a, true) : spotsText(a)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {a.mySignup === 'confirmed' && <CalendarButton activityId={a.id} size="default" />}
            <SignupButton activity={a} onChange={reload} />
          </div>
        </div>
        {a.mySignup === 'waitlisted' && !closed && (
          <p className="mt-3 text-sm">If someone cancels, you move up automatically and we’ll notify you.</p>
        )}
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={40} />
    </article>
  )
}

function Notes({ a, match }: { a: Activity; match?: Recommendation }): React.JSX.Element {
  return (
    <Sheet className="min-w-0 p-7 max-lg:p-6">
      <h2 className="c-h2">About this shift</h2>
      <p className="mt-3 leading-relaxed [overflow-wrap:anywhere]">{a.description}</p>
      {a.skills.length > 0 && (
        <>
          <h3 className="mt-7 font-semibold">Skills that help</h3>
          <p className="mt-1 text-text-2 [overflow-wrap:anywhere]">{a.skills.map((s) => s.name).join(', ')}</p>
        </>
      )}
      {match && (
        <>
          <h3 className="mt-7 font-semibold">Why it’s suggested</h3>
          <div className="mt-1 text-text-2"><Reasons r={match} /></div>
        </>
      )}
    </Sheet>
  )
}

export function ActivityDetail(): React.JSX.Element {
  const id = Number(useParams().id)
  const fetched = useQuery('activities.get', id)
  const home = useQuery('dashboard.volunteer')
  // Opened from a flyer: draw from its copy right away, so nothing flashes, then the fresh one.
  const preview = (useLocation().state as { preview?: Activity } | null)?.preview
  const a = fetched.error ? undefined : (fetched.data ?? (preview?.id === id ? preview : undefined))
  const match = home.data?.recommendations.find((r) => r.activity.id === id)
  const reload = async (): Promise<void> => {
    await Promise.all([fetched.reload(), home.reload()])
  }
  // The flyer is what travels; the words around it take the page's usual short fade.
  const around = preview ? 'animate-page' : undefined
  return (
    <Page>
      <Masthead
        title={a?.title ?? 'Activity'}
        className={around}
        actions={<Button variant="outline" asChild><Link to="/activities"><ArrowLeft aria-hidden /> Find a shift</Link></Button>}
      />
      <Loader query={{ ...fetched, data: a }} skeleton="form">
        {(activity) => (
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start gap-5">
            <ActivityFlyer a={activity} reload={reload} />
            <div className={cn('min-w-0', around)}><Notes a={activity} match={match} /></div>
          </div>
        )}
      </Loader>
    </Page>
  )
}
