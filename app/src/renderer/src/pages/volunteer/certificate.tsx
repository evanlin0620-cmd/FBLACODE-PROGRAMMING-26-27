/** The volunteer’s certificate: a draft of the paper, then the real one printed over it once it’s created. */
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Award, Download } from 'lucide-react'
import { toast } from 'sonner'
import { CertificateDraft, CertificateView } from '@/components/certificate-view'
import { Loader } from '@/components/page'
import { Button } from '@/components/ui/button'
import { useKeepFocus, useMutation, useQuery } from '@/lib/hooks'
import { useSession, useUser } from '@/lib/session'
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
  // The button goes with the draft: focus moves to the page's heading.
  useKeepFocus(paper, issue.pending, () => paper.current?.querySelector<HTMLElement>('button:not([inert] *)') ?? document.querySelector<HTMLElement>('#main h1'))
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
      <div ref={paper} className="grid max-w-[760px] grid-cols-1 items-start *:[grid-area:1/1] print:mx-auto print:block">
        {(!cert || printing) && (
          <div inert={cert !== null} className="print:hidden">
            <Loader query={hours} skeleton="form">
              {() => (
                <CertificateDraft name={user.fullName} organization={org} hours={approved ?? 0}>
                  {!approved ? (
                    <>
                      <p className="mb-4 text-sm">You can create it once a coordinator approves your first hours.</p>
                      <Button asChild><Link to="/hours">Log hours</Link></Button>
                    </>
                  ) : <Button pending={issue.pending} onClick={async () => {
                    const issued = await issue.run(undefined)
                    if (!issued) return
                    setCert(issued)
                    setPrinting(!matchMedia('(prefers-reduced-motion: reduce)').matches)
                  }}><Award aria-hidden /> Create certificate</Button>}
                </CertificateDraft>
              )}
            </Loader>
          </div>
        )}
        {cert && (
          // The page's one celebration: it prints top to bottom over its draft the moment it's created.
          <div
            className={printing ? 'wipe animate-reveal overflow-clip print:animate-none' : undefined}
            onAnimationEnd={(e) => e.target === e.currentTarget && setPrinting(false)}
          >
            <CertificateView cert={cert} className={printing ? 'ink' : undefined} />
          </div>
        )}
      </div>
    </Page>
  )
}
