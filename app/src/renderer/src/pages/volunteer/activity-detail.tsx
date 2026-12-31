/** One shift: its flyer at full size with the sign-up on it, and what there is to know beside it. */
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { CalendarButton, SignupButton } from '@/components/activity'
import { ShiftContact } from '@/components/contact'
import { usePull } from '@/components/pull-tab'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { WhoIsGoing } from '@/components/who-is-going'
import { closedLabel, fmtRange, spotsLabel } from '@/lib/format'
import { useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Activity, Recommendation } from '@shared/types'
import { DateMark, FlyerPrint, Masthead, Page, Reasons, Panel, TearTabs, landing, spotsText, standing, useBack } from '@/components/kit'

function ActivityFlyer({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  const closed = closedLabel(a)
  const pull = usePull(a, reload)
  return (
    <article data-activity={a.type} className="flyer min-w-0" style={landing}>
      <div className="paper p-7 max-lg:p-6">
        <FlyerPrint type={a.type} />
        <DateMark stamp={a.startAt} size="clamp(6.5rem, 11vw, 9rem)" className="pt-2" />
        <p className="mt-8 text-2xl leading-tight font-bold tracking-tight tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
        <p className="mt-1 text-lg [overflow-wrap:anywhere]">{a.location}</p>
        <p className="mt-1 text-sm font-semibold">{a.type}</p>
        {a.myPlan && <p className="mt-3 text-sm [overflow-wrap:anywhere]"><strong className="font-semibold">Your plan:</strong> {a.myPlan}</p>}
        <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
          <p className="text-sm font-semibold">
            {standing(a) && <span className="block">{standing(a)}</span>}
            {closed ? spotsLabel(a, true) : spotsText(a)}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {a.mySignup === 'confirmed' && <CalendarButton activityId={a.id} size="default" />}
            <SignupButton activity={a} onChange={reload} pull={pull} />
          </div>
        </div>
        {a.mySignup === 'waitlisted' && !closed && (
          <p className="mt-3 text-sm">If someone cancels, you move up automatically and we’ll notify you.</p>
        )}
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} pull={pull} height={40} />
    </article>
  )
}

function Notes({ a, match }: { a: Activity; match?: Recommendation }): React.JSX.Element {
  return (
    <Panel className="min-w-0 p-7 max-lg:p-6">
      <h2 className="type-section">About this shift</h2>
      <p className="mt-3 leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{a.description}</p>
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
      <WhoIsGoing a={a} />
      {a.mySignup === 'confirmed' && <ShiftContact className="mt-7" />}
    </Panel>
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
  const back = useBack()
  // The flyer is what travels; the words around it take the page's usual short fade.
  const around = preview ? 'animate-page' : undefined
  return (
    <Page>
      <Masthead
        title={a?.title ?? 'Shift'}
        className={around}
        actions={(
          <Button variant="outline" asChild>
            <Link to="/activities" onClick={(e) => { if (back(e.detail === 0)) e.preventDefault() }}><ArrowLeft aria-hidden /> Back</Link>
          </Button>
        )}
      />
      <Loader query={{ ...fetched, data: a }} skeleton="form">
        {(activity) => (
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] max-md:grid-cols-1 items-start gap-5">
            <ActivityFlyer a={activity} reload={reload} />
            <div className={cn('min-w-0', around)}><Notes a={activity} match={match} /></div>
          </div>
        )}
      </Loader>
    </Page>
  )
}
