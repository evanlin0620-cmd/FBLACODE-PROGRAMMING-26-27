/** PROTOTYPE variant G, Find a shift: pick a day on four weeks, pick kinds, then a wall of flyers that resettles. */
import { useState } from 'react'
import { Check, Search, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState, Loader, ShowMore } from '@/components/page'
import { TYPE_STYLE } from '@/lib/activity-style'
import { useQuery, useShowMore } from '@/lib/hooks'
import { today } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ACTIVITY_TYPES, type ActivityType } from '@shared/types'
import { Masthead, Page, Poster, Reasons, Ruler, Wall, addDays, longDay } from '../kit'

/** The colour key: what each colour means, and a press to see only that kind. */
export function TypeKey({
  on,
  onChange
}: {
  on: ReadonlySet<ActivityType>
  onChange: (next: Set<ActivityType>) => void
}): React.JSX.Element {
  return (
    <div role="group" aria-label="Kind of activity" className="-ml-1.5 grid grid-cols-4 gap-x-1.5 gap-y-1">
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
              'flex min-h-9 items-center gap-2 rounded-xl py-1 pr-3 pl-1.5 text-left text-sm font-medium',
              sel ? 'c-paper font-semibold shadow-[var(--lift-1)]' : 'text-text-2 hover:bg-secondary/70 hover:text-foreground'
            )}
          >
            <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg', !sel && 'bg-[var(--p)] text-[var(--i)]')}>
              {sel ? <Check className="size-4" aria-hidden /> : <Icon className="size-4" strokeWidth={1.6} aria-hidden />}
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
            <div className="relative w-56 max-lg:w-48">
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
              <SelectTrigger aria-label="Date" className="h-10! w-34">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any time</SelectItem>
                <SelectItem value="7">Next 7 days</SelectItem>
                <SelectItem value="30">Next 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={skill} onValueChange={setSkill}>
              <SelectTrigger aria-label="Skill needed" className="h-10! w-34">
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
      <Ruler days={when === '7' ? 8 : when === '30' ? 31 : 28} shifts={kinds} picked={day} onPick={setDay} />
      <div className="mt-4"><TypeKey on={types} onChange={setTypes} /></div>
      <div className="mt-5 flex min-h-9 items-center gap-4 text-sm">
        <h2 className="c-h2" aria-live="polite">
          {list.data && <>{found.length} {found.length === 1 ? 'shift' : 'shifts'}{day && ` on ${longDay(day)}`}</>}
        </h2>
        {filtered && <Button variant="outline" size="sm" onClick={clear}>Show everything</Button>}
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="ml-auto w-44" aria-label="Sort shifts"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="soonest">Soonest first</SelectItem>
            <SelectItem value="spots">Most spots left</SelectItem>
          </SelectContent>
        </Select>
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
              <Wall className="mt-4 grid grid-cols-2 gap-x-6 gap-y-8 min-[1200px]:grid-cols-3">
                {page.shown.map((a) => {
                  const r = recs.get(a.id)
                  return (
                    <div key={a.id} data-wall={a.id} className="flex min-w-0">
                      <Poster a={a} to={`/activities/${a.id}`} flag={r && 'Suggested'} onJoin={reload} className="flex-1">
                        {r ? <Reasons r={r} /> : a.skills.length > 0 && <p>Helps to know: {a.skills.map((s) => s.name).join(', ')}</p>}
                      </Poster>
                    </div>
                  )
                })}
              </Wall>
              <ShowMore page={page} noun="shifts" className="mt-6" />
            </>
          )
        }
      </Loader>
    </Page>
  )
}
