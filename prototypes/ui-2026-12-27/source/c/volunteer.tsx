/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant C: volunteer routes. */
import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ArrowLeft, Award, CalendarDays, Download } from 'lucide-react'
import { toast } from 'sonner'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CertificateView } from '@/components/certificate-view'
import { EmptyState, Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtCount, fmtHours, fmtRange } from '@/lib/format'
import { spotsLabel } from '../spots'
import { useMutation, useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Activity, Certificate, Recommendation } from '@shared/types'
import type { ProtoVariant } from '../types'
import { Browse } from './core/browse'
import { VolunteerHome } from './core/volunteer-home'
import { DateMark, Masthead, Page, Section, Sheet, TearTabs, TextLink, groupBy, spotsText, standing, weekName, weekOf, weekRange, Reasons } from './kit'
import { MyHours } from './volunteer-hours'
import { ProfilePage } from './volunteer-profile'

function ActivityFlyer({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const closed = closedLabel(a)
  return (
    <article data-poster={a.type} className="c-poster min-w-0">
      <div className="c-paper px-6 pt-6 pb-5 lg:px-8 lg:pt-8 lg:pb-7">
        <div className="flex items-start justify-between gap-3">
          <DateMark stamp={a.startAt} size="clamp(7rem, 13vw, 11rem)" className="pt-2" />
          <div className="flex min-w-0 flex-col items-end gap-2 text-right">
            <Icon className="size-20 shrink-0 lg:size-32" strokeWidth={0.9} aria-hidden />
            <span className="text-sm font-semibold">{a.type}</span>
          </div>
        </div>
        <p className="mt-7 text-2xl leading-tight font-bold tabular-nums lg:text-3xl">{fmtRange(a.startAt, a.endAt)}</p>
        <p className="mt-1 text-lg [overflow-wrap:anywhere]">{a.location}</p>
        {a.myPlan && <p className="mt-3 text-sm [overflow-wrap:anywhere]"><strong>Your plan:</strong> {a.myPlan}</p>}
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-current/35 pt-4">
          <div className="text-sm">
            {standing(a) && <p className="font-bold">{standing(a)}</p>}
            <p className="font-semibold">{closed ? spotsLabel(a, true) : spotsText(a)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {a.mySignup && <CalendarButton activityId={a.id} size="default" />}
            <SignupButton activity={a} onChange={reload} />
          </div>
        </div>
        {a.mySignup === 'waitlisted' && !closed && (
          <p className="mt-3 text-sm">If someone cancels, you move up automatically and we’ll notify you.</p>
        )}
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} height={44} />
    </article>
  )
}

function ActivityNotes({ a, match }: { a: Activity; match?: Recommendation }): React.JSX.Element {
  return (
    <Sheet className="min-w-0 px-6 py-5 lg:p-7">
      <h2 className="c-h2">About this shift</h2>
      <p className="mt-3 leading-relaxed [overflow-wrap:anywhere]">{a.description}</p>
      {a.skills.length > 0 && (
        <div className="mt-5 border-t pt-3">
          <h3 className="font-semibold">Skills that help</h3>
          <p className="mt-1 text-sm text-text-2 [overflow-wrap:anywhere]">{a.skills.map((s) => s.name).join(', ')}</p>
        </div>
      )}
      {match && (
        <div className="mt-5 border-t-2 border-foreground pt-3">
          <h3 className="c-title">Why it’s suggested</h3>
          <div className="mt-2 text-sm"><Reasons r={match} /></div>
        </div>
      )}
    </Sheet>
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
          <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] items-start gap-5">
            <ActivityFlyer a={activity} reload={reload} />
            <ActivityNotes a={activity} match={match} />
          </div>
        )}
      </Loader>
    </Page>
  )
}

function ShiftLine({ a, reload }: { a: Activity; reload: () => Promise<unknown> }): React.JSX.Element {
  return (
    <li data-poster={a.type} className="flex items-stretch">
      <div className="c-paper w-28 shrink-0 self-stretch px-3 py-4">
        <DateMark stamp={a.startAt} size="2.5rem" className="pt-1" />
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 lg:px-5">
        <div className="min-w-0 flex-1 basis-48">
          <h3 className="text-lg leading-tight font-bold [overflow-wrap:anywhere]"><TextLink to={`/activities/${a.id}`}>{a.title}</TextLink></h3>
          <p className="mt-1 text-sm text-text-2 tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
          <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{a.location}</p>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-bold">{standing(a)}</p>
          <div className="flex flex-wrap gap-2">
            <CalendarButton activityId={a.id} />
            <SignupButton activity={a} onChange={reload} size="sm" />
          </div>
        </div>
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
          <Section title="Your schedule" className="mt-0" aside={<TextLink to="/hours">My hours</TextLink>}>
            <div className="space-y-6">
              {groupBy(list, (a) => weekOf(a.startAt)).map(([week, items]) => (
                <div key={week} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
                  <div className="sticky top-6 self-start">
                    <h3 className="c-title">{weekName(week)}</h3>
                    {weekName(week) !== weekRange(week) && <p className="mt-1 text-sm text-text-2">{weekRange(week)}</p>}
                  </div>
                  <Sheet><ul className="divide-y">{items.map((a) => <ShiftLine key={a.id} a={a} reload={q.reload} />)}</ul></Sheet>
                </div>
              ))}
            </div>
          </Section>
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
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-start gap-5 print:block">
        <div className="border-t-2 border-foreground pt-5" data-print-hide>
          {approved === undefined ? <Loader query={hours} skeleton="form">{() => null}</Loader> : (
            <p className="flex flex-wrap items-end gap-x-3 gap-y-2">
              <span className="c-num text-[clamp(4rem,10vw,8rem)]">{fmtHours(approved)}</span>
              <span className="pb-1 text-sm leading-tight font-semibold">approved hours</span>
            </p>
          )}
        </div>
        {cert ? (
          // The current page's one celebration: it prints top to bottom the moment it's created.
          <div className={cn('min-w-0', justIssued && 'wipe animate-reveal overflow-clip print:animate-none')}>
            <Sheet className={cn('bg-white p-3 print:p-0', justIssued && 'ink')}><CertificateView cert={cert} /></Sheet>
          </div>
        ) : (
          <Sheet className="p-6 lg:p-8" >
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
      </div>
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
