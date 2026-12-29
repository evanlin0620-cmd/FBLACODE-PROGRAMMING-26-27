/** PROTOTYPE variant G, Activities: five weeks of calendar that you page through, or the same shifts as a list. */
import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { useQuery, useShowMore } from '@/lib/hooks'
import { TYPE_STYLE } from '@/lib/activity-style'
import { cn } from '@/lib/utils'
import { fmtRange, nowStamp, today } from '@/lib/format'
import { spotsLabel } from '../../spots'
import type { Activity, ActivityType } from '@shared/types'
import { Board, DateMark, Masthead, MiniPoster, Page, Sheet, Switch, TearTabs, addDays, groupBy, monthDay, weekName, weekOf, weekRange } from '../kit'

const WEEKS = 5

function state(a: Activity): string | undefined {
  return a.status === 'cancelled' ? 'Cancelled' : a.endAt < nowStamp() ? 'Finished' : undefined
}

/** The kind's paper with the day on it, its icon beside the day (and the kind in words for screen readers). */
export function DateChip({ type, stamp }: { type: ActivityType; stamp: string }): React.JSX.Element {
  const { Icon } = TYPE_STYLE[type]
  return (
    <span className="c-paper c-block flex w-[7.5rem] shrink-0 items-center justify-between gap-2 px-3 py-2.5">
      <DateMark stamp={stamp} size="2.25rem" />
      <Icon className="size-5 shrink-0 opacity-80" strokeWidth={1.5} aria-hidden />
      <span className="sr-only">{type}</span>
    </span>
  )
}

/** One shift on a line: date, name, how full. */
function Line({ a }: { a: Activity }): React.JSX.Element {
  const over = state(a)
  return (
    <li data-poster={a.type} className="relative grid grid-cols-[auto_minmax(0,1fr)_9rem] items-center gap-x-4 px-4 py-3 hover:bg-accent min-[1200px]:grid-cols-[auto_minmax(0,1fr)_12rem] min-[1200px]:gap-x-5">
      <DateChip type={a.type} stamp={a.startAt} />
      <div className="min-w-0">
        <h3 className="text-base font-semibold [overflow-wrap:anywhere]">
          <Link to={`/admin/activities/${a.id}`} className="after:absolute after:inset-0">
            {a.title}
          </Link>
        </h3>
        <p className="text-sm text-text-2 tabular-nums">{fmtRange(a.startAt, a.endAt)}</p>
        <p className="text-sm text-text-2 [overflow-wrap:anywhere]">{a.location}</p>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold tabular-nums">
          {over === 'Cancelled' ? over : spotsLabel(a, Boolean(over))}
        </p>
        {!over && (
          <div className="mt-3.5 [&_.c-tabs]:px-0!">
            <TearTabs confirmed={a.confirmed} capacity={a.capacity} height={12} />
          </div>
        )}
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
      >
        {listing ? 'Activities' : `${monthDay(start)} to ${monthDay(end)}`}
      </Masthead>
      <div className={cn('mb-6 flex flex-wrap items-center gap-3', listing && 'min-h-10')} role="search">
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
        <div className="relative w-64 max-[1099px]:w-48">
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
          <div className="ml-auto flex items-center gap-2">
            {start !== weekOf(today()) && (
              <Button variant="ghost" onClick={() => setStart(weekOf(today()))}>
                Back to today
              </Button>
            )}
            <Button variant="outline" onClick={() => setStart(addDays(start, -28))}>
              <ArrowLeft aria-hidden /> <span className="max-[1099px]:sr-only">Earlier</span>
            </Button>
            <Button variant="outline" onClick={() => setStart(addDays(start, 28))}>
              <span className="max-[1099px]:sr-only">Later</span> <ArrowRight aria-hidden />
            </Button>
          </div>
        )}
      </div>
      <Loader query={list} skeleton="table">
        {(shifts) =>
          !listing ? (
            <Board start={start} weeks={WEEKS}>
              {(day) => (
                <div className="min-h-20 space-y-2">
                  {shifts
                    .filter((a) => a.startAt.startsWith(day))
                    .map((a) => (
                      <MiniPoster
                        key={a.id}
                        a={a}
                        look={state(a) ? 'past' : 'solid'}
                        note={state(a)}
                        to={`/admin/activities/${a.id}`}
                      />
                    ))}
                </div>
              )}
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
                <section key={week} aria-label={weekName(week)} className="mt-8 first-of-type:mt-0">
                  <div className="mb-3 flex items-baseline gap-3">
                    <h2 className="text-lg font-bold tracking-tight">{weekName(week)}</h2>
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
