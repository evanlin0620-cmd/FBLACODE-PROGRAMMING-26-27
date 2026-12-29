/**
 * The printable Community Service Certificate. Used by volunteers for themselves
 * and by admins (issue for a volunteer, or verify a code someone shows them).
 * It is an object, not a surface: paper and ink in both themes, so it prints as it looks.
 */
import type { Certificate } from '@shared/types'
import { BrandMark } from '@/components/brand-mark'
import { fmtDate, fmtHours } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

/**
 * The same paper before it exists: whose it is and the hours so far, with blanks where the shifts, code and seal go.
 * Never a certificate: a dashed edge, "Preview, not valid" in the date's place, no code, and it doesn't print.
 */
export function CertificateDraft({ name, organization, hours, children }: {
  name: string
  organization: string
  hours: number
  /** The button that creates the real one. */
  children: ReactNode
}): React.JSX.Element {
  return (
    <section
      aria-label="What your certificate will look like"
      // Fixed ink, like the certificate: the paper stays light in the dark theme, so the button on it can't follow the theme.
      className="mx-auto w-full max-w-[760px] rounded-xl bg-[#fbf8f1] p-2.5 text-[#1f1b16] [--primary-foreground:#ffffff] [--primary:#163a2a] [--ring:#163a2a] print:hidden"
    >
      <div className="rounded-lg border-2 border-dashed border-[#1f1b16]/25 px-12 pt-8 max-lg:px-10">
        <div className="flex items-start justify-between gap-6 text-sm">
          <div className="flex items-center gap-2.5">
            <BrandMark size={24} className="text-[#1f1b16]" stroke="#1d6a42" reversed={false} />
            <div className="min-w-0 leading-tight">
              <p className="font-medium [overflow-wrap:anywhere]">{organization}</p>
              <p className="text-xs text-[#5e554a]">via Turnout</p>
            </div>
          </div>
          <p className="shrink-0 font-semibold">Preview, not valid</p>
        </div>

        <div className="mt-10 text-center">
          <h2 className="font-serif text-2xl text-[#5e554a]">Community Service Certificate</h2>
          <p className="mt-6 text-sm text-[#5e554a]">Made out to</p>
          <p className="mt-1 font-serif text-4xl text-balance [overflow-wrap:anywhere]">{name}</p>
          <div className="mx-auto mt-4 h-px w-24 bg-[#1f1b16]/25" aria-hidden />
          <p className="mt-4 text-base text-[#3d362e]">
            <strong className="font-semibold text-[#1f1b16] tabular-nums">{fmtHours(hours)} {hours === 1 ? 'hour' : 'hours'}</strong> approved so far
          </p>
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-10 max-w-[52ch] text-sm text-[#5e554a]">
          Your certificate lists every shift with approved hours. Pending hours appear once they’re approved.
        </p>
        <div className="mt-2 divide-y divide-[#1f1b16]/15 border-b border-[#1f1b16]/15" aria-hidden>
          <div className="h-9" /><div className="h-9" /><div className="h-9" />
        </div>
        <div className="flex items-center justify-between gap-6 py-7 text-sm text-[#5e554a]">
          <p className="max-w-[36ch]">Creating it adds the date and a code that {organization} can confirm.</p>
          <span className="size-20 shrink-0 rounded-full border-2 border-dashed border-[#1f1b16]/25" aria-hidden />
        </div>
      </div>
    </section>
  )
}

export function CertificateView({ cert, className }: { cert: Certificate; className?: string }): React.JSX.Element {
  return (
    <article
      className={cn(
        'mx-auto max-w-[760px] rounded-xl bg-[#fbf8f1] p-2.5 text-[#1f1b16]',
        className
      )}
      aria-label="Community service certificate"
    >
      {/* A double rule, as on a printed certificate. */}
      <div className="rounded-lg border border-[#1f1b16]/12 p-1">
        <div className="relative rounded-md border border-[#1f1b16]/25">
          <div className="px-12 pt-8">
            <div className="flex items-start justify-between gap-6 text-sm">
              <div className="flex items-center gap-2.5">
                <BrandMark size={24} className="text-[#1f1b16]" stroke="#1d6a42" reversed={false} />
                <div className="leading-tight">
                  <p className="font-medium">{cert.organization}</p>
                  <p className="text-xs text-[#5e554a]">via Turnout</p>
                </div>
              </div>
              <div className="text-right leading-tight">
                <p className="text-xs text-[#5e554a]">Issued</p>
                <p className="font-medium tabular-nums">{fmtDate(cert.issuedAt)}</p>
              </div>
            </div>

            <div className="mt-10 text-center">
              <h2 className="font-serif text-2xl text-[#5e554a]">Community Service Certificate</h2>
              <p className="mt-6 text-sm text-[#5e554a]">This certifies that</p>
              <p className="mt-1 font-serif text-4xl text-balance">{cert.volunteerName}</p>
              <div className="mx-auto mt-4 h-px w-24 bg-[#1f1b16]/25" aria-hidden />
              <p className="mx-auto mt-4 max-w-[460px] text-base text-[#3d362e]">
                completed <strong className="font-semibold text-[#1f1b16] tabular-nums">{fmtHours(cert.totalHours)} hours</strong> of approved volunteer
                service with {cert.organization}.
              </p>
            </div>

            <table className="mt-8 w-full text-sm">
              <thead>
                <tr className="border-b border-[#1f1b16]/20 text-left text-[#5e554a]">
                  <th className="py-2 font-medium">Activity</th>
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
              <p className="text-xs text-[#5e554a]">Verification code</p>
              <p className="font-mono text-xl font-semibold tracking-[0.12em]">{cert.code}</p>
              <p className="text-xs text-[#5e554a]">Ask {cert.organization} to confirm this code.</p>
            </div>
            {/* The seal: the approved total inside the Turnout mark's green. */}
            <div className="grid size-24 shrink-0 place-content-center rounded-full border-2 border-[#1d6a42] text-center text-[#1d6a42] outline outline-1 outline-offset-[3px] outline-[#1d6a42]/40">
              <span className="text-2xl leading-none font-medium tabular-nums">{fmtHours(cert.totalHours)}</span>
              <span className="mt-0.5 text-2xs">hours served</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}
