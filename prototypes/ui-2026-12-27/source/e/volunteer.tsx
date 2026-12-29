/* eslint-disable react-refresh/only-export-components */
/** PROTOTYPE variant E: volunteer routes. */
import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Award, CalendarDays, Download } from 'lucide-react'
import { toast } from 'sonner'
import { CalendarButton, SignupButton } from '@/components/activity'
import { CertificateView } from '@/components/certificate-view'
import { EmptyState, Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { fmtCount, fmtHours, fmtRange } from '@/lib/format'
import { useMutation, useQuery } from '@/lib/hooks'
import { cn } from '@/lib/utils'
import type { Certificate } from '@shared/types'
import type { ProtoVariant } from '../types'
import { ActivityDetail } from './core/activity'
import { Browse } from './core/browse'
import { VolunteerHome } from './core/volunteer-home'
import { Group, Masthead, Page, Row, Rows, groupBy, standing, weekName, weekOf, weekRange } from './kit'
import { MyHours } from './volunteer-hours'
import { ProfilePage } from './volunteer-profile'

function MyShifts(): React.JSX.Element {
  const q = useQuery('signups.mine')
  const count = q.data?.length
  return (
    <Page>
      <Masthead title="My shifts" sub="You can cancel a sign-up or leave the waitlist before a shift starts." actions={count !== 0 && (
        <>
          <Button variant="ghost" asChild><Link to="/hours">My hours</Link></Button>
          <Button asChild><Link to="/activities">Find more</Link></Button>
        </>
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
          <div>{groupBy(list, (a) => weekOf(a.startAt)).map(([week, items]) => (
            <Group key={week} title={weekName(week)} note={weekName(week) !== weekRange(week) && weekRange(week)}>
              <Rows>
                {items.map((a) => (
                  <Row key={a.id} type={a.type} stamp={a.startAt} title={a.title} to={`/activities/${a.id}`} name={`shift-${a.id}`}
                    // A small window puts the buttons on their own line, under the title.
                    className="max-lg:flex-wrap max-lg:gap-y-3 max-lg:[&>div:last-child]:w-full max-lg:[&>div:last-child]:pl-19"
                    meta={<><p>{fmtRange(a.startAt, a.endAt)}</p><p>{a.location}</p></>}
                  >
                    <span className="mr-2 font-semibold">{standing(a)}</span>
                    {a.mySignup === 'confirmed' && <CalendarButton activityId={a.id} />}
                    <SignupButton activity={a} onChange={q.reload} size="sm" />
                  </Row>
                ))}
              </Rows>
            </Group>
          ))}</div>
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
  const approved = hours.data?.reduce((sum, h) => sum + (h.status === 'approved' ? h.hours : 0), 0)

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
        // The page's one celebration: it prints top to bottom the moment it's created.
        <div className={cn('max-w-[760px] print:mx-auto', justIssued && 'wipe animate-reveal overflow-clip print:animate-none')}>
          <CertificateView cert={cert} className={justIssued ? 'ink' : undefined} />
        </div>
      ) : (
        <Loader query={hours} skeleton="form">
          {() => (
            <>
              <p className="flex items-end gap-3">
                <span className="c-num text-[5.5rem] tabular-nums">{fmtHours(approved ?? 0)}</span>
                <span className="pb-1 text-sm leading-tight font-semibold">approved<br />hours</span>
              </p>
              <p className="mt-6 max-w-[46ch] text-text-2">Your certificate lists every shift with approved hours. Pending hours appear once they’re approved.</p>
              <Button className="mt-5" pending={issue.pending} onClick={async () => {
                const issued = await issue.run(undefined)
                if (!issued) return
                setCert(issued)
                setJustIssued(true)
              }}><Award aria-hidden /> Create certificate</Button>
            </>
          )}
        </Loader>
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
