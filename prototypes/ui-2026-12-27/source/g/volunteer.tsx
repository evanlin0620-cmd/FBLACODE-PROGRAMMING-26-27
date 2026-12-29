/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant G: volunteer routes. */
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft, Award, CalendarDays, Download } from 'lucide-react'
import { toast } from 'sonner'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CertificateView } from '@/components/certificate-view'
import { EmptyState, Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { closedLabel, fmtCount, fmtHours, fmtRange } from '@/lib/format'
import { useMutation, useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Activity, Certificate, Recommendation } from '@shared/types'
import type { ProtoVariant } from '../types'
import { Browse } from './core/browse'
import { VolunteerHome } from './core/volunteer-home'
import { BigFlyer } from './flyer'
import { Masthead, Page, Sheet, TextLink, groupBy, standing, weekName, weekOf, weekRange, Reasons } from './kit'
import { SignUp, usePull } from './pull'
import { DateChip, MyHours } from './volunteer-hours'
import { ProfilePage } from './volunteer-profile'

/** The flyer you opened, now at full size, with everything you can do about it on it. */
function ActivityFlyer({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  const pull = usePull(a, reload)
  return (
    <BigFlyer
      a={a}
      pull={pull}
      actions={
        <>
          {a.mySignup && <CalendarButton activityId={a.id} size="default" />}
          <SignUp pull={pull} />
        </>
      }
    >
      {a.myPlan && <p className="mt-4 text-sm [overflow-wrap:anywhere]"><strong>Your plan:</strong> {a.myPlan}</p>}
      {a.mySignup === 'waitlisted' && !closedLabel(a) && (
        <p className="mt-4 text-sm">If someone cancels, you move up automatically and we’ll notify you.</p>
      )}
    </BigFlyer>
  )
}

function ActivityNotes({ a, match }: { a: Activity; match?: Recommendation }): React.JSX.Element {
  return (
    <div className="min-w-0 space-y-7 pt-2">
      <section>
        <h2 className="c-h2">About this shift</h2>
        <p className="mt-2.5 max-w-[60ch] leading-relaxed [overflow-wrap:anywhere]">{a.description}</p>
      </section>
      {a.skills.length > 0 && (
        <section>
          <h2 className="c-h2">Skills that help</h2>
          <p className="mt-2.5 [overflow-wrap:anywhere]">{a.skills.map((s) => s.name).join(', ')}</p>
        </section>
      )}
      {match && (
        <section>
          <h2 className="c-h2">Why it’s suggested</h2>
          <div className="mt-2.5"><Reasons r={match} /></div>
        </section>
      )}
    </div>
  )
}

function ActivityDetail(): React.JSX.Element {
  const id = Number(useParams().id)
  const fetched = useQuery('activities.get', id)
  const home = useQuery('dashboard.volunteer')
  const preview = (useLocation().state as { preview?: Activity } | null)?.preview
  const a = fetched.error ? undefined : (fetched.data ?? (preview?.id === id ? preview : undefined))
  const match = home.data?.recommendations.find((r) => r.activity.id === id)
  const reload = async (): Promise<void> => {
    await Promise.all([fetched.reload(), home.reload()])
  }
  return (
    <Page>
      <Masthead title={a?.title ?? 'Activity'} actions={
        <Button variant="outline" asChild><Link to="/activities"><ArrowLeft aria-hidden /> Find a shift</Link></Button>
      } />
      <Loader query={{ ...fetched, data: a }} skeleton="form">
        {(activity) => (
          <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-10 max-lg:gap-8">
            <ActivityFlyer a={activity} reload={reload} />
            <ActivityNotes a={activity} match={match} />
          </div>
        )}
      </Loader>
    </Page>
  )
}

/** One shift in columns that line up down every sheet: date, what and where, where you stand, what you can do. */
function ShiftLine({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  return (
    <li data-poster={a.type} className="grid grid-cols-[5.75rem_minmax(0,1fr)_6.5rem_18rem] items-center gap-x-4 px-5 py-3.5 max-[1099px]:grid-cols-[5.75rem_minmax(0,1fr)_auto] max-[1099px]:gap-y-2">
      <DateChip stamp={a.startAt} className="max-[1099px]:row-span-2 max-[1099px]:self-start" />
      <div className="min-w-0 max-[1099px]:col-span-2">
        <h3 className="text-lg leading-tight font-bold [overflow-wrap:anywhere]"><TextLink to={`/activities/${a.id}`}>{a.title}</TextLink></h3>
        <p className="mt-1 text-sm text-text-2 tabular-nums">{fmtRange(a.startAt, a.endAt)}, {a.type}</p>
        <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{a.location}</p>
      </div>
      <p className="text-sm font-semibold">{standing(a)}</p>
      <div className="flex flex-wrap gap-2 max-[1099px]:justify-end">
        <CalendarButton activityId={a.id} />
        <SignupButton activity={a} onChange={reload} size="sm" />
      </div>
    </li>
  )
}

function MyShifts(): React.JSX.Element {
  const q = useQuery('signups.mine')
  const count = q.data?.length
  return (
    <Page>
      <Masthead title="My shifts" sub="You can cancel a sign-up or leave the waitlist before a shift starts." actions={count !== 0 && (
        <Button asChild><Link to="/activities">Find more</Link></Button>
      )}>
        {count ? `${fmtCount(count)} ${count === 1 ? 'shift' : 'shifts'} coming up` : 'My shifts'}
      </Masthead>
      <Loader query={q} skeleton="table">
        {(list) => list.length === 0 ? (
          <EmptyState icon={<CalendarDays />} title="You have no upcoming shifts"
            description="Browse activities to find one that fits your schedule."
            action={<Button asChild><Link to="/activities">Find a shift</Link></Button>}
          />
        ) : (
          <section aria-label="Your schedule" className="space-y-7">
            {groupBy(list, (a) => weekOf(a.startAt)).map(([week, items], i) => (
              <div key={week}>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6">
                  <h2 className="c-title">
                    {weekName(week)}
                    {weekName(week) !== weekRange(week) && <span className="ml-3 text-sm font-normal tracking-normal text-text-2">{weekRange(week)}</span>}
                  </h2>
                  {i === 0 && <p className="text-sm"><TextLink to="/hours">My hours</TextLink></p>}
                </div>
                <Sheet><ul className="divide-y">{items.map((a) => <ShiftLine key={a.id} a={a} reload={q.reload} />)}</ul></Sheet>
              </div>
            ))}
          </section>
        )}
      </Loader>
    </Page>
  )
}

function CertificatePage(): React.JSX.Element {
  const hours = useQuery('hours.mine')
  const issue = useMutation('certificates.issue')
  const save = useMutation('reports.savePdf')
  const [cert, setCert] = useState<Certificate | null>(null)
  const [justIssued, setJustIssued] = useState(false)
  const approved = cert?.totalHours ?? hours.data?.reduce((sum, h) => sum + (h.status === 'approved' ? h.hours : 0), 0)

  const savePdf = async (): Promise<void> => {
    if (!cert) return
    const r = await save.run({ suggestedName: `certificate-${cert.volunteerName}-${cert.code}` })
    if (r?.saved) toast.success('Certificate saved as a PDF.')
  }

  return (
    <Page className="print:max-w-none print:p-0">
      <Masthead title="Community service certificate" sub="Your approved hours, with a code we can verify." actions={
        <>
          <Button variant="outline" asChild><Link to="/hours"><ArrowLeft aria-hidden /> My hours</Link></Button>
          {cert && <Button onClick={savePdf} pending={save.pending}><Download aria-hidden /> Save as PDF</Button>}
        </>
      }>Your certificate</Masthead>
      {cert ? (
        // The current page's one celebration: it prints top to bottom the moment it's created.
        <div className={cn('min-w-0', justIssued && 'wipe animate-reveal overflow-clip print:animate-none')}>
          {/* --background: the certificate's punched notches are the colour of what it lies on. */}
          <Sheet className={cn('bg-white p-6 [--background:#fff] print:rounded-none! print:p-0 print:shadow-none!', justIssued && 'ink')}><CertificateView cert={cert} /></Sheet>
        </div>
      ) : (
        <Sheet className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-10 p-10" >
          <div data-print-hide>
            {approved === undefined ? <Loader query={hours} skeleton="form">{() => null}</Loader> : (
              <p className="flex flex-wrap items-end gap-x-3 gap-y-2">
                <span className="c-num text-[7rem] tabular-nums">{fmtHours(approved)}</span>
                <span className="pb-1 text-sm leading-tight font-semibold">approved<br />hours</span>
              </p>
            )}
          </div>
          <div data-print-hide>
            <h2 className="c-h2">Create your certificate</h2>
            <p className="mt-3 max-w-[46ch] text-text-2">It lists every shift with approved hours. Pending hours appear once they’re approved.</p>
            <Button className="mt-5" pending={issue.pending} onClick={async () => {
              const issued = await issue.run(undefined)
              if (!issued) return
              setCert(issued)
              setJustIssued(true)
            }}><Award aria-hidden /> Create certificate</Button>
          </div>
        </Sheet>
      )}
    </Page>
  )
}

export const pages: ProtoVariant['pages'] = {
  '/dashboard': VolunteerHome,
  '/activities': Browse,
  '/activities/:id': ActivityDetail,
  '/shifts': MyShifts,
  '/hours': MyHours,
  '/certificate': CertificatePage,
  '/profile': ProfilePage
}
