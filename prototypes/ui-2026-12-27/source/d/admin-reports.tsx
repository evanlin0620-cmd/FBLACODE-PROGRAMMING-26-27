// PROTOTYPE variant D: the hours report (a sentence to filter it, the total as its title) and certificates.
import { memo, useId, useMemo, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { CertificateView } from '@/components/certificate-view'
import { FormField } from '@/components/form'
import { MonthBars } from '@/components/month-bars'
import { Loader, ShowMore } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { chunkCode, fmtCount, fmtDate, fmtDay, fmtHours, fmtMonthYear, hoursText, today } from '@/lib/format'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fold } from '@shared/fold'
import { ACTIVITY_TYPES, type ActivityType, type ReportFilter, type ReportRow } from '@shared/types'
import { Blank, Page, Quiet, room } from './shared'

const volunteerLabel = (v: { fullName: string; email: string }): string => `${v.fullName} (${v.email})`

/** Every approved entry, a table body per month with its total. Memo: thousands of rows. */
const Entries = memo(function Entries({ rows, limit }: { rows: ReportRow[]; limit: number }): React.JSX.Element {
  const months = new Map<string, ReportRow[]>()
  for (const r of rows) {
    const key = r.date.slice(0, 7)
    const list = months.get(key)
    if (list) list.push(r)
    else months.set(key, [r])
  }
  let left = limit
  return (
    <table className="w-full text-base">
      <thead>
        <tr className="border-b text-left text-sm text-text-2">
          <th className="py-2 pr-4 font-normal">Date</th>
          <th className="py-2 pr-4 font-normal">Volunteer</th>
          <th className="py-2 pr-4 font-normal">Shift</th>
          <th className="py-2 pr-4 font-normal">Kind of work</th>
          <th className="py-2 text-right font-normal">Hours</th>
        </tr>
      </thead>
      {[...months].map(([key, list]) => {
        const drawn = list.slice(0, Math.max(0, left))
        left -= list.length
        if (drawn.length === 0) return null
        return (
          <tbody key={key}>
            <tr className="border-b">
              <th colSpan={4} scope="colgroup" className="pt-6 pb-2 text-left text-lg font-medium">
                {fmtMonthYear(key)}
              </th>
              <td className="pt-6 pb-2 text-right text-lg font-medium tabular-nums">{fmtHours(list.reduce((t, r) => t + r.hours, 0))}</td>
            </tr>
            {drawn.map((r, i) => (
              <tr key={i} className="border-b align-top print:break-inside-avoid">
                <td className="py-2.5 pr-4 whitespace-nowrap text-text-2">{fmtDay(r.date)}</td>
                <td className="py-2.5 pr-4">{r.volunteerName}</td>
                <td className="py-2.5 pr-4">{r.activityTitle}</td>
                <td className="py-2.5 pr-4 text-text-2">{r.activityType}</td>
                <td className="py-2.5 text-right tabular-nums">{fmtHours(r.hours)}</td>
              </tr>
            ))}
          </tbody>
        )
      })}
    </table>
  )
})

function CheckCertificate(): React.JSX.Element {
  const [code, setCode] = useState('')
  const verify = useMutation('certificates.verify')
  const navigate = useNavigate()
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const c = await verify.run(code)
    if (c) navigate(`/admin/certificates/${c.code}`)
  }
  return (
    <section className="mt-14 max-w-xl" data-print-hide>
      <h2 className="text-2xl font-medium">Check a certificate</h2>
      <p className="mt-1 mb-4 text-base text-text-2">Type the code printed on it.</p>
      <form onSubmit={submit} noValidate>
        <FormField label="Code" error={verify.fieldErrors._}>
          {(p) => (
            <div className="flex items-center gap-2">
              <Input
                {...p}
                className="w-56 font-mono uppercase"
                placeholder="ABCD-2345"
                maxLength={9}
                value={code}
                onChange={(e) => {
                  setCode(chunkCode(e.target.value))
                  verify.clearField('_')
                }}
              />
              <Button type="submit" size="lg" variant="outline" pending={verify.pending}>
                Check it
              </Button>
            </div>
          )}
        </FormField>
      </form>
    </section>
  )
}

