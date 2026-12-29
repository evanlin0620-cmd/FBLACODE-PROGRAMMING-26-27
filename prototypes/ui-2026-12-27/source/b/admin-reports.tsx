import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Download, FileSpreadsheet, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/form'
import { CertificateView } from '@/components/certificate-view'
import { MonthBars } from '@/components/month-bars'
import { ShowMore } from '@/components/page'
import { Meter } from '@/components/status'
import { typeInk } from '@/lib/activity-style'
import { chunkCode, fmtCount, fmtDate, fmtDay, fmtHours, fmtMonthYear, today } from '@/lib/format'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { fold } from '@shared/fold'
import { ACTIVITY_TYPES, type ActivityType, type HoursReport, type ReportFilter, type ReportRow } from '@shared/types'
import { Desk, Empty, Item, Mark, Section } from './ui'

const volunteerLabel = (v: { fullName: string; email: string }) => v.fullName + ' (' + v.email + ')'

function VerifyCertificate() {
  const [code, setCode] = useState('')
  const verify = useMutation('certificates.verify')
  const navigate = useNavigate()
  return <Section title="Verify a certificate">
    <p className="wb-copy mb-3">Enter the code printed on the certificate.</p>
    <form className="wb-form" noValidate onSubmit={async e => {
      e.preventDefault()
      const cert = await verify.run(code)
      if (cert) navigate('/admin/certificates/' + cert.code)
    }}>
      <FormField label="Code" error={verify.fieldErrors._}>{p =>
        <input {...p} className="wb-field font-mono uppercase" placeholder="ABCD-2345" maxLength={9} value={code} onChange={e => {
          setCode(chunkCode(e.target.value))
          verify.clearField('_')
        }} />
      }</FormField>
      <Button className="wb-btn wb-primary justify-self-start" type="submit" pending={verify.pending}><ShieldCheck size={15} />Verify</Button>
    </form>
  </Section>
}

function Breakdown({ report }: { report: HoursReport }) {
  return <>
    <Section title="Hours by month"><MonthBars months={report.byMonth} /></Section>
    <Section title="Hours by activity type">
      <ul className="space-y-2.5">{report.byType.map(t => <li key={t.type} className="wb-line break-inside-avoid">
        <span className="print:hidden"><Mark type={t.type} /></span>
        <div className="min-w-0 flex-1">
          <div className="wb-line justify-between gap-2">
            <span>{t.type}</span>
            <span className="wb-caption shrink-0 tabular-nums">{fmtHours(t.hours)} h, {Math.round(t.hours / report.totalHours * 100)}%</span>
          </div>
          <Meter value={t.hours} max={report.totalHours} color={typeInk(t.type)} label={t.type + ' share of hours'} />
        </div>
      </li>)}</ul>
    </Section>
  </>
}

function Ledger({ rows, limit }: { rows: ReportRow[]; limit: number }) {
  const months = useMemo(() => {
    const groups = new Map<string, { hours: number; rows: ReportRow[] }>()
    for (const row of rows) {
      const month = row.date.slice(0, 7)
      const group = groups.get(month) ?? { hours: 0, rows: [] }
      group.rows.push(row)
      group.hours += row.hours
      groups.set(month, group)
    }
    return [...groups].map(([month, group]) => ({ month, ...group }))
  }, [rows])
  let remaining = limit
  return <table className="w-full table-fixed text-left tabular-nums">
    <colgroup><col /><col className="w-[23%]" /><col className="w-[87px]" /><col className="w-[75px]" /></colgroup>
    <thead className="sticky top-0 z-10 bg-[var(--wb-detail)] text-muted-foreground print:static">
      <tr className="border-y text-[12px]">
        <th scope="col" className="py-2.5 pl-[var(--wb-pad)] font-medium">Activity</th>
        <th scope="col" className="px-2 font-medium">Volunteer</th>
        <th scope="col" className="px-2 font-medium">Date</th>
        <th scope="col" className="pr-[var(--wb-pad)] text-right font-medium">Hours</th>
      </tr>
    </thead>
    {months.map(group => {
      if (remaining <= 0) return null
      const shown = group.rows.slice(0, remaining)
      remaining -= shown.length
      return <tbody key={group.month}>
        <tr className="border-b bg-[var(--wb-detail)] print:break-after-avoid">
          <th colSpan={4} scope="rowgroup" className="px-[var(--wb-pad)] py-2 text-[13px] font-semibold">
            {fmtMonthYear(group.month)} <span className="wb-caption ml-2">{fmtCount(group.rows.length)} {group.rows.length === 1 ? 'entry' : 'entries'}, {fmtHours(group.hours)} h</span>
          </th>
        </tr>
        {shown.map((r, i) => <tr key={i} className="border-b print:break-inside-avoid">
          <td className="py-2 pl-[var(--wb-pad)]">
            <span className="print:hidden"><Item title={r.activityTitle} sub={r.activityType}><Mark type={r.activityType} /></Item></span>
            <span className="hidden print:inline">{r.activityTitle}, {r.activityType}</span>
          </td>
          <td className="truncate px-2 print:whitespace-normal" title={r.volunteerName}>{r.volunteerName}</td>
          <td className="wb-caption px-2">{fmtDay(r.date)}</td>
          <td className="pr-[var(--wb-pad)] text-right font-medium">{fmtHours(r.hours)}</td>
        </tr>)}
      </tbody>
    })}
  </table>
}

