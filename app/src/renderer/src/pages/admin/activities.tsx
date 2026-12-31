/** Activities: five weeks of calendar that you page through, or the same shifts as a list. */
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, CalendarDays, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { useKept, useQuery, useShowMore } from '@/lib/hooks'
import { fmtRange, nowStamp, today, spotsLabel } from '@/lib/format'
import type { Activity } from '@shared/types'
import { Board, Group, Masthead, MiniFlyer, Page, Row, Rows, Switch, TearTabs, addDays, groupBy, monthDay, weekName, weekOf, weekRange } from '@/components/kit'

const WEEKS = 5

function state(a: Activity): string | undefined {
  return a.status === 'cancelled' ? 'Cancelled' : a.endAt < nowStamp() ? 'Finished' : undefined
}

/** One shift on a line: date, name, then how full, in a column that lines up down the list. */
function Line({ a }: { a: Activity }): React.JSX.Element {
  const over = state(a)
  return (
    <Row
      type={a.type}
      stamp={a.startAt}
      title={a.title}
      to={`/admin/activities/${a.id}`}
      meta={`${fmtRange(a.startAt, a.endAt)}, ${a.location}`}
    >
      <div data-activity={a.type} className="pointer-events-none w-40 lg:w-48">
        <p className={over ? 'text-text-2' : 'mb-2 font-semibold'}>
          {over === 'Cancelled' ? over : spotsLabel(a, Boolean(over))}
        </p>
        {!over && <TearTabs confirmed={a.confirmed} capacity={a.capacity} height={18} />}
      </div>
    </Row>
  )
}

export function AdminActivities(): React.JSX.Element {
  const [view, setView] = useKept<'calendar' | 'list'>('view', 'calendar')
  const [q, setQ] = useKept('q', '')
  const [past, setPast] = useKept('past', false)
  const [start, setStart] = useKept('start', weekOf(today()))
  const list = useQuery('activities.list', { q: q.trim() || undefined, includePast: true })
  const listing = view === 'list' || q.trim() !== '' // a search can match any month, so it answers as a list
  const rows = (list.data ?? []).filter((a) => past || q.trim() || a.endAt >= nowStamp())
  const page = useShowMore(rows, [q, past])
  const end = addDays(start, WEEKS * 7 - 1)
  return (
    <Page>
      <Masthead
        title="Shifts"
        actions={
          <Button size="lg" asChild>
            <Link to="/admin/activities/new">New shift</Link>
          </Button>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3" role="search">
        <Switch
          label="View"
          value={listing ? 'list' : 'calendar'}
          onChange={(v) => {
            setView(v)
            if (v === 'calendar') setQ('')
          }}
          options={[
            { key: 'calendar', label: 'Calendar' },
            { key: 'list', label: 'List' }
          ]}
        />
        <div className="relative w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
          <Input
            data-page-search
            aria-label="Search shifts"
            placeholder="Name or place"
            className="h-10 rounded-full pr-4 pl-10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {listing ? (
          !q.trim() && (
            <label className="ml-auto flex items-center gap-2 text-sm">
              <Checkbox checked={past} onCheckedChange={(c) => setPast(!!c)} /> Show past shifts
            </label>
          )
        ) : (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <p className="mr-1 text-sm font-semibold tabular-nums" aria-live="polite">
              {monthDay(start)} to {monthDay(end)}
            </p>
            {start !== weekOf(today()) && (
              <Button variant="ghost" onClick={() => setStart(weekOf(today()))}>
                Back to today
              </Button>
            )}
            <Button variant="outline" onClick={() => setStart(addDays(start, -28))}>
              <ArrowLeft aria-hidden /> Earlier
            </Button>
            <Button variant="outline" onClick={() => setStart(addDays(start, 28))}>
              Later <ArrowRight aria-hidden />
            </Button>
          </div>
        )}
      </div>
      <Loader query={list} skeleton="table">
        {(shifts) =>
          shifts.length === 0 && !q.trim() ? (
            <EmptyState
              icon={<CalendarDays />}
              title="No shifts yet"
              description="Add one so volunteers can sign up."
              action={<Button asChild><Link to="/admin/activities/new">New shift</Link></Button>}
            />
          ) : !listing ? (
            <Board start={start} weeks={WEEKS}>
              {(day) =>
                shifts
                  .filter((a) => a.startAt.startsWith(day))
                  .map((a) => (
                    <MiniFlyer
                      key={a.id}
                      a={a}
                      look={state(a) ? 'past' : 'solid'}
                      note={state(a)}
                      to={`/admin/activities/${a.id}`}
                      preview={a}
                    />
                  ))
              }
            </Board>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title={q ? 'No shifts match' : 'Nothing coming up'}
              description={q ? 'Try a different search.' : 'Add one so volunteers can sign up.'}
            />
          ) : (
            <>
              {groupBy(page.shown, (a) => weekOf(a.startAt)).map(([week, items]) => (
                <Group key={week} title={weekName(week)} note={weekName(week) !== weekRange(week) && weekRange(week)}>
                  <Rows>
                    {items.map((a) => (
                      <Line key={a.id} a={a} />
                    ))}
                  </Rows>
                </Group>
              ))}
              <ShowMore page={page} noun="shifts" className="mt-6" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
