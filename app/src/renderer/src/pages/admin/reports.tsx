/** Reports: filters, the approved total by month and type, every entry, and checking a certificate’s code. */
import { memo, useEffect, useMemo, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Download, FileSpreadsheet, FileText, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { MonthBars } from '@/components/month-bars'
import { FormField } from '@/components/form'
import { CertificateView } from '@/components/certificate-view'
import { CountUp } from '@/components/count-up'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { step } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { chunkCode, fmtCount, fmtDate, fmtDay, fmtHours, fmtMonthYear, hoursText, today } from '@/lib/format'
import { fold } from '@shared/fold'
import { ACTIVITY_TYPES, type ActivityType, type ReportFilter, type ReportRow } from '@shared/types'
import { Masthead, Page, Section, Panel, groupBy } from '@/components/kit'

// ---------- Reports ----------

/** How a volunteer reads in the filter's suggestions. */
const volunteerLabel = (v: { fullName: string; email: string }): string => `${v.fullName} (${v.email})`

/** Every approved entry, under its month's total. Memo: thousands of rows shouldn't redraw on a toast. */
const Entries = memo(function Entries({ rows, limit }: { rows: ReportRow[]; limit: number }): React.JSX.Element {
  // Month totals come from every row; only the rows drawn stop at the limit (Save as PDF lifts it).
  const months = groupBy(rows, (r) => r.date.slice(0, 7))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-5">Date</TableHead>
          <TableHead>Volunteer</TableHead>
          <TableHead>Shift</TableHead>
          <TableHead className="max-md:hidden print:table-cell">Type</TableHead>
          <TableHead className="pr-5 text-right">Hours</TableHead>
        </TableRow>
      </TableHeader>
      {months.map(([ym, all], i) => {
        const before = months.slice(0, i).reduce((n, [, r]) => n + r.length, 0)
        const drawn = all.slice(0, Math.max(0, limit - before))
        if (drawn.length === 0) return null
        return (
          <TableBody key={ym}>
            <TableRow>
              <th scope="colgroup" colSpan={5} className="border-b px-5 pt-6 pb-2 text-left text-base font-bold">
                {fmtMonthYear(ym)}
                <span className="ml-3 text-sm font-normal text-text-2 tabular-nums">
                  {fmtCount(all.length)} {all.length === 1 ? 'entry' : 'entries'}, {hoursText(all.reduce((n, r) => n + r.hours, 0))}
                </span>
              </th>
            </TableRow>
            {drawn.map((r, j) => (
              <TableRow key={j} className="print:break-inside-avoid">
                <TableCell className="pl-5 whitespace-nowrap tabular-nums">{fmtDay(r.date)}</TableCell>
                <TableCell className="min-w-28 whitespace-normal max-md:min-w-20 [overflow-wrap:anywhere]">
                  {r.volunteerName}
                  {r.sameNameEmail && <span className="block text-text-2">{r.sameNameEmail}</span>}
                </TableCell>
                <TableCell className="min-w-28 whitespace-normal max-md:min-w-20 [overflow-wrap:anywhere]">
                  {r.activityTitle}
                  <span className="hidden text-text-2 max-md:block print:hidden">{r.activityType}</span>
                </TableCell>
                <TableCell className="whitespace-normal max-md:hidden print:table-cell">{r.activityType}</TableCell>
                <TableCell className="pr-5 text-right font-semibold tabular-nums">{fmtHours(r.hours)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        )
      })}
    </Table>
  )
})

function VerifyCertificate(): React.JSX.Element {
  const [code, setCode] = useState('')
  const verify = useMutation('certificates.verify')
  const navigate = useNavigate()
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    const c = await verify.run(code)
    if (c) navigate(`/admin/certificates/${c.code}`)
  }
  return (
    <Section title="Verify a certificate" className="min-w-0">
      <Panel className="max-w-md p-6 lg:max-w-none">
        <p className="mb-4 text-sm text-text-2">Enter the code printed on a certificate to check that this organization issued it.</p>
        <form onSubmit={submit} noValidate>
        <FormField label="Code" error={verify.fieldErrors._}>
          {(p) => (
            <div className="flex gap-2">
              <Input
                {...p}
                className="min-w-0 flex-1 font-mono uppercase"
                placeholder="ABCD-2345"
                maxLength={9}
                value={code}
                onChange={(e) => {
                  setCode(chunkCode(e.target.value))
                  verify.clearField('_')
                }}
              />
              <Button type="submit" variant="outline" pending={verify.pending}>
                <ShieldCheck aria-hidden /> Verify
              </Button>
            </div>
          )}
        </FormField>
        </form>
      </Panel>
    </Section>
  )
}

let reportPlayed = false

export function Reports(): React.JSX.Element {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState(today())
  const [type, setType] = useState('any')
  const [who, setWho] = useState('')
  const volunteers = useQuery('volunteers.search', {})
  // A suggestion, or a name or email typed by hand. A name two people share picks nobody.
  const matches = useMemo(() => {
    const typed = fold(who.trim())
    if (!typed) return []
    return (volunteers.data ?? []).filter((v) =>
      [volunteerLabel(v), v.fullName, v.email].some((t) => fold(t) === typed)
    )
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
  // A typed name that isn't one of the suggestions has no id, and the query would quietly widen to everyone.
  const invalidVolunteer = who.trim() !== '' && volunteerId === undefined
  const unfiltered = !from && to === today() && type === 'any' && !who.trim()
  // Exports belong to a result: this filter's, valid, loaded without error. A stale result waits.
  const ready =
    !invalidVolunteer &&
    !report.error &&
    report.data !== undefined &&
    JSON.stringify(report.data.filter) === JSON.stringify(filter)
  const updating = !invalidVolunteer && !report.error && report.data !== undefined && !ready
  const r = invalidVolunteer || rangeError ? undefined : report.data
  const [intro, setIntro] = useState(() => !reportPlayed)
  if (intro && !unfiltered) setIntro(false)
  useEffect(() => {
    if (r?.rows.length) reportPlayed = true
  }, [r])

  return (
    <Page className="print:pb-0">
      <Masthead
        title="Reports"
        sub="Pick the filters, then export the results. Only approved hours are counted."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!ready}
              pending={csv.pending}
              onClick={async () => {
                const saved = await csv.run(report.data!.filter)
                if (saved?.saved) toast.success('CSV saved.', { description: saved.path })
              }}
            >
              <FileSpreadsheet aria-hidden /> Export CSV
            </Button>
            <Button
              disabled={!ready}
              pending={pdf.pending}
              onClick={async () => {
                flushSync(entries.showAll) // the PDF is this page, so it must hold every entry
                const saved = await pdf.run({ suggestedName: `hours-report-${today()}` })
                if (saved?.saved) toast.success('PDF saved.', { description: saved.path })
              }}
            >
              <Download aria-hidden /> Save as PDF
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 items-start gap-3 lg:grid-cols-[10rem_10rem_12rem_minmax(0,1fr)]" role="group" aria-label="Filters" data-print-hide>
        <FormField label="From">
          {(p) => <Input {...p} type="date" className="h-10 rounded-full px-4" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}
        </FormField>
        <FormField label="To" error={rangeError}>
          {(p) => <Input {...p} type="date" className="h-10 rounded-full px-4" value={to} onChange={(e) => setTo(e.target.value)} />}
        </FormField>
        <FormField label="Type">
          {(p) => (
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id={p.id} className="h-10! rounded-full px-4 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">All types</SelectItem>
                {ACTIVITY_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
        {/* A typed field with suggestions: a menu of thousands of volunteers can't be searched. */}
        <FormField
          label="Volunteer"
          error={
            matches.length > 1
              ? `${matches.length} volunteers have this name. Pick one from the suggestions.`
              : invalidVolunteer
                ? 'Pick a name from the suggestions.'
                : undefined
          }
        >
          {(p) => (
            <>
              <Input
                {...p}
                list="report-volunteers"
                className="h-10 rounded-full px-4"
                placeholder="All volunteers"
                autoComplete="off"
                value={who}
                onChange={(e) => setWho(e.target.value)}
              />
              <datalist id="report-volunteers">
                {volunteers.data?.map((v) => (
                  <option key={v.userId} value={volunteerLabel(v)} />
                ))}
              </datalist>
            </>
          )}
        </FormField>
      </div>
      <p role="status" className="mt-2 h-5 text-sm text-text-2" data-print-hide>
        {updating ? 'Updating report…' : ''}
      </p>

      {r && (
        <div className="hidden print:block">
          <h1 className="text-2xl font-bold">Volunteer hours report</h1>
          <p className="text-sm">
            {org}, {r.filter.from ? fmtDate(r.filter.from) : 'All time'} to {r.filter.to ? fmtDate(r.filter.to) : 'today'}
            {r.filter.type ? `, ${r.filter.type} only` : ''}
          </p>
          {/* Without the name, one person's report reads as the whole organization's. */}
          {r.filter.volunteerId && (
            <p className="mt-1 font-semibold">
              Volunteer: {volunteers.data?.filter((v) => v.userId === r.filter.volunteerId).map(volunteerLabel)}
            </p>
          )}
        </div>
      )}

      <div className="mt-2 min-w-0 print:mt-4" aria-busy={updating}>
        {invalidVolunteer ? (
          <EmptyState
            icon={<FileText />}
            title="Choose a volunteer to see their hours"
            description="Pick one from the suggestions, or clear the field to include everyone."
          />
        ) : rangeError ? null : (
          <Loader query={report} skeleton="table">
            {(d) =>
              d.rows.length === 0 ? (
                <EmptyState
                  icon={<FileText />}
                  title={unfiltered ? 'No approved hours yet' : 'No approved hours match these filters'}
                  description={
                    unfiltered
                      ? 'Once you approve a volunteer’s hours, you can report on them here.'
                      : 'Widen the date range or clear a filter.'
                  }
                />
              ) : (
                <Panel className="grid grid-cols-[minmax(11rem,auto)_minmax(0,1fr)] max-md:grid-cols-1 gap-x-6 p-6 lg:grid-cols-[minmax(15rem,auto)_minmax(0,1fr)] print:block">
                  <p>
                    <span className="type-figure block text-[4.5rem] tabular-nums lg:text-[5rem]">
                      <span className="print:hidden"><CountUp value={d.totalHours} format={fmtHours} intro={intro} /></span>
                      <span className="hidden print:inline">{fmtHours(d.totalHours)}</span>
                    </span>
                    <span className="mt-2 block text-sm font-semibold">
                      approved hours
                      <br />
                      {fmtCount(d.volunteerCount)} {d.volunteerCount === 1 ? 'volunteer' : 'volunteers'},{' '}
                      {fmtCount(d.rows.length)} {d.rows.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </p>
                  <div className="flex min-w-0 flex-col">
                    <h2 className="sr-only">Hours by month</h2>
                    <MonthBars months={d.byMonth} />
                  </div>
                </Panel>
              )
            }
          </Loader>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-x-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] print:block">
        {r && r.rows.length > 0 && (
          <Section title="Hours by type" className="min-w-0">
            <Panel className="p-6">
              <ul className="space-y-4">
                {r.byType.map((t, i) => (
                  <li key={t.type} data-activity={t.type} className="break-inside-avoid">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold">{t.type}</span>
                      <span className="tabular-nums">
                        {hoursText(t.hours)}, {Math.round((t.hours / r.totalHours) * 100)}%
                      </span>
                    </p>
                    <div className="mt-1.5 h-2.5 rounded-full bg-track" aria-hidden>
                      <div
                        className={cn('h-full origin-left rounded-full bg-[var(--bar)]', intro && 'animate-grow print:animate-none')}
                        style={{ width: `${(t.hours / r.totalHours) * 100}%`, animationDelay: intro ? `${step('meter', i)}ms` : undefined }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </Section>
        )}
        <div className="min-w-0" data-print-hide>
          <VerifyCertificate />
        </div>
      </div>

      {r && r.rows.length > 0 && (
        <>
          <Section title="All entries">
            <Panel>
              <Entries rows={r.rows} limit={entries.shown.length} />
              <ShowMore page={entries} noun="entries" />
            </Panel>
          </Section>
        </>
      )}
    </Page>
  )
}

/** A certificate checked by its code, or one just issued from a volunteer's record; printable as a PDF. */
export function VerifiedCertificate(): React.JSX.Element {
  const code = useParams().code ?? ''
  const q = useQuery('certificates.verify', code)
  const issuedTo = (useLocation().state as { volunteerId?: number } | null)?.volunteerId
  const pdf = useMutation('reports.savePdf')
  return (
    <Page className="print:p-0">
      <Masthead
        title={issuedTo ? 'Certificate issued' : 'Certificate is valid'}
        sub={issuedTo ? `Its code is ${code}. Reports can check it any time.` : `Code ${code} matches our records.`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={issuedTo ? `/admin/volunteers/${issuedTo}` : '/admin/reports'}>
                <ArrowLeft aria-hidden /> {issuedTo ? 'Volunteer' : 'Reports'}
              </Link>
            </Button>
            <Button
              disabled={!q.data}
              pending={pdf.pending}
              onClick={async () => {
                const r = await pdf.run({ suggestedName: `certificate-${code}` })
                if (r?.saved) toast.success('Certificate saved as a PDF.')
              }}
            >
              <Download aria-hidden /> Save as PDF
            </Button>
          </>
        }
      />
      <Loader query={q} skeleton="form">
        {(c) => <CertificateView cert={c} />}
      </Loader>
    </Page>
  )
}
