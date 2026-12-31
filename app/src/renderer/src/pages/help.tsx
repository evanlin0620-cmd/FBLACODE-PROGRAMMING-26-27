/**
 * Help: the question box under the masthead, a typed question's answer below it, then every
 * topic in one panel where a chosen answer opens in place. Same matching (search) and same "Take me there" links as the current page.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import { Search } from 'lucide-react'
import { daysAsked, FAQS, search, type Faq, type HelpResult } from '@shared/help'
import { ShiftContact } from '@/components/contact'
import { closedLabel, fmtHours, fmtTime, hoursText, today } from '@/lib/format'
import { useQuery } from '@/lib/hooks'
import { longDay, Masthead, Page, Panel, spotsText, standing, TextLink } from '@/components/kit'

const SHORTCUTS = [
  ['Jump to search', '/'],
  ['Open help', '?'],
  ['Move to the next item', 'Tab'],
  ['Close a dialog or menu', 'Esc']
]

const Checking = (): React.JSX.Element => <p className="mb-3 text-base text-text-2">Checking…</p>

/** The person's own total, so "how many do I have left" gets a number. */
function MyTotal(): React.JSX.Element | null {
  const q = useQuery('dashboard.volunteer')
  const d = q.data
  if (!d) return q.loading ? <Checking /> : null
  const left = d.hourGoal - d.approvedHours
  return (
    <p className="mb-3 max-w-[65ch] text-base leading-relaxed font-semibold">
      You have {hoursText(d.approvedHours)} approved.{' '}
      {left > 0 ? `You need ${fmtHours(left)} more to reach your goal of ${fmtHours(d.hourGoal)}.` : `You have reached your goal of ${fmtHours(d.hourGoal)}.`}
      {d.pendingHours > 0 && ` ${hoursText(d.pendingHours)} ${d.pendingHours === 1 ? 'is' : 'are'} waiting for a coordinator.`}
    </p>
  )
}

