/** PROTOTYPE variant F, Activities: five weeks of calendar that you page through, or the same shifts as a list. */
import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { useQuery, useShowMore } from '@/lib/hooks'
import { fmtRange, nowStamp, today } from '@/lib/format'
import { spotsLabel } from '../../spots'
import type { Activity } from '@shared/types'
import { Board, DateMark, Masthead, MiniPoster, Page, Sheet, Switch, TearTabs, addDays, groupBy, monthDay, weekName, weekOf, weekRange } from '../kit'

const WEEKS = 5

function state(a: Activity): string | undefined {
  return a.status === 'cancelled' ? 'Cancelled' : a.endAt < nowStamp() ? 'Finished' : undefined
}

/** One shift on a line: date, name, how full. */
function Line({ a }: { a: Activity }): React.JSX.Element {
  const over = state(a)
  return (
    <li data-poster={a.type} className="f-press relative flex items-center gap-4 px-4 py-3 hover:bg-accent">
      <span className="c-paper w-20 shrink-0 rounded-xl p-2">
        <DateMark stamp={a.startAt} size="1.65rem" className="gap-1 [&>span:last-child]:text-xs" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]">
          <Link to={`/admin/activities/${a.id}`} className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid">
            {a.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-text-2 tabular-nums [overflow-wrap:anywhere]">
          {fmtRange(a.startAt, a.endAt)}, {a.location}
        </p>
        <p className="text-sm text-text-2">{a.type}</p>
      </div>
      <div className="w-28 shrink-0 xl:w-36">
        <p className="mb-1.5 text-sm font-semibold">{over === 'Cancelled' ? over : spotsLabel(a, Boolean(over))}</p>
        {!over && <TearTabs confirmed={a.confirmed} capacity={a.capacity} height={12} />}
      </div>
    </li>
  )
}

export function Activities(): React.JSX.Element {
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [q, setQ] = useState('')
  const [past, setPast] = useState(false)
  const [start, setStart] = useState(() => weekOf(today()))
  const list = useQuery('activities.list', { q: q.trim() || undefined, includePast: true })
  const listing = view === 'list' || q.trim() !== '' // a search can match any month, so it answers as a list
  const rows = (list.data ?? []).filter((a) => past || q.trim() || a.endAt >= nowStamp())
  const page = useShowMore(rows, [q, past])
  const end = addDays(start, WEEKS * 7 - 1)
  return (
    <Page>
      <Masthead
        title="Activities"
        actions={
          <Button size="lg" asChild>
            <Link to="/admin/activities/new">New activity</Link>
          </Button>
        }
        sub={listing ? undefined : `${monthDay(start)} to ${monthDay(end)}`}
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
        <div className="relative w-56">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
          <Input
            data-page-search
            aria-label="Search activities"
            placeholder="Name or place"
            className="h-10 pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {listing ? (
          !q.trim() && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={past} onCheckedChange={(c) => setPast(!!c)} /> Show past activities
            </label>
          )
        ) : (
          <div className="ml-auto flex flex-wrap items-center gap-2">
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
          !listing ? (
            <Board start={start} weeks={WEEKS}>
              {(day) =>
                shifts
                  .filter((a) => a.startAt.startsWith(day))
                  .map((a) => (
                    <MiniPoster
                      key={a.id}
                      a={a}
                      look={state(a) ? 'past' : 'solid'}
                      note={state(a)}
                      to={`/admin/activities/${a.id}`}
                    />
                  ))
              }
            </Board>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title={q ? 'No activities match' : 'Nothing coming up'}
              description={q ? 'Try a different search.' : 'Add one so volunteers can sign up.'}
            />
          ) : (
            <>
              {groupBy(page.shown, (a) => weekOf(a.startAt)).map(([week, items]) => (
                <section
                  key={week}
                  aria-label={weekName(week)}
                  className="mt-6 grid grid-cols-1 gap-3"
                >
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="c-h2">{weekName(week)}</h2>
                    {weekName(week) !== weekRange(week) && <p className="text-sm text-text-2">{weekRange(week)}</p>}
                  </div>
                  <Sheet>
                    <ul className="divide-y">
                      {items.map((a) => (
                        <Line key={a.id} a={a} />
                      ))}
                    </ul>
                  </Sheet>
                </section>
              ))}
              <ShowMore page={page} noun="activities" className="mt-6" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