export function Reports() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState(today())
  const [type, setType] = useState('')
  const [who, setWho] = useState('')
  const [verify, setVerify] = useState(false)
  const volunteers = useQuery('volunteers.search', {})
  const matches = useMemo(() => {
    const typed = fold(who.trim())
    return typed ? (volunteers.data ?? []).filter(v =>
      [volunteerLabel(v), v.fullName, v.email].some(text => fold(text) === typed)) : []
  }, [volunteers.data, who])
  const volunteerId = matches.length === 1 ? matches[0]?.userId : undefined
  const filter: ReportFilter = { from: from || undefined, to: to || undefined, type: (type || undefined) as ActivityType | undefined, volunteerId }
  const { org } = useSession()
  const report = useQuery('reports.hours', filter)
  const csv = useMutation('reports.exportCsv')
  const pdf = useMutation('reports.savePdf')
  const entries = useShowMore(report.data?.rows, filter)
  const invalidVolunteer = !!who.trim() && volunteerId === undefined
  const rangeError = report.error?.fields?.to
  const ready = !invalidVolunteer && !report.error && !!report.data && JSON.stringify(report.data.filter) === JSON.stringify(filter)
  const data = ready ? report.data : undefined
  const unfiltered = !from && to === today() && !type && !who.trim()
  const person = volunteers.data?.find(v => v.userId === volunteerId)

  return <div className="h-full print:block print:h-auto [&_.wb-desk]:print:block! [&_.wb-desk]:print:h-auto! [&_.wb-left]:print:block! [&_.wb-heading]:print:hidden! [&_.wb-detail]:print:hidden! [&_.wb-scroll]:print:overflow-visible! [&_.wb-scroll]:print:[scrollbar-gutter:auto]!">
    <Desk title="Reports" actions={<div className="wb-line" data-print-hide>
      <Button className="wb-btn disabled:opacity-55" variant="outline" disabled={!data} pending={csv.pending} onClick={async () => {
        if (!data) return
        const result = await csv.run(data.filter)
        if (result?.saved) toast.success('CSV saved.', { description: result.path })
      }}><FileSpreadsheet size={15} />Export CSV</Button>
      <Button className="wb-btn wb-primary disabled:opacity-55" disabled={!data} pending={pdf.pending} onClick={async () => {
        flushSync(entries.showAll)
        const result = await pdf.run({ suggestedName: 'hours-report-' + today() })
        if (result?.saved) toast.success('PDF saved.', { description: result.path })
      }}><Download size={15} />Save as PDF</Button>
    </div>} detail={<>
      <div className="wb-actions" aria-label="Report tools">
        <button className="wb-btn" aria-pressed={!verify} onClick={() => setVerify(false)}>Breakdown</button>
        <button className="wb-btn" aria-pressed={verify} onClick={() => setVerify(true)}>Verify certificate</button>
      </div>
      <div hidden={!verify}><VerifyCertificate /></div>
      {!verify && (data?.rows.length ? <Breakdown report={data} /> : <Empty>
        {data ? 'No approved hours to summarize.' : 'Choose valid filters to see a breakdown.'}
      </Empty>)}
    </>}>
      <div className="wb-form px-[var(--wb-pad)] pb-4" data-print-hide>
        <div className="grid grid-cols-[140px_140px_minmax(0,.85fr)_minmax(0,1fr)] gap-2">
          <FormField label="From">{p => <input {...p} className="wb-field min-w-0" type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} />}</FormField>
          <FormField label="To" error={rangeError}>{p => <input {...p} className="wb-field min-w-0" type="date" value={to} onChange={e => setTo(e.target.value)} />}</FormField>
          <FormField label="Activity type">{p =>
            <select {...p} className="wb-field min-w-0" value={type} onChange={e => setType(e.target.value)}>
              <option value="">All types</option>{ACTIVITY_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          }</FormField>
          <FormField label="Volunteer" error={invalidVolunteer
            ? matches.length > 1 ? 'More than one volunteer has that name. Pick a suggestion.' : 'Pick a volunteer from the suggestions.' : undefined}>{p =>
            <><input {...p} className="wb-field min-w-0" list="wb-report-volunteers" placeholder="All volunteers" autoComplete="off" value={who} onChange={e => setWho(e.target.value)} />
              <datalist id="wb-report-volunteers">{volunteers.data?.map(v => <option key={v.userId} value={volunteerLabel(v)} />)}</datalist></>
          }</FormField>
        </div>
      </div>
      {data && <dl className="grid grid-cols-3 border-t px-[var(--wb-pad)] py-3 tabular-nums" data-print-hide>
        <div><dt className="wb-caption">Approved hours</dt><dd className="wb-number">{fmtHours(data.totalHours)}</dd></div>
        <div><dt className="wb-caption">Volunteers</dt><dd className="wb-number">{fmtCount(data.volunteerCount)}</dd></div>
        <div><dt className="wb-caption">Entries</dt><dd className="wb-number">{fmtCount(data.rows.length)}</dd></div>
      </dl>}
      <div className="wb-scroll print:pb-0!">
        {data && <div className="hidden print:block">
          <h1 className="text-2xl font-medium">Volunteer hours report</h1>
          <p>{org}, {data.filter.from ? fmtDate(data.filter.from) : 'All time'} to {data.filter.to ? fmtDate(data.filter.to) : 'today'}
            {data.filter.type && ', ' + data.filter.type + ' only'}</p>
          {person && <p>Volunteer: {person.fullName}</p>}
          <p>{fmtHours(data.totalHours)} approved hours, {fmtCount(data.volunteerCount)} volunteers, {fmtCount(data.rows.length)} entries</p>
          {!!data.rows.length && <Breakdown report={data} />}
        </div>}
        {data?.rows.length ? <>
          <Ledger rows={data.rows} limit={entries.shown.length} />
          <ShowMore page={entries} noun="entries" />
        </> : <Empty>{invalidVolunteer ? 'Choose a volunteer or clear the field to include everyone.' : report.error?.message
          ?? (data ? unfiltered ? 'No approved hours yet.' : 'No approved hours match these filters.' : 'Updating report…')}</Empty>}
      </div>
    </Desk>
  </div>
}

