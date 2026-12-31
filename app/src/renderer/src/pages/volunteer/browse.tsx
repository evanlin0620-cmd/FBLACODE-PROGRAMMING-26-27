/** Find a shift: the colour key as a filter, four weeks on one line, then every flyer in date order. */
import { useLocation } from 'react-router'
import { Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { useKept, useQuery, useShowMore } from '@/lib/hooks'
import { today } from '@/lib/format'
import { type ActivityType } from '@shared/types'
import { Flyers, Masthead, Page, Flyer, Reasons, Ruler, addDays, longDay, TypeKey } from '@/components/kit'

/** Pressing Find a shift again, already here, starts it afresh: that is a new history entry. */
export function BrowseActivities(): React.JSX.Element {
  return <Browse key={useLocation().key} />
}

function Browse(): React.JSX.Element {
  const [q, setQ] = useKept('q', '')
  const [when, setWhen] = useKept('when', 'any')
  const [sort, setSort] = useKept('sort', 'soonest')
  const [skill, setSkill] = useKept('skill', 'any')
  const [types, setTypes] = useKept<ReadonlySet<ActivityType>>('types', new Set())
  const [day, setDay] = useKept<string | null>('day', null)
  const skills = useQuery('skills.list')
  const home = useQuery('dashboard.volunteer')
  const list = useQuery('activities.list', {
    from: when === 'any' ? undefined : today(),
    to: when === 'any' ? undefined : addDays(today(), Number(when)),
    q: q.trim() || undefined,
    skillId: skill === 'any' ? undefined : Number(skill)
  })
  const kinds = (list.data ?? []).filter((a) => types.size === 0 || types.has(a.type))
  const found = kinds.filter((a) => !day || a.startAt.startsWith(day))
  if (sort === 'spots') found.sort((a, b) => b.capacity - b.confirmed - (a.capacity - a.confirmed))
  const page = useShowMore(found, [q, skill, [...types], day, when, sort], 48)
  const recs = new Map(home.data?.recommendations.map((r) => [r.activity.id, r]))
  const filtered = Boolean(when !== 'any' || q || day || types.size || skill !== 'any')
  const clear = (): void => {
    setQ('')
    setWhen('any')
    setSkill('any')
    setTypes(new Set())
    setDay(null)
  }
  const reload = (): Promise<unknown> => Promise.all([list.reload(), home.reload()])

  return (
    <Page>
      <Masthead
        title="Find a shift"
        // The first flyers' buttons have to show without scrolling, even in the smallest window.
        className="pt-8 pb-5 [@media(max-height:720px)]:pt-4 [@media(max-height:720px)]:pb-3"
        actions={
          <div role="search" className="relative w-72 max-lg:w-64">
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
        }
      />
      <TypeKey on={types} onChange={setTypes} />
      <div className="mt-4 max-lg:mt-1.5">
        <Ruler days={when === '7' ? 8 : when === '30' ? 31 : 28} shifts={kinds} picked={day} onPick={setDay} />
      </div>
      <div className="mt-4 mb-5 flex min-h-9 flex-wrap items-center gap-2 max-lg:mt-1.5 max-lg:mb-3">
        <p className="mr-2 text-lg font-bold tracking-tight" aria-live="polite">
          {list.data && (
            <>
              {found.length} {found.length === 1 ? 'shift' : 'shifts'}
              {day && ` on ${longDay(day)}`}
            </>
          )}
        </p>
        {filtered && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Show everything
          </Button>
        )}
        <div className="ml-auto flex gap-2 max-md:ml-0 max-md:flex-wrap">
          <Select value={when} onValueChange={(v) => { setWhen(v); setDay(null) }}>
            <SelectTrigger aria-label="Date" className="w-36 rounded-full px-4">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any time</SelectItem>
              <SelectItem value="7">Next 7 days</SelectItem>
              <SelectItem value="30">Next 30 days</SelectItem>
            </SelectContent>
          </Select>
          <Select value={skill} onValueChange={setSkill}>
            <SelectTrigger aria-label="Skill needed" className="w-36 rounded-full px-4">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any skill</SelectItem>
              {skills.data?.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-40 rounded-full px-4" aria-label="Sort shifts">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="soonest">Soonest first</SelectItem>
              <SelectItem value="spots">Most spots left</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Loader query={list}>
        {() =>
          found.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<SearchX />}
              title={filtered ? 'No shifts match' : 'No upcoming shifts'}
              description={filtered ? 'Try another day, type or search.' : 'Check back soon for new ones.'}
              action={filtered ? <Button onClick={clear}>Show everything</Button> : undefined}
            />
          ) : (
            <>
              <Flyers>
                {page.shown.map((a) => {
                  const r = recs.get(a.id)
                  return (
                    <Flyer
                      key={a.id}
                      a={a}
                      to={`/activities/${a.id}`}
                      preview={a}
                      level="h2"
                      onJoin={reload}
                    >
                      {r ? (
                        <Reasons r={r} lead />
                      ) : (
                        a.skills.length > 0 && <p>Helps to know: {a.skills.map((s) => s.name).join(', ')}</p>
                      )}
                    </Flyer>
                  )
                })}
              </Flyers>
              <ShowMore page={page} noun="shifts" className="mt-6" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
