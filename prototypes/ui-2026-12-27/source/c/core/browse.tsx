/** PROTOTYPE variant C, Find a shift: a four-week ruler, the colour key as the filter, then flyers week by week. */
import { useState } from 'react'
import { Check, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { SignupButton } from '@/components/activity'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useShowMore } from '@/lib/hooks'
import { today } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ACTIVITY_TYPES, type ActivityType } from '@shared/types'
import { Masthead, Page, Poster, Reasons, Ruler, addDays, groupBy, longDay, weekName, weekOf, weekRange } from '../kit'

/** The colour key: what each colour means, and a press to see only that kind. */
export function TypeKey({
  on,
  onChange
}: {
  on: ReadonlySet<ActivityType>
  onChange: (next: Set<ActivityType>) => void
}): React.JSX.Element {
  return (
    <div role="group" aria-label="Kind of activity" className="grid grid-cols-4 gap-1 min-[1230px]:grid-cols-8">
      {ACTIVITY_TYPES.map((t) => {
        const { Icon } = TYPE_STYLE[t]
        const sel = on.has(t)
        return (
          <button
            key={t}
            type="button"
            data-poster={t}
            aria-pressed={sel}
            onClick={() => {
              const next = new Set(on)
              if (!next.delete(t)) next.add(t)
              onChange(next)
            }}
            className={cn(
              'flex min-h-9 min-w-0 items-center gap-1.5 rounded-full py-1.5 pr-2 pl-1.5 text-left text-sm font-semibold tracking-tight hover:underline',
              sel ? 'c-paper' : 'bg-card text-text-2 hover:bg-accent'
            )}
          >
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', !sel && 'bg-[var(--p)] text-[var(--i)]')}>
              {sel ? <Check className="size-4" aria-hidden /> : <Icon className="size-3.5" aria-hidden />}
            </span>
            {t}
          </button>
        )
      })}
    </div>
  )
}

export function Browse(): React.JSX.Element {
  const [q, setQ] = useState('')
  const [when, setWhen] = useState('any')
  const [sort, setSort] = useState('soonest')
  const [skill, setSkill] = useState('any')
  const [types, setTypes] = useState<ReadonlySet<ActivityType>>(new Set())
  const [day, setDay] = useState<string | null>(null)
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
  const groups = groupBy(page.shown, (a) => sort === 'spots' ? 'spots' : weekOf(a.startAt))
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
        actions={
          <div role="search" className="flex flex-wrap gap-2">
            <div className="relative w-64 max-lg:w-52">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
              <Input
                data-page-search
                aria-label="Search shifts"
                placeholder="Name or place"
                className="h-10 pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <Select value={when} onValueChange={(v) => { setWhen(v); setDay(null) }}>
              <SelectTrigger aria-label="Date" className="h-10! w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any time</SelectItem>
                <SelectItem value="7">Next 7 days</SelectItem>
                <SelectItem value="30">Next 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger aria-label="Skill needed" className="h-10! w-40 max-lg:w-36">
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
          </div>
        }
      />
      <TypeKey on={types} onChange={setTypes} />
      <div className="mt-4 max-lg:mt-3">
        <Ruler days={when === '7' ? 8 : when === '30' ? 31 : 28} shifts={kinds} picked={day} onPick={setDay} />
      </div>
      <div className="mt-2 flex min-h-9 items-center gap-4 border-t border-input pt-2 text-sm">
        <p aria-live="polite">
          {list.data && (
            <>
              <b className="font-semibold">
                {found.length} {found.length === 1 ? 'shift' : 'shifts'}
              </b>
              {day && ` on ${longDay(day)}`}
            </>
          )}
        </p>
        {filtered && (
          <Button variant="outline" size="sm" onClick={clear}>
            Show everything
          </Button>
        )}
        <label className="ml-auto flex items-center gap-2">
          Sort
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-40" aria-label="Sort activities">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="soonest">Soonest first</SelectItem>
              <SelectItem value="spots">Most spots left</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>

      <Loader query={list}>
        {() =>
          found.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<SearchX />}
              title={filtered ? 'No shifts match' : 'No upcoming shifts'}
              description={filtered ? 'Try another day, kind or search.' : 'Check back soon for new ones.'}
              action={filtered ? <Button onClick={clear}>Show everything</Button> : undefined}
            />
          ) : (
            <>
              {groups.map(([week, items]) => (
                <section
                  key={week}
                  aria-label={week === 'spots' ? 'Most spots left' : weekName(week)}
                  className={cn('mt-4 mb-9', week !== 'spots' && 'grid grid-cols-[8.5rem_minmax(0,1fr)] gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]')}
                >
                  {week !== 'spots' && <div className="sticky top-6 self-start">
                    <h2 className="text-2xl leading-none font-bold tracking-tight lg:text-3xl">{weekName(week)}</h2>
                    {weekName(week) !== weekRange(week) && <p className="mt-2 text-sm text-text-2">{weekRange(week)}</p>}
                  </div>}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
                    {items.map((a) => {
                      const r = recs.get(a.id)
                      return (
                        <Poster
                          key={a.id}
                          wide
                          a={a}
                          to={`/activities/${a.id}`}
                          flag={r && 'Suggested'}
                          action={a.mySignup ? undefined : <SignupButton activity={a} onChange={reload} size="sm" />}
                        >
                          {r ? (
                            <Reasons r={r} />
                          ) : (
                            a.skills.length > 0 && <p>Helps to know: {a.skills.map((s) => s.name).join(', ')}</p>
                          )}
                        </Poster>
                      )
                    })}
                  </div>
                </section>
              ))}
              <ShowMore page={page} noun="shifts" className="mt-6" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
