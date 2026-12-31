/**
 * The printable Community Service Certificate. Used by volunteers for themselves
 * and by admins (issue for a volunteer, or verify a code someone shows them).
 * It is an object, not a surface: paper and ink in both themes, so it prints as it looks.
 */
import type { Certificate } from '@shared/types'
import { BrandMark } from '@/components/brand-mark'
import { fmtDate, fmtHours, hoursText } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Without a code it is the preview of the paper: what will print, never a certificate. A dashed edge,
 * "Preview, not valid" in the date's place, no verification code, and it doesn't print.
 */
export function CertificateView({ cert, className }: {
  cert: Omit<Certificate, 'code' | 'issuedAt'> & Partial<Pick<Certificate, 'code' | 'issuedAt'>>
  className?: string
}): React.JSX.Element {
  const draft = !cert.code
  return (
    <article
      className={cn(
        'mx-auto max-w-[760px] rounded-xl bg-[#fbf8f1] p-2.5 text-[#1f1b16]',
        draft && 'print:hidden',
        className
      )}
      aria-label={draft ? 'What your certificate will look like' : 'Community service certificate'}
    >
      {/* A double rule, as on a printed certificate. */}
      <div className="rounded-lg border border-[#1f1b16]/12 p-1">
        <div className={cn('relative rounded-md border border-[#1f1b16]/25', draft && 'border-2 border-dashed')}>
          <div className="px-12 pt-8">
            <div className="flex items-start justify-between gap-6 text-sm">
              <div className="flex items-center gap-2.5">
                <BrandMark size={24} className="text-[#1f1b16]" stroke="#1d6a42" reversed={false} />
                <div className="leading-tight">
                  <p className="font-medium">{cert.organization}</p>
                  <p className="text-xs text-[#5e554a]">via Turnout</p>
                </div>
              </div>
              {cert.issuedAt ? (
                <div className="text-right leading-tight">
                  <p className="text-xs text-[#5e554a]">Issued</p>
                  <p className="font-medium tabular-nums">{fmtDate(cert.issuedAt)}</p>
                </div>
              ) : <p className="shrink-0 font-semibold">Preview, not valid</p>}
            </div>

            <div className="mt-10 text-center">
              <h2 className="font-serif text-2xl text-[#5e554a]">Community Service Certificate</h2>
              <p className="mt-6 text-sm text-[#5e554a]">This certifies that</p>
              <p className="mt-1 font-serif text-4xl text-balance">{cert.volunteerName}</p>
              <div className="mx-auto mt-4 h-px w-24 bg-[#1f1b16]/25" aria-hidden />
              <p className="mx-auto mt-4 max-w-[460px] text-base text-[#3d362e]">
                completed <strong className="font-semibold text-[#1f1b16] tabular-nums">{hoursText(cert.totalHours)}</strong> of approved volunteer
                service with {cert.organization}.
              </p>
            </div>

            <table className="mt-8 w-full text-sm">
              <thead>
                <tr className="border-b border-[#1f1b16]/20 text-left text-[#5e554a]">
                  <th className="py-2 font-medium">Shift</th>
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 text-right font-medium">Hours</th>
                </tr>
              </thead>
              <tbody>
                {cert.activities.map((a, i) => (
                  <tr key={i} className="border-b border-[#1f1b16]/10">
                    <td className="py-2">{a.title}</td>
                    <td className="py-2 text-[#5e554a] tabular-nums">{fmtDate(a.date)}</td>
                    <td className="py-2 text-right tabular-nums">{fmtHours(a.hours)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-3 font-semibold" colSpan={2}>
                    Total
                  </td>
                  <td className="pt-3 text-right font-semibold tabular-nums">{fmtHours(cert.totalHours)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Filled in by hand after printing: many schools and courts want a person to call, not only a code. */}
          <div className="mt-14 grid grid-cols-[1.6fr_1fr] gap-8 px-12 text-xs text-[#5e554a] print:break-inside-avoid">
            <p className="border-t border-[#1f1b16]/40 pt-1.5">Coordinator’s signature</p>
            <p className="border-t border-[#1f1b16]/40 pt-1.5">Phone or email</p>
          </div>

          {/* The verification stub: a perforated strip anyone can read the code from. */}
          <div className="relative mt-8 flex items-center justify-between gap-6 border-t border-dashed border-[#1f1b16]/30 px-12 py-5 text-sm">
            {/* Notches centred on the paper's edge (16px outside this frame), punched in the page colour. */}
            <span className="absolute -top-2 -left-6 size-4 rounded-full bg-background print:bg-white" aria-hidden />
            <span className="absolute -top-2 -right-6 size-4 rounded-full bg-background print:bg-white" aria-hidden />
            <div>
              {cert.code && (
                <>
                  <p className="text-xs text-[#5e554a]">Verification code</p>
                  <p className="font-mono text-xl font-semibold tracking-[0.12em]">{cert.code}</p>
                  <p className="text-xs text-[#5e554a]">Ask {cert.organization} to confirm this code.</p>
                </>
              )}
            </div>
            {/* The seal: the approved total inside the Turnout mark's green. */}
            <div className="grid size-24 shrink-0 place-content-center rounded-full border-2 border-[#1d6a42] text-center text-[#1d6a42] outline outline-1 outline-offset-[3px] outline-[#1d6a42]/40">
              <span className="text-2xl leading-none font-medium tabular-nums">{fmtHours(cert.totalHours)}</span>
              <span className="mt-0.5 text-2xs">{cert.totalHours === 1 ? 'hour' : 'hours'} served</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}
