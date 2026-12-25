/**
 * Reports: a customizable hours report (date range, activity type, volunteer)
 * with charts, CSV and PDF export, plus certificate verification.
 */
import { memo, useMemo, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Download, FileSpreadsheet, FileText, ShieldCheck } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from 'recharts'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { TypeMark } from '@/components/activity'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart'
import { CountUp } from '@/components/count-up'
import {
  ChartTable,
  EmptyState,
  Loader,
  PageBody,
  PageHeader,
  Panel,
  ShowMore
} from '@/components/page'
import { Meter } from '@/components/status'
import { FormField } from '@/components/form'
import { CertificateView } from '@/components/certificate-view'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import {
  chunkCode,
  fmtCount,
  fmtDate,
  fmtDay,
  fmtHours,
  fmtMonth,
  fmtMonthYear,
  today
} from '@/lib/format'
import { useSession } from '@/lib/session'
import { ACTIVITY_TYPES, type ActivityType, type HoursReport, type ReportFilter, type ReportRow } from '@shared/types'
import { step } from '@/lib/motion'
import { typeInk } from '@/lib/activity-style'
import { fold } from '@shared/fold'

/** How a volunteer reads in the filter's suggestions. */
const volunteerLabel = (v: { fullName: string; email: string }): string =>
  `${v.fullName} (${v.email})`

/** "November 2026" groups, in the report's newest-first order, each with its total. */
function byMonth(rows: ReportRow[]): { month: string; rows: ReportRow[]; hours: number }[] {
  const groups = new Map<string, ReportRow[]>()
  const names = new Map<string, string>() // "2026-11" → "November 2026", formatted once per month, not per row
  for (const r of rows) {
    const key = r.date.slice(0, 7)
    let month = names.get(key)
    if (!month) {
      month = fmtMonthYear(key)
      names.set(key, month)
    }
    const list = groups.get(month)
    if (list) list.push(r)
    else groups.set(month, [r])
  }
  return [...groups].map(([month, rs]) => ({
    month,
    rows: rs,
    hours: rs.reduce((t, r) => t + r.hours, 0)
  }))
}

/**
 * Every approved entry as a ledger: grouped by month under its total, each row led by its activity type's mark,
 * so the column of colour shows what kind of work filled each month.
 */
