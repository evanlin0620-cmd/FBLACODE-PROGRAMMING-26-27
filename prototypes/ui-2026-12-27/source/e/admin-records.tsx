/** PROTOTYPE variant E: reports and certificates, the two day-by-day records, and settings. */
import { memo, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ChevronDown, Download, FileSpreadsheet, FileText, History, MailX, Search, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FieldGroup } from '@/components/ui/field'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { MonthBars } from '@/components/month-bars'
import { FormField } from '@/components/form'
import { CertificateView } from '@/components/certificate-view'
import { CountUp } from '@/components/count-up'
import { useMutation, useQuery, useShowMore } from '@/lib/hooks'
import { useSession } from '@/lib/session'
import { chunkCode, fmtCount, fmtDate, fmtDay, fmtHours, fmtMonthYear, fmtTime, fmtWhen, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { fold } from '@shared/fold'
import { ACTIVITY_TYPES, RECENT_LIMIT, type ActivityType, type ReportFilter, type ReportRow } from '@shared/types'
import { Group, Masthead, Page, Section, Sheet, groupBy, longDay } from './kit'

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
          <TableHead>Activity</TableHead>
          <TableHead>Type</TableHead>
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
                  {fmtCount(all.length)} {all.length === 1 ? 'entry' : 'entries'}, {fmtHours(all.reduce((n, r) => n + r.hours, 0))} h
                </span>
              </th>
            </TableRow>
            {drawn.map((r, j) => (
              <TableRow key={j} className="print:break-inside-avoid">
                <TableCell className="pl-5 whitespace-nowrap tabular-nums">{fmtDay(r.date)}</TableCell>
                <TableCell className="whitespace-normal">{r.volunteerName}</TableCell>
                <TableCell className="whitespace-normal">{r.activityTitle}</TableCell>
                <TableCell className="whitespace-normal">{r.activityType}</TableCell>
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
      <Sheet className="max-w-md p-6 lg:max-w-none">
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
      </Sheet>
    </Section>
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
  const unfiltered = !from && to === today() && type === 'any' && !who.trim()
  // Exports belong to a result: this filter's, valid, loaded without error. A stale result waits.
  const ready =
    !invalidVolunteer &&
    !report.error &&
    report.data !== undefined &&
    JSON.stringify(report.data.filter) === JSON.stringify(filter)
  const updating = !invalidVolunteer && !report.error && report.data !== undefined && !ready
  const r = invalidVolunteer || rangeError ? undefined : report.data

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
          {(p) => <Input {...p} type="date" className="e-pill h-10 pl-4!" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}
        </FormField>
        <FormField label="To" error={rangeError}>
          {(p) => <Input {...p} type="date" className="e-pill h-10 pl-4!" value={to} onChange={(e) => setTo(e.target.value)} />}
        </FormField>
        <FormField label="Activity type">
          {(p) => (
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id={p.id} className="e-pill h-10! w-full">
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
                className="e-pill h-10 pl-4!"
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
              Volunteer: {volunteers.data?.find((v) => v.userId === r.filter.volunteerId)?.fullName}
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
                <Sheet className="grid grid-cols-[minmax(11rem,auto)_minmax(0,1fr)] gap-x-6 p-6 lg:grid-cols-[minmax(15rem,auto)_minmax(0,1fr)] print:block">
                  <p>
                    <span className="c-num block text-[4.5rem] tabular-nums lg:text-[5rem]">
                      <CountUp value={d.totalHours} format={fmtHours} />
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
                </Sheet>
              )
            }
          </Loader>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-x-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] print:block">
        {r && r.rows.length > 0 && (
          <Section title="Hours by type" className="min-w-0">
            <Sheet className="p-6">
              <ul className="space-y-4">
                {r.byType.map((t, i) => (
                  <li key={t.type} data-poster={t.type} className="break-inside-avoid">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold">{t.type}</span>
                      <span className="tabular-nums">
                        {fmtHours(t.hours)} h, {Math.round((t.hours / r.totalHours) * 100)}%
                      </span>
                    </p>
                    <div className="mt-1.5 h-2.5 rounded-full bg-track" aria-hidden>
                      <div
                        className="h-full origin-left animate-grow rounded-full bg-[var(--p)]"
                        style={{ width: `${(t.hours / r.totalHours) * 100}%`, animationDelay: `${step('bar', i)}ms` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Sheet>
          </Section>
        )}
        <div className="min-w-0" data-print-hide>
          <VerifyCertificate />
        </div>
      </div>

      {r && r.rows.length > 0 && (
        <>
          <Section title="All entries">
            <Sheet>
              <Entries rows={r.rows} limit={entries.shown.length} />
              <ShowMore page={entries} noun="entries" />
            </Sheet>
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

// ---------- Day by day: outbox and audit ----------

/** Newest-first rows, a Group per day. */
function Days<T>({
  rows,
  stamp,
  children
}: {
  rows: readonly T[]
  stamp: (r: T) => string
  children: (r: T) => ReactNode
}): React.JSX.Element {
  return (
    <div>
      {groupBy(
        [...rows].sort((a, b) => stamp(b).localeCompare(stamp(a))),
        (r) => stamp(r).slice(0, 10)
      ).map(([day, items]) => (
        <Group
          key={day}
          title={day === today() ? 'Today' : day.slice(0, 4) === today().slice(0, 4) ? longDay(day) : fmtDate(day)}
        >
          <Sheet>
            <ul className="divide-y">{items.map(children)}</ul>
          </Sheet>
        </Group>
      ))}
    </div>
  )
}

const TYPE_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  shift_invite: 'Invitation',
  signup_confirmed: 'Sign-up',
  signup_waitlisted: 'Waitlist',
  signup_cancelled: 'Cancelled',
  waitlist_promoted: 'Moved up',
  hours_approved: 'Approved',
  hours_rejected: 'Not approved',
  hours_reopened: 'Reopened',
  shift_reminder: 'Reminder',
  password_reset: 'New password',
  activity_changed: 'Changed',
  activity_cancelled: 'Cancelled'
}

export function Outbox(): React.JSX.Element {
  const [q, setQ] = useState('')
  const list = useQuery('notifications.outbox', q.trim())
  return (
    <Page>
      <Masthead
        title="Email outbox"
        sub="Every message Turnout has written, as volunteers read it in Notifications. Nothing is emailed."
      />
      <div className="relative mb-8 max-w-sm" role="search">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
        <Input
          data-page-search
          aria-label="Search emails"
          className="e-pill h-10"
          placeholder="Recipient or subject"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              icon={<MailX />}
              title="No emails found"
              description="Emails appear here when volunteers sign up or hours are reviewed."
            />
          ) : (
            <>
              <Days rows={rows} stamp={(n) => n.createdAt}>
                {(n) => (
                  <li key={n.id}>
                    <details className="group">
                      <summary className="grid cursor-pointer list-none grid-cols-[5rem_6.5rem_minmax(0,1fr)_1rem] items-baseline gap-4 px-5 py-4 hover:bg-accent focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
                        <span className="text-sm tabular-nums">{fmtTime(n.createdAt)}</span>
                        <span className="text-sm font-semibold">{TYPE_LABELS[n.type] ?? n.type}</span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          <span className="block text-base">{n.subject}</span>
                          <span className="block text-sm text-text-2">{n.recipientEmail}</span>
                        </span>
                        <ChevronDown className="size-4 self-center group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="border-t px-5 py-4 [overflow-wrap:anywhere] group-open:turnout-in group-open:duration-pop group-open:ease-snappy group-open:fade-in-0">
                        <dl className="grid grid-cols-[4rem_minmax(0,1fr)] gap-y-1 text-sm text-text-2">
                          <dt>From</dt>
                          <dd>Turnout &lt;no-reply@turnout.test&gt;</dd>
                          <dt>To</dt>
                          <dd>{n.recipientEmail}</dd>
                          <dt>Sent</dt>
                          <dd>{fmtWhen(n.createdAt)}</dd>
                        </dl>
                        <p className="mt-4 max-w-[65ch] text-base leading-relaxed whitespace-pre-line">{n.body}</p>
                      </div>
                    </details>
                  </li>
                )}
              </Days>
              {rows.length >= RECENT_LIMIT && (
                <p className="mt-4 text-sm text-text-2">
                  Showing the newest {RECENT_LIMIT}. Search by recipient or subject to find older emails.
                </p>
              )}
            </>
          )
        }
      </Loader>
    </Page>
  )
}

const ACTION_LABELS: Record<string, string> = {
  invite: 'Invited volunteer',
  approve_hours: 'Approved hours',
  reject_hours: 'Sent back hours',
  reopen_hours: 'Reopened hours',
  create: 'Created activity',
  update: 'Edited activity',
  cancel: 'Cancelled activity',
  delete: 'Deleted activity',
  issue_certificate: 'Issued certificate',
  create_admin: 'Added coordinator',
  update_account: 'Changed own account',
  change_password: 'Changed own password',
  reset_password: 'Reset password',
  signup: 'Signed up',
  seed: 'Loaded demo data'
}

export function AuditLog(): React.JSX.Element {
  const list = useQuery('audit.list')
  return (
    <Page>
      <Masthead title="Audit log" sub="Who changed what, and when. Entries can’t be edited." />
      <Loader query={list} skeleton="table">
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState icon={<History />} title="No activity yet" description="Changes made in Turnout will be recorded here." />
          ) : (
            <>
              <Days rows={rows} stamp={(r) => r.at}>
                {(r) => {
                  const action = ACTION_LABELS[r.action] ?? r.action.replaceAll('_', ' ')
                  return (
                    <li key={r.id} className="grid grid-cols-[5rem_minmax(0,10rem)_minmax(0,1fr)] items-baseline gap-4 px-5 py-4 [overflow-wrap:anywhere]">
                      <span className="text-sm tabular-nums">{fmtTime(r.at)}</span>
                      <span className="font-semibold">{r.actorName}</span>
                      <span className="min-w-0">
                        {action}
                        {r.detail !== action && <span className="block text-sm text-text-2">{r.detail}</span>}
                      </span>
                    </li>
                  )
                }}
              </Days>
              {rows.length >= RECENT_LIMIT && <p className="mt-4 text-sm text-text-2">Showing the newest {RECENT_LIMIT} changes.</p>}
            </>
          )
        }
      </Loader>
    </Page>
  )
}

// ---------- Settings ----------

function Topic({ title, about, children }: { title: string; about: string; children: ReactNode }): React.JSX.Element {
  return (
    <section>
      <Sheet className="p-6">
        <h2 className="c-h2">{title}</h2>
        <p className="mt-1 mb-5 text-sm text-text-2">{about}</p>
        {children}
      </Sheet>
    </section>
  )
}

/** The organization's name: shown on sign-in, the top bar, reports and certificates. */
function OrgName(): React.JSX.Element {
  const { org, setOrg } = useSession()
  const [name, setName] = useState(org)
  const save = useMutation('org.update', { success: 'Organization name saved.' })
  return (
    <Topic title="Your organization" about="Shown on the sign-in screen, the sidebar, reports, and certificates.">
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          const saved = await save.run({ name })
          if (saved !== undefined) {
            setOrg(saved)
            setName(saved)
          }
        }}
      >
        <FieldGroup className="gap-4">
          <FormField label="Organization name" error={save.fieldErrors.name}>
            {(p) => (
              <Input
                {...p}
                autoComplete="organization"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  save.clearField('name')
                }}
              />
            )}
          </FormField>
          <Button type="submit" variant="outline" className="w-fit" pending={save.pending} disabled={name.trim() === org}>
            Save name
          </Button>
        </FieldGroup>
      </form>
    </Topic>
  )
}

export function Settings(): React.JSX.Element {
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const create = useMutation('auth.createAdmin', { success: 'Coordinator account created.' })
  const reset = useMutation('demo.reset')
  const [confirmReset, setConfirmReset] = useState(false)
  const { setUser, example } = useSession()
  const navigate = useNavigate()

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault()
    if (await create.run(form)) setForm({ fullName: '', email: '', password: '' })
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value })
    create.clearField(k)
  }

  return (
    <Page>
      <Masthead title="Settings" />
      <div className="flex max-w-[680px] flex-col gap-5">
      <OrgName />
      <Topic title="Add a coordinator" about="Coordinators can manage activities, approve hours, and see every volunteer.">
        <form onSubmit={submit} noValidate>
          <FieldGroup className="gap-4">
            <FormField label="Full name" error={create.fieldErrors.fullName}>
              {(p) => <Input {...p} value={form.fullName} onChange={set('fullName')} />}
            </FormField>
            <FormField label="Email" error={create.fieldErrors.email}>
              {(p) => <Input {...p} type="email" value={form.email} onChange={set('email')} />}
            </FormField>
            <FormField
              label="Temporary password"
              error={create.fieldErrors.password}
              hint="At least 8 characters, with a letter and a number. They can change it in My account."
            >
              {(p) => (
                <Input {...p} type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
              )}
            </FormField>
            <Button type="submit" className="w-fit" pending={create.pending}>
              Add coordinator
            </Button>
          </FieldGroup>
        </form>
      </Topic>
      {/* Only the example organization can be reset; a real nonprofit's data is never replaced. */}
      {example && (
        <section className="mt-9 px-6">
          <h2 className="c-title">Example data</h2>
          <p className="mt-1 mb-4 text-sm text-text-2">
            Put back the example organization, its volunteers, and activities. Use this before a presentation.
          </p>
          <AlertDialog open={confirmReset} onOpenChange={(open) => !reset.pending && setConfirmReset(open)}>
            <AlertDialogTrigger asChild>
              <Button data-slot="button" variant="outline" size="sm">Reset demo data</Button>
            </AlertDialogTrigger>
            <AlertDialogContent aria-busy={reset.pending}>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This deletes every account, activity, and hour log, then loads the demo data again. You’ll be logged out.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={reset.pending}>Keep my data</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-[color-mix(in_srgb,var(--destructive)_86%,black)]"
                  pending={reset.pending}
                  onClick={async (e) => {
                    e.preventDefault() // stay open with the spinner while the example data reloads
                    if ((await reset.run(undefined)) !== undefined) {
                      toast.success('Demo data restored. Log in again to continue.')
                      setUser(null)
                      navigate('/login')
                    }
                  }}
                >
                  Reset everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      )}
      </div>
    </Page>
  )
}
