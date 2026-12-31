/** The volunteer’s certificate: a preview of the paper, then the real one printed over it once it’s created. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Award, Download } from 'lucide-react'
import { toast } from 'sonner'
import { CertificateView } from '@/components/certificate-view'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { useKeepFocus, useMutation, useQuery } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
import { hoursText } from '@/lib/format'
import type { Certificate } from '@shared/types'
import { Masthead, Page } from '@/components/kit'

export function CertificatePage(): React.JSX.Element {
  const hours = useQuery('hours.mine')
  const issue = useMutation('certificates.issue')
  const save = useMutation('reports.savePdf')
  const [cert, setCert] = useState<Certificate | null>(null)
  const [printing, setPrinting] = useState(false)
  const user = useUser()
  const { org } = useSession()
  const paper = useRef<HTMLDivElement>(null)
  // The button goes once it's created: focus moves to the page's heading.
  useKeepFocus(paper, issue.pending, () => paper.current?.querySelector<HTMLElement>('button:not([inert] *)') ?? document.querySelector<HTMLElement>('#main h1'))

  // The same rows, in the same order, as the certificate will list.
  const approved = (hours.data ?? [])
    .filter((h) => h.status === 'approved')
    .map((h) => ({ title: h.activityTitle, date: h.date, hours: h.hours }))
    .reverse()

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
      {/* The controls sit outside the paper, so what's on the paper is what prints. */}
      <div ref={paper} className="max-w-[760px] print:mx-auto">
        {cert ? (
          <p role="status" className="mb-4 text-sm text-text-2 print:hidden">Your certificate is ready. Save as PDF keeps a copy.</p>
        ) : (
          <Loader query={hours} skeleton="form">
            {(logs) => {
              const total = (s: 'approved' | 'pending'): number => logs.reduce((sum, h) => sum + (h.status === s ? h.hours : 0), 0)
              const pending = total('pending')
              if (!total('approved')) return (
                <div className="max-w-[60ch] space-y-3 print:hidden">
                  <h2 className="type-section">Not ready yet</h2>
                  <p>You need at least one approved hour, and you have none so far.</p>
                  <p className="text-text-2">
                    {pending > 0
                      ? `${hoursText(pending)} waiting for a coordinator. You can create it once they’re approved.`
                      : 'Log your hours after a shift. A coordinator then approves them.'}
                  </p>
                  <Button asChild><Link to="/hours">Log hours</Link></Button>
                </div>
              )
              return (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                  <p className="max-w-[52ch] text-sm text-text-2">
                    This is a preview. Creating it adds the date and a code that {org} can confirm.
                    {pending > 0 && ` ${hoursText(pending)} still waiting for approval, so not on it yet.`}
                  </p>
                  <Button pending={issue.pending} onClick={async () => {
                    const issued = await issue.run(undefined)
                    if (!issued) return
                    setCert(issued)
                    setPrinting(!matchMedia('(prefers-reduced-motion: reduce)').matches)
                  }}><Award aria-hidden /> Create certificate</Button>
                </div>
              )
            }}
          </Loader>
        )}
        <div className="grid grid-cols-1 items-start *:[grid-area:1/1] print:block">
          {(!cert || printing) && approved.length > 0 && (
            <div inert={cert !== null} className="print:hidden">
              <CertificateView cert={{
                volunteerName: user.fullName,
                organization: org,
                totalHours: approved.reduce((sum, a) => sum + a.hours, 0),
                activities: approved
              }} />
            </div>
          )}
          {cert && (
            // The page's one celebration: it prints top to bottom over its preview the moment it's created.
            <div
              className={printing ? 'wipe animate-reveal overflow-clip print:animate-none' : undefined}
              onAnimationEnd={(e) => e.target === e.currentTarget && setPrinting(false)}
            >
              <CertificateView cert={cert} className={printing ? 'ink' : undefined} />
            </div>
          )}
        </div>
      </div>
    </Page>
  )
}