export function Reports(): React.JSX.Element {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState(today())
  const [type, setType] = useState('any')
  const [who, setWho] = useState('')
  const errorId = useId()
  const volunteers = useQuery('volunteers.search', {})
  // A suggestion, or a name or email typed by hand. A name two people share picks nobody.
  const matches = useMemo(() => {
    const typed = fold(who.trim())
    if (!typed) return []
    return (volunteers.data ?? []).filter((v) => [volunteerLabel(v), v.fullName, v.email].some((t) => fold(t) === typed))
  }, [volunteers.data, who])
  const volunteerId = matches.length === 1 ? matches[0]!.userId : undefined
  const filter: ReportFilter = {
    from: from || undefined,
    to: to || undefined,
    type: type === 'any' ? undefined : (type as ActivityType),
    volunteerId
  }
  const { org } = useSession()
  const report = useQuery('reports.hours', filter)
  const csv = useMutation('reports.exportCsv')
  const pdf = useMutation('reports.savePdf')
  const entries = useShowMore(report.data?.rows, filter)
  const rangeError = report.error?.fields?.to
  // A typed name with no id would quietly widen the query to everyone.
  const invalidVolunteer = who.trim() !== '' && volunteerId === undefined
  const volunteerError = matches.length > 1 ? `${matches.length} volunteers have this name. Pick one from the suggestions.` : invalidVolunteer ? 'Pick a name from the suggestions.' : undefined
  const unfiltered = !from && to === today() && type === 'any' && !who.trim()
  // Exports belong to a result: this filter's, valid, loaded without error.
  const ready = !invalidVolunteer && !report.error && report.data !== undefined && JSON.stringify(report.data.filter) === JSON.stringify(filter)
  const updating = !invalidVolunteer && !report.error && report.data !== undefined && !ready

  const r = invalidVolunteer || rangeError ? undefined : report.data
  const person = volunteers.data?.find((v) => v.userId === r?.filter.volunteerId)?.fullName
  const title = invalidVolunteer
    ? 'Whose hours?'
    : !r
      ? 'Hours report'
      : r.rows.length === 0
        ? unfiltered
          ? 'No approved hours yet.'
          : 'No approved hours match.'
        : `${person ?? `${fmtCount(r.volunteerCount)} ${r.volunteerCount === 1 ? 'volunteer' : 'volunteers'}`} gave ${hoursText(r.totalHours)}.`

  return (
    <Page
      title={title}
      lead={r && r.rows.length > 0 ? `${fmtCount(r.rows.length)} approved ${r.rows.length === 1 ? 'entry' : 'entries'}. Hours still waiting aren’t counted.` : 'Only approved hours are counted.'}
      action={
        <div className="flex items-center gap-2" data-print-hide>
          <Quiet
            disabled={!ready}
            pending={csv.pending}
            onClick={async () => {
              const out = await csv.run(report.data!.filter)
              if (out?.saved) toast.success('CSV saved.', { description: out.path })
            }}
          >
            Export CSV
          </Quiet>
          <Button
            size="lg"
            disabled={!ready}
            pending={pdf.pending}
            onClick={async () => {
              flushSync(entries.showAll) // the PDF is this page, so it must hold every entry
              const out = await pdf.run({ suggestedName: `hours-report-${today()}` })
              if (out?.saved) toast.success('PDF saved.', { description: out.path })
            }}
          >
            Save as PDF
          </Button>
        </div>
      }
    >
      <div className="-mt-3" data-print-hide role="search">
        <p className="d-lead max-w-[44em] leading-[3.2]! [&_.d-blank]:leading-normal!">
          Count <Blank label="Kind of work" value={type} onChange={setType} options={[['any', 'any kind of work'], ...ACTIVITY_TYPES.map((t): [string, string] => [t, t])]} /> by{' '}
          <Input
            aria-label="Volunteer"
            aria-invalid={!!volunteerError}
            aria-describedby={volunteerError ? errorId : undefined}
            list="d-report-volunteers"
            placeholder="all volunteers"
            autoComplete="off"
            className="mx-1 inline-block w-56 align-middle"
            value={who}
            onChange={(e) => setWho(e.target.value)}
          />{' '}
          <span className="inline-block whitespace-nowrap">
          from <Input aria-label="From date" type="date" className="mx-1 inline-block w-44 align-middle" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /> to{' '}
          <Input aria-label="To date" aria-invalid={!!rangeError} aria-describedby={rangeError ? errorId : undefined} type="date" className="mx-1 inline-block w-44 align-middle" value={to} onChange={(e) => setTo(e.target.value)} />
          </span>
        </p>
        <datalist id="d-report-volunteers">
          {volunteers.data?.map((v) => (
            <option key={v.userId} value={volunteerLabel(v)} />
          ))}
        </datalist>
        <p id={errorId} role="alert" className="text-base text-destructive">
          {volunteerError ?? rangeError}
        </p>
        <p role="status" className="h-5 text-sm text-text-2">
          {updating ? 'Updating the report…' : ''}
        </p>
      </div>

      {!invalidVolunteer && !rangeError && (
        <Loader query={report} skeleton="table">
          {(r) => (
            <div aria-busy={updating}>
              <p className="hidden text-base print:block">
                Volunteer hours report, {org}, {r.filter.from ? fmtDate(r.filter.from) : 'all time'} to {r.filter.to ? fmtDate(r.filter.to) : 'today'}
                {r.filter.type ? `, ${r.filter.type}` : ''}
                {person ? `, ${person}` : ''}
              </p>
              {r.rows.length === 0 ? (
                <p className="d-lead">{unfiltered ? 'Once you approve a volunteer’s hours, they show up here.' : 'Widen the dates or change a word in the sentence.'}</p>
              ) : (
                <>
                  <section className="mt-4 grid grid-cols-1 gap-x-16 gap-y-12 min-[1100px]:grid-cols-2">
                    <div>
                      <h2 className="mb-4 text-2xl font-medium">By month</h2>
                      <div className="flex h-64 flex-col">
                        <MonthBars months={r.byMonth} />
                      </div>
                    </div>
                    <div>
                      <h2 className="mb-3 text-2xl font-medium">By kind of work</h2>
                      <ul className="divide-y border-y">
                        {r.byType.map((t) => (
                          <li key={t.type} style={room(t.type)} className="d-room flex break-inside-avoid items-center gap-4 bg-transparent! py-2">
                            <span className="min-w-0 flex-1 text-lg font-medium">{t.type}</span>
                            <span className="h-3 w-32 shrink-0 overflow-hidden rounded-full bg-current/15" aria-hidden>
                              <span className="block h-full rounded-full bg-current" style={{ width: `${(t.hours / r.totalHours) * 100}%` }} />
                            </span>
                            <span className="w-32 shrink-0 text-right text-base tabular-nums">
                              {fmtHours(t.hours)} h, {Math.round((t.hours / r.totalHours) * 100)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                  <section className="mt-14">
                    <h2 className="text-2xl font-medium">Every entry</h2>
                    <Entries rows={r.rows} limit={entries.shown.length} />
                    <ShowMore page={entries} noun="entries" />
                  </section>
                </>
              )}
            </div>
          )}
        </Loader>
      )}
      <CheckCertificate />
    </Page>
  )
}

/** A certificate checked by its code, or one just issued from a volunteer's record. */
export function VerifiedCertificate(): React.JSX.Element {
  const code = useParams().code ?? ''
  const q = useQuery('certificates.verify', code)
  const issuedTo = (useLocation().state as { volunteerId?: number } | null)?.volunteerId
  const pdf = useMutation('reports.savePdf')
  return (
    <Page
      title={issuedTo ? 'Certificate issued.' : q.data ? 'This certificate is valid.' : 'Certificate'}
      lead={issuedTo ? `Its code is ${code}. You can check it on Reports any time.` : q.data ? `Code ${code} matches our records.` : undefined}
      action={
        <div className="flex items-center gap-2" data-print-hide>
          <Quiet asChild>
            <Link to={issuedTo ? `/admin/volunteers/${issuedTo}` : '/admin/reports'}>
              <ArrowLeft aria-hidden /> {issuedTo ? 'Volunteer' : 'Reports'}
            </Link>
          </Quiet>
          <Button
            size="lg"
            disabled={!q.data}
            pending={pdf.pending}
            onClick={async () => {
              const out = await pdf.run({ suggestedName: `certificate-${code}` })
              if (out?.saved) toast.success('Certificate saved as a PDF.')
            }}
          >
            Save as PDF
          </Button>
        </div>
      }
    >
      <Loader query={q} skeleton="form">
        {(c) => <CertificateView cert={c} className="mx-0" />}
      </Loader>
    </Page>
  )
}