/** The shifts on a day the question named, and which of them are yours. */
function ShiftsOn({ day }: { day: string }): React.JSX.Element | null {
  const admin = useUser().role === 'admin'
  const q = useQuery('activities.list', {})
  const list = q.data?.filter((a) => a.status === 'open' && a.startAt.startsWith(day)) // finished ones aren't in this list
  if (!list) return q.loading ? <Checking /> : null
  return (
    <div className="mb-4">
      <p className="text-base font-semibold">
        {list.length ? `${list.length} ${list.length === 1 ? 'shift' : 'shifts'} on ${longDay(day)}.` : `No ${day === today() ? 'more ' : ''}shifts are planned for ${longDay(day)}.`}
        {!admin && list.length > 0 && !list.some((a) => a.mySignup) && ` You’re not signed up for ${list.length === 1 ? 'it' : 'any of them'}.`}
      </p>
      {list.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {list.map((a) => (
            <li key={a.id} className="[overflow-wrap:anywhere]">
              <TextLink to={`${admin ? '/admin' : ''}/activities/${a.id}`}>{a.title}</TextLink>, {fmtTime(a.startAt)}, {closedLabel(a)?.toLowerCase() ?? spotsText(a)}
              {standing(a) && <strong className="font-semibold">. {standing(a)}</strong>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Answer({ faq }: { faq: Faq }): React.JSX.Element {
  return (
    <>
      <p className="max-w-[65ch] text-base leading-relaxed">{faq.answer}</p>
      {faq.link && (
        <Button variant="outline" className="mt-4" asChild>
          <Link to={faq.link}>Take me there</Link>
        </Button>
      )}
    </>
  )
}

export function HelpPage(): React.JSX.Element {
  const user = useUser()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  // A topic picked from a list opens as itself; only typed questions are searched.
  const [picked, setPicked] = useState<Faq | null>(null)
  // The topic opened in the list below.
  const [unfolded, setUnfolded] = useState<string | null>(null)
  const days = useMemo(() => (asked ? daysAsked(asked, today()) : []), [asked])
  const found = useMemo<HelpResult>(() => {
    const r = asked ? search(asked, user.role) : { faqs: [], sure: false }
    // "Anything on Saturday?": the day is all it understood, and the day's shifts are the likely answer.
    if (r.faqs.length || !days.length) return r
    return { faqs: FAQS.filter((f) => f.id === 'shifts-on-day' && f.roles.includes(user.role)), sure: false }
  }, [asked, days, user.role])
  const mine = FAQS.filter((f) => f.roles.includes(user.role))
  const groups = [...new Set(mine.map((f) => f.group))]
  const best = picked ?? found.faqs[0]
  const related = picked ? [] : found.faqs.slice(1)
  const tries =
    user.role === 'admin'
      ? ['find a Spanish translator', 'why can’t I delete a shift', 'export a report']
      : ['cancel a shift', 'how does the waitlist work', 'get a certificate']

  // Related questions sit under the answer, so bring a newly opened one back into view.
  const answerBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (picked) answerBox.current?.scrollIntoView({ block: 'nearest' })
  }, [picked])

  const ask = (e?: FormEvent, q = text): void => {
    e?.preventDefault()
    setText(q)
    setAsked(q.trim())
    setPicked(null)
  }
  const open = (f: Faq): void => {
    setText(f.question)
    setAsked('')
    setPicked({ ...f }) // a copy, so choosing the same topic again scrolls back to it
  }

  return (
    <Page>
      <Masthead
        title="Help & questions"
        sub="Ask in your own words. Answers come from the built-in guide and work offline."
      />
      <form onSubmit={ask} className="flex max-w-[680px] gap-3" role="search">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
          <Input
            data-page-search
            autoFocus
            aria-label="Ask a question"
            className="h-12 rounded-full pr-4 pl-10 text-base"
            placeholder={user.role === 'admin' ? 'e.g. how do I approve hours?' : 'e.g. how do I log my hours?'}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-12 px-6">
          Ask
        </Button>
      </form>

      {user.role === 'volunteer' && <ShiftContact className="mt-4 max-w-[680px]" />}

      <div ref={answerBox} aria-live="polite" className="max-w-[680px] scroll-my-6">
        {asked && !best && (
          <div className="mt-8">
            <p className="type-name">No answer matched “{asked}”.</p>
            <p className="mt-2 max-w-[62ch] text-sm text-text-2">
              Try one or two words, like “hours” or “password”, or choose a topic from the list below.
              {user.role === 'volunteer' && ' You can also ask your coordinator.'}
            </p>
          </div>
        )}
        {best && (
          <Panel key={best.id} className="mt-8 turnout-in p-6 duration-pop ease-snappy fade-in-0">
            {!picked && <p className="mb-2 text-sm text-text-2">{found.sure ? 'Best answer' : 'Did you mean'}</p>}
            <h2 className="type-name mb-3">{best.question}</h2>
            {best.id === 'hours-total' && <MyTotal />}
            {best.id === 'shifts-on-day' && days.map((d) => <ShiftsOn key={d} day={d} />)}
            <Answer faq={best} />
          </Panel>
        )}
        {related.length > 0 && (
          <div className="mt-5">
            <h2 className="mb-2 font-semibold">Related questions</h2>
            <div className="flex flex-wrap gap-2">
              {related.map((f) => (
                <Button key={f.id} variant="outline" size="sm" className="h-auto min-h-8 rounded-2xl py-1 text-left whitespace-normal" onClick={() => open(f)}>
                  {f.question}
                </Button>
              ))}
            </div>
          </div>
        )}
        {!asked && !picked && (
          <p className="mt-4 text-sm">
            Try:{' '}
            {tries.map((s, i) => (
              <span key={s}>
                {i > 0 && ', '}
                <button
                  type="button"
                  className="font-medium underline underline-offset-4 hover:decoration-2"
                  onClick={() => ask(undefined, s)}
                >
                  {s}
                </button>
              </span>
            ))}
          </p>
        )}
      </div>

      <div className="mt-10 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Panel className="max-w-[680px]">
          <div className="divide-y">
            {groups.map((g) => (
              <section key={g} aria-label={g} className="py-4">
                <h2 className="type-name px-5 pb-1">{g}</h2>
                <ul>
                  {mine
                    .filter((f) => f.group === g)
                    .map((f) => {
                      const shown = unfolded === f.id
                      return (
                        <li key={f.id}>
                          <button
                            type="button"
                            aria-expanded={shown}
                            onClick={() => setUnfolded(shown ? null : f.id)}
                            className={cn(
                              'w-full px-5 py-2 text-left text-sm hover:bg-accent focus-visible:-outline-offset-2',
                              shown && 'font-bold'
                            )}
                          >
                            {f.question}
                          </button>
                          {shown && (
                            <div className="turnout-in px-5 pt-1 pb-4 duration-pop ease-snappy fade-in-0">
                              <Answer faq={f} />
                            </div>
                          )}
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
          </div>
        </Panel>

        <Panel className="max-w-[680px] p-6">
          <h2 className="type-name">Keyboard shortcuts</h2>
          <dl className="mt-2 divide-y">
            {SHORTCUTS.map(([label, key]) => (
              <div key={key} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <dt>{label}</dt>
                <dd>
                  <kbd className="rounded-md bg-background px-2 py-1 font-mono text-xs">{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </Page>
  )
}