/** /admin/certificates/:code, opened by issuing one from a volunteer's record or by checking a code in Reports. */
export function IssuedCertificate() {
  const code = useParams().code ?? ''
  // Keyed: a query keeps its last answer while the next one loads, and one code must never vouch for another.
  return <CertificateRecord key={code} code={code} />
}

function CertificateRecord({ code }: { code: string }) {
  const q = useQuery('certificates.verify', code)
  const issuedTo = (useLocation().state as { volunteerId?: number } | null)?.volunteerId
  const pdf = useMutation('reports.savePdf')
  const cert = q.error ? undefined : q.data
  return <Desk title={issuedTo ? 'Certificate issued' : 'Verify a certificate'}
    actions={<Link className="wb-btn" to={issuedTo ? '/admin/volunteers/' + issuedTo : '/admin/reports'}><ArrowLeft size={15} />{issuedTo ? 'Volunteer record' : 'Reports'}</Link>}
    detail={cert ? <>
      <p className="wb-line wb-good"><ShieldCheck size={17} />{issuedTo ? 'Saved in our records' : 'Valid. It matches our records.'}</p>
      <h2>{cert.volunteerName}</h2>
      <p className="wb-number">{fmtHours(cert.totalHours)} <small>approved hours</small></p>
      <p className="wb-caption mt-2">Issued {fmtDate(cert.issuedAt)}</p>
      <Button className="wb-btn wb-primary mt-5" pending={pdf.pending} onClick={async () => {
        const r = await pdf.run({ suggestedName: 'certificate-' + code })
        if (r?.saved) toast.success('Certificate saved as a PDF.')
      }}><Download size={15} />Save as PDF</Button>
      <Section title="Verification code"><p className="font-mono text-lg font-semibold tracking-widest">{cert.code}</p>
        <p className="wb-caption mt-1">Reports can check it any time.</p></Section>
    </> : <Empty>{q.error ? 'Nothing to show for this code.' : 'Checking…'}</Empty>}>
    <div className="wb-scroll wb-cert px-[var(--wb-pad)] pb-8">{cert ? <CertificateView cert={cert} className="ink" /> : <Empty>{q.error?.message ?? 'Loading…'}</Empty>}</div>
  </Desk>
}