// Memo: thousands of rows shouldn't redraw when only the page around them changes (a toast, a pending button).
const EntryLedger = memo(function EntryLedger({
  rows,
  limit
}: {
  rows: ReportRow[]
  limit: number
}): React.JSX.Element {
  // Month totals come from every row; only the rows drawn stop at the limit (Save as PDF lifts it).
  const groups = byMonth(rows)
  const before = groups.map((_, i) => groups.slice(0, i).reduce((n, g) => n + g.rows.length, 0))
  const months = groups.map((m, i) => ({
    ...m,
    drawn: m.rows.slice(0, Math.max(0, limit - before[i]!))
  }))
  return (
    <div className="space-y-6 print:space-y-3">
      {months
        .filter((m) => m.drawn.length > 0)
        .map((m) => (
          <section key={m.month} aria-label={`${m.month}, ${fmtHours(m.hours)} hours`}>
            {/* On paper a month never leaves its heading, or its last entry, alone on a page. */}
            <header className="flex items-baseline justify-between border-b pb-2 print:break-after-avoid">
              <h3 className="text-sm font-medium">{m.month}</h3>
              <p className="text-xs text-muted-foreground tabular-nums">
                {fmtCount(m.rows.length)} {m.rows.length === 1 ? 'entry' : 'entries'} ·{' '}
                <span className="text-text-2">{fmtHours(m.hours)} h</span>
              </p>
            </header>
            <ul>
              {m.drawn.map((r, i) => (
                <li
                  key={i}
                  className="grid grid-cols-[28px_minmax(0,1fr)_96px_56px] items-center gap-3 rounded-lg px-2 py-2.5 duration-feedback hover:bg-foreground/[0.04] print:break-inside-avoid print:grid-cols-[minmax(0,1fr)_96px_56px] print:py-1 print:last:break-before-avoid"
                >
                  {/* Not printed: thousands of icons made a year’s PDF slow and 5x larger; the type is named in text. */}
                  <span className="print:hidden">
                    <TypeMark type={r.activityType} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm print:overflow-visible print:whitespace-normal">
                      {r.activityTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground print:overflow-visible print:whitespace-normal">
                      {r.volunteerName} · {r.activityType}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {fmtDay(r.date)}
                  </span>
                  <span className="text-right text-sm font-medium tabular-nums">
                    {fmtHours(r.hours)}
                    <span className="ml-0.5 font-normal text-muted-foreground" aria-hidden>
                      h
                    </span>
                    <span className="sr-only"> hours</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  )
})

const chartConfig = { hours: { label: 'Hours', color: 'var(--chart-1)' } } satisfies ChartConfig

/** A panel's inside width on Letter paper, in CSS pixels. */
const PAPER_WIDTH = 616

/** The month bars. Given a width, they draw at that size at once, for paper; without one, the ChartContainer sizes them. */
function MonthBars({
  months,
  ...size
}: {
  months: HoursReport['byMonth']
  width?: number
  height?: number
}): React.JSX.Element {
  return (
    <BarChart
      {...size}
      data={months.map((m) => ({
        label: `${fmtMonth(m.month)} ’${m.month.slice(2, 4)}`,
        hours: m.hours
      }))}
      margin={{ top: 20 }}
      accessibilityLayer={false}
    >
      <CartesianGrid vertical={false} stroke="color-mix(in srgb, var(--border) 50%, transparent)" />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        tick={{ fill: 'var(--muted-foreground)' }}
      />
      {!size.width && (
        <ChartTooltip
          isAnimationActive={false}
          cursor={false}
          content={<ChartTooltipContent hideIndicator />}
        />
      )}
      <Bar
        dataKey="hours"
        fill="var(--chart-1)"
        radius={5}
        isAnimationActive={false}
      >
        <LabelList
          dataKey="hours"
          position="top"
          className="fill-foreground"
          fontSize={12}
          // Whole hours once they're long, so neighbours don't collide; the tooltip has the exact figure.
          // Past a year and a half there's no room for them; the tooltip and the table for screen readers still have them.
          formatter={(v) => (months.length > 18 ? '' : Number(v) < 100 ? fmtHours(Number(v)) : fmtCount(Math.round(Number(v))))}
        />
      </Bar>
    </BarChart>
  )
}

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
    <Panel
      title="Verify a certificate"
      description="Enter the code printed on a certificate to confirm it’s real."
    >
      <form onSubmit={submit} noValidate>
        <FormField label="Code" error={verify.fieldErrors._}>
          {(p) => (
            // The button sits in the input's row, so the two stay level when an error shows under them.
            <div className="flex gap-2">
              <Input
                {...p}
                className="flex-1 font-mono uppercase"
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
  )
}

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
  // Exports belong to a result: this filter's, valid, loaded without error. A stale result (a filter just changed) waits.
  const ready =
    !invalidVolunteer &&
    !report.error &&
    report.data !== undefined &&
    JSON.stringify(report.data.filter) === JSON.stringify(filter)
  const updating = !invalidVolunteer && !report.error && report.data !== undefined && !ready

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Pick the filters, then export the results. Only approved hours are counted."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!ready}
              pending={csv.pending}
              onClick={async () => {
                const r = await csv.run(report.data!.filter)
                if (r?.saved) toast.success('CSV saved.', { description: r.path })
              }}
            >
              <FileSpreadsheet aria-hidden /> Export CSV
            </Button>
            <Button
              disabled={!ready}
              pending={pdf.pending}
              onClick={async () => {
                flushSync(entries.showAll) // the PDF is this page, so it must hold every entry
                const r = await pdf.run({ suggestedName: `hours-report-${today()}` })
                if (r?.saved) toast.success('PDF saved.', { description: r.path })
              }}
            >
              <Download aria-hidden /> Save as PDF
            </Button>
          </>
        }
      />
      <PageBody className="space-y-5 print:pb-0">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" data-print-hide>
          <Panel title="Filters">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="From">
                {(p) => (
                  <Input
                    {...p}
                    type="date"
                    value={from}
                    max={to || undefined}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                )}
              </FormField>
              <FormField label="To" error={rangeError}>
                {(p) => (
                  <Input {...p} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                )}
              </FormField>
              <FormField label="Activity type">
                {(p) => (
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger id={p.id} className="w-full">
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
              {/* A typed field with suggestions, not a menu: a big organization has thousands of volunteers,
                  and a menu of them all is slow to open and can't be searched. Each suggestion carries the
                  email, so two people with the same name stay apart. */}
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
          </Panel>
          <VerifyCertificate />
        </div>

        {/* The room is always held, so the page doesn't jump when the note comes and goes. */}
        <p role="status" className="-mb-2 h-5 text-sm text-muted-foreground" data-print-hide>
          {updating ? 'Updating report…' : ''}
        </p>
        {invalidVolunteer ? (
          <EmptyState
            icon={<FileText />}
            title="Choose a volunteer to see their hours"
            description="Pick one from the suggestions, or clear the field to include everyone."
          />
        ) : rangeError ? null : (
          <Loader query={report} skeleton="table">
            {(r) => (
              <div className="space-y-5" aria-busy={updating}>
                <div className="hidden print:block">
                  <h1 className="text-2xl font-medium">Volunteer hours report</h1>
                  <p className="text-sm text-text-2">
                    {org} · {r.filter.from ? fmtDate(r.filter.from) : 'All time'} to{' '}
                    {r.filter.to ? fmtDate(r.filter.to) : 'today'}
                    {r.filter.type ? ` · ${r.filter.type}` : ''}
                  </p>
                  {/* Without the name, one person's report reads as the whole organization's. */}
                  {r.filter.volunteerId && (
                    <p className="mt-1 font-medium">
                      Volunteer:{' '}
                      {volunteers.data?.find((v) => v.userId === r.filter.volunteerId)?.fullName}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {/* Figures count up on arrival and tween to the new totals when a filter changes. */}
                  {(
                    [
                      ['Approved hours', r.totalHours, fmtHours],
                      ['Volunteers', r.volunteerCount, fmtCount],
                      ['Entries', r.rows.length, fmtCount]
                    ] as const
                  ).map(([label, value, format], i) => (
                    <div key={label} className="rounded-2xl border bg-card p-5">
                      <p className="text-sm text-text-2">{label}</p>
                      <p className="mt-2 text-3xl leading-none font-medium tabular-nums">
                        <CountUp value={value} format={format} intro delay={step('figure', i)} />
                      </p>
                    </div>
                  ))}
                </div>

                {r.rows.length === 0 ? (
                  <EmptyState
                    icon={<FileText />}
                    title="No approved hours match these filters"
                    description="Widen the date range or clear a filter."
                  />
                ) : (
                  <>
                    <div className="grid gap-5 lg:grid-cols-2">
                      <Panel title="Hours by month">
                        <ChartTable
                          caption="Approved hours by month"
                          unit="hours"
                          rows={r.byMonth.map((m) => ({
                            label: `${fmtMonth(m.month)} ${m.month.slice(0, 4)}`,
                            value: m.hours
                          }))}
                        />
                        <ChartContainer
                          config={chartConfig}
                          className="aspect-auto h-[220px] w-full print:hidden"
                          aria-hidden
                        >
                          <MonthBars months={r.byMonth} />
                        </ChartContainer>
                        {/* The chart above keeps its on-screen width when printed, too narrow or too wide for the page. */}
                        <div className="hidden text-xs print:block" aria-hidden>
                          <MonthBars months={r.byMonth} width={PAPER_WIDTH} height={220} />
                        </div>
                      </Panel>
                      <Panel title="Hours by activity type">
                        <ul className="space-y-3">
                          {r.byType.map((t, i) => (
                            <li key={t.type} className="flex items-center gap-3">
                              <TypeMark type={t.type} size={32} />
                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex justify-between text-sm">
                                  <span>{t.type}</span>
                                  <span className="text-muted-foreground tabular">
                                    {fmtHours(t.hours)} h ·{' '}
                                    {Math.round((t.hours / r.totalHours) * 100)}%
                                  </span>
                                </div>
                                <Meter
                                  value={t.hours}
                                  max={r.totalHours}
                                  color={typeInk(t.type)}
                                  label={`${t.type} share of hours`}
                                  introDelay={step('meter', i)}
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </Panel>
                    </div>

                    <Panel
                      title="All entries"
                      description={`${fmtCount(r.rows.length)} approved ${r.rows.length === 1 ? 'entry' : 'entries'} · ${fmtHours(r.totalHours)} hours`}
                    >
                      <EntryLedger rows={r.rows} limit={entries.shown.length} />
                      <ShowMore page={entries} noun="entries" />
                    </Panel>
                  </>
                )}
              </div>
            )}
          </Loader>
        )}
      </PageBody>
    </>
  )
}

/** A certificate checked by its code, or one just issued from a volunteer's record; printable as a PDF. */
export function VerifiedCertificate(): React.JSX.Element {
  const code = useParams().code ?? ''
  const q = useQuery('certificates.verify', code)
  const issuedTo = (useLocation().state as { volunteerId?: number } | null)?.volunteerId
  const pdf = useMutation('reports.savePdf')
  return (
    <>
      <PageHeader
        title={issuedTo ? 'Certificate issued' : 'Certificate is valid'}
        subtitle={
          issuedTo
            ? `Its code is ${code}. Reports can check it any time.`
            : `Code ${code} matches our records.`
        }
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
      <PageBody>
        <Loader query={q} skeleton="form">
          {(c) => <CertificateView cert={c} />}
        </Loader>
      </PageBody>
    </>
  )
}
