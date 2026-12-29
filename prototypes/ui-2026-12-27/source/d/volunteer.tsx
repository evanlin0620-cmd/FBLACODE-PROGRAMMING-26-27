// PROTOTYPE variant D: /shifts, /hours, /certificate, /profile. Follow LANGUAGE.md.
/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { CalendarButton } from '@/components/activity'
import { CertificateView } from '@/components/certificate-view'
import { Loader, ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { closedLabel, fmtHours, fmtRange, hoursText, tallyUnit } from '@/lib/format'
import { useMutation, usePageTitle, useQuery, useShowMore, type Query } from '@/lib/hooks'
import type { Certificate, HourLog, LoggableShift, VolunteerDashboard } from '@shared/types'
import type { ProtoVariant } from '../types'
import { LogStep } from './home'
import { Band, Big, DayBlock, longDay, Page, Say, Stage, Tally, useRoom } from './shared'
import { Profile } from './volunteer-profile'

function Back({ to, children }: { to: string; children: ReactNode }): React.JSX.Element {
  return (
    <Button variant="ghost" size="lg" asChild className="-ml-4 text-base text-text-2">
      <Link to={to}>
        <ArrowLeft aria-hidden /> {children}
      </Link>
    </Button>
  )
}

function Empty({ title, children }: { title: string; children: ReactNode }): React.JSX.Element {
  return (
    <div className="py-4">
      <p className="text-2xl font-medium">{title}</p>
      {children}
    </div>
  )
}

const findShift = (
  <Button size="lg" asChild className="mt-6">
    <Link to="/activities">Find a shift</Link>
  </Button>
)

// ---------- /shifts ----------

function Shifts(): React.JSX.Element {
  const q = useQuery('signups.mine')
  const some = !!q.data?.length
  return (
    <Page
      title="My shifts"
      lead={some ? 'Open a shift to cancel it or add it to your calendar.' : undefined}
      action={
        some && (
          <Button size="lg" asChild>
            <Link to="/activities">Find more</Link>
          </Button>
        )
      }
    >
      <Loader query={q} skeleton="table">
        {(list) =>
          list.length === 0 ? (
            <Empty title="No shifts coming up.">
              <p className="d-lead mt-2">Find one that fits your week.</p>
              {findShift}
            </Empty>
          ) : (
            <ul className="space-y-2.5">
              {list.map((a) => (
                <li key={a.id}>
                  <Band
                    type={a.type}
                    to={`/activities/${a.id}`}
                    state={{ preview: a }}
                    side={<DayBlock stamp={a.startAt} />}
                    title={a.title}
                    detail={
                      <>
                        {fmtRange(a.startAt, a.endAt)}, {a.location}
                      </>
                    }
                    end={<span className="text-base font-medium text-foreground">{a.mySignup === 'waitlisted' ? `Number ${a.myWaitlistPosition} in line` : 'You’re going'}</span>}
                  />
                  {/* The shift's own page has no calendar button for these two, so it stays here. */}
                  {(a.mySignup === 'waitlisted' || closedLabel(a)) && <CalendarButton activityId={a.id} variant="ghost" size="default" className="d-quiet mt-1 ml-3" />}
                </li>
              ))}
            </ul>
          )
        }
      </Loader>
    </Page>
  )
}

// ---------- /hours ----------

function Group({ title, children }: { title: string; children: ReactNode }): React.JSX.Element {
  return (
    <section className="mt-12 max-w-3xl">
      <h2 className="mb-3 text-2xl font-medium">{title}</h2>
      <ul className="divide-y border-y">{children}</ul>
    </section>
  )
}

function Row({ title, detail, hours, sent = true, end }: { title: string; detail: ReactNode; hours: number; sent?: boolean; end?: ReactNode }): React.JSX.Element {
  return (
    <li className="flex items-center gap-5 py-3.5">
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="text-lg font-medium">{title}</p>
        <div className="text-base text-text-2">{detail}</div>
      </div>
      {end}
      <div className="flex w-24 shrink-0 justify-end">
        <Tally filled={sent ? hours : 0} total={Math.ceil(hours)} max={15} label="" small className="h-7" />
      </div>
      <p className="w-24 shrink-0 text-right text-base tabular-nums">{hoursText(hours)}</p>
    </li>
  )
}

const logRow = (h: HourLog): React.JSX.Element => <Row key={h.id} title={h.activityTitle} detail={longDay(h.date)} hours={h.hours} />

function HourList({ query }: { query: Query<VolunteerDashboard> }): React.JSX.Element {
  const d = query.data
  const approved = d?.logs.filter((l) => l.status === 'approved') ?? []
  const page = useShowMore(approved, '', 50)
  const certificate = (
    <Button variant="outline" size="lg" asChild>
      <Link to="/certificate">Get my certificate</Link>
    </Button>
  )
  const unit = d ? tallyUnit(d.hourGoal) : 1
  return (
    <Page
      title={d ? `${fmtHours(d.approvedHours)} of ${fmtHours(d.hourGoal)} hours approved.` : 'My hours'}
      lead={
        d &&
        (d.pendingHours > 0
          ? `${hoursText(d.pendingHours)} more ${d.pendingHours === 1 ? 'is' : 'are'} waiting for a coordinator.`
          : 'Hours count once a coordinator approves them.')
      }
      action={
        d &&
        (d.toLog.length > 0 ? (
          <Button size="lg" asChild>
            <Link to={`/hours?shift=${d.toLog[0]!.activityId}`}>Log hours</Link>
          </Button>
        ) : (
          d.approvedHours > 0 && certificate
        ))
      }
    >
      <Loader query={query} skeleton="table">
        {(d) => {
          const waiting = d.logs.filter((l) => l.status === 'pending')
          const sentBack = d.logs.filter((l) => l.status === 'rejected' && !d.toLog.some((s) => s.activityId === l.activityId))
          return (
            <>
              <Tally
                filled={Math.min(d.approvedHours, d.hourGoal)}
                total={d.hourGoal}
                max={50}
                small
                className="h-12 max-w-full"
                label={`${fmtHours(d.approvedHours)} of ${fmtHours(d.hourGoal)} hours approved${unit > 1 ? `, each stroke is ${unit} hours` : ''}`}
              />
              {d.toLog.length > 0 && (
                <Group title="Not sent yet">
                  {d.toLog.map((s: LoggableShift) => {
                    const back = d.logs.find((l) => l.activityId === s.activityId && l.status === 'rejected')
                    return (
                      <Row
                        key={s.activityId}
                        title={s.title}
                        hours={s.maxHours}
                        sent={false}
                        detail={
                          <>
                            {longDay(s.startAt)}
                            {back && <p className="text-destructive">Sent back: {back.reviewNote}</p>}
                          </>
                        }
                        end={
                          <Button variant="outline" asChild>
                            <Link to={`/hours?shift=${s.activityId}`} aria-label={`${back ? 'Fix' : 'Log'} hours for ${s.title}`}>
                              {back ? 'Fix hours' : 'Log hours'}
                            </Link>
                          </Button>
                        }
                      />
                    )
                  })}
                </Group>
              )}
              {sentBack.length > 0 && (
                <Group title="Sent back">
                  {sentBack.map((h) => (
                    <Row
                      key={h.id}
                      title={h.activityTitle}
                      hours={h.hours}
                      detail={
                        <>
                          {longDay(h.date)}
                          {h.reviewNote && <p className="text-destructive">Reason: {h.reviewNote}</p>}
                        </>
                      }
                    />
                  ))}
                </Group>
              )}
              {waiting.length > 0 && <Group title="Waiting for approval">{waiting.map(logRow)}</Group>}
              {approved.length > 0 && (
                <>
                  <Group title="Approved">{page.shown.map(logRow)}</Group>
                  <ShowMore page={page} noun="shifts" />
                  {d.toLog.length > 0 && <div className="mt-6">{certificate}</div>}
                </>
              )}
              {d.logs.length === 0 && d.toLog.length === 0 && (
                <div className="mt-12">
                  <Empty title="No hours logged yet.">
                    <p className="d-lead mt-2">After a shift you were confirmed for ends, you can log it here.</p>
                    {findShift}
                  </Empty>
                </div>
              )}
            </>
          )
        }}
      </Loader>
    </Page>
  )
}

/** /hours?shift=ID: one shift, logged right here. */
function LogOne({ shift, back, done }: { shift: LoggableShift; back?: HourLog; done: (said?: string) => void }): React.JSX.Element {
  useRoom(shift.type)
  usePageTitle('Log hours')
  return (
    <Stage top={<Back to="/hours">My hours</Back>}>
      <LogStep key={shift.activityId} shift={shift} back={back} next={done} />
    </Stage>
  )
}

function Hours(): React.JSX.Element {
  const q = useQuery('dashboard.volunteer')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const shift = q.data?.toLog.find((s) => s.activityId === Number(params.get('shift')))
  if (!shift) return <HourList query={q} />
  return (
    <LogOne
      shift={shift}
      back={q.data!.logs.find((l) => l.activityId === shift.activityId && l.status === 'rejected')}
      done={(said) => {
        if (said) {
          toast.success(said)
          void q.reload()
        }
        navigate('/hours', { replace: true })
      }}
    />
  )
}

// ---------- /certificate ----------

function Ready({ cert }: { cert: Certificate }): React.JSX.Element {
  const save = useMutation('reports.savePdf')
  const h1 = useRef<HTMLHeadingElement>(null)
  useEffect(() => h1.current?.focus({ preventScroll: true }), [])
  return (
    <div className="px-[clamp(2rem,6.4vw,6rem)] pt-10 pb-24 print:p-0">
      <div data-print-hide className="mb-8">
        <h1 ref={h1} tabIndex={-1} className="d-title outline-none">
          Your certificate is ready.
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Big
            pending={save.pending}
            onClick={async () => {
              const r = await save.run({ suggestedName: `certificate-${cert.volunteerName}-${cert.code}` })
              if (r?.saved) toast.success('Certificate saved as a PDF.')
            }}
          >
            Save as PDF
          </Big>
          <Button variant="ghost" asChild className="d-quiet">
            <Link to="/hours">Back to my hours</Link>
          </Button>
        </div>
      </div>
      {/* Prints top to bottom as it's created, as on the current page. */}
      <div className="wipe max-w-[760px] animate-reveal overflow-clip print:mx-auto print:animate-none">
        <CertificateView cert={cert} className="ink" />
      </div>
    </div>
  )
}

function CertificatePage(): React.JSX.Element {
  usePageTitle('Certificate')
  const q = useQuery('dashboard.volunteer')
  const issue = useMutation('certificates.issue')
  const [cert, setCert] = useState<Certificate | null>(null)
  if (cert) return <Ready cert={cert} />
  return (
    <Stage top={<Back to="/hours">My hours</Back>}>
      <Loader query={q} skeleton="form">
        {({ approvedHours: done, pendingHours }) =>
          done > 0 ? (
            <Say
              title={`Your certificate covers ${hoursText(done)}.`}
              lead="It lists every shift with approved hours, plus a code that can be checked."
              art={<Tally filled={done} total={Math.ceil(done)} max={50} label="" />}
              actions={
                <Big
                  pending={issue.pending}
                  onClick={async () => {
                    const c = await issue.run(undefined)
                    if (c) setCert(c)
                  }}
                >
                  Make my certificate
                </Big>
              }
            >
              {pendingHours > 0 && (
                <p className="max-w-md text-base">
                  {hoursText(pendingHours)} more {pendingHours === 1 ? 'is' : 'are'} waiting. {pendingHours === 1 ? 'It isn’t' : 'They aren’t'} included until approved.
                </p>
              )}
            </Say>
          ) : (
            <Say
              title="No hours are approved yet."
              lead="A certificate needs at least one approved shift. Log your hours, then wait for a coordinator to approve them."
              actions={
                <Big asChild>
                  <Link to="/hours">See my hours</Link>
                </Big>
              }
            />
          )
        }
      </Loader>
    </Stage>
  )
}

export const pages: ProtoVariant['pages'] = {
  '/shifts': Shifts,
  '/hours': Hours,
  '/certificate': CertificatePage,
  '/profile': Profile
}
