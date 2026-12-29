/**
 * PROTOTYPE variant G, help: the question box first, the answer on a sheet, every topic on its own sheet of rows.
 * Same matching (search) and same "Take me there" links as the current page.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import { FAQS, search, type Faq, type HelpResult } from '@shared/help'
import { Masthead, Page, Section, Sheet } from './kit'

const SHORTCUTS = [
  ['Jump to search', '/'],
  ['Open help', '?'],
  ['Move to the next item', 'Tab'],
  ['Close a dialog or menu', 'Esc']
]

function AnswerCard({ faq, label }: { faq: Faq; label?: 'Best answer' | 'Did you mean' }): React.JSX.Element {
  return (
    <Sheet className="p-6">
      {label && <p className="text-sm font-semibold">{label}</p>}
      <h2 className={cn('c-title', label && 'mt-1.5')}>{faq.question}</h2>
      <p className="mt-3 max-w-[65ch] text-base leading-relaxed">{faq.answer}</p>
      {faq.link && (
        <Button variant="outline" className="mt-5" asChild>
          <Link to={faq.link}>
            Take me there
          </Link>
        </Button>
      )}
    </Sheet>
  )
}

export function HelpPage(): React.JSX.Element {
  const user = useUser()
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  // A topic picked from a list opens as itself; only typed questions are searched.
  const [picked, setPicked] = useState<Faq | null>(null)
  const found = useMemo<HelpResult>(
    () => (asked ? search(asked, user.role) : { faqs: [], sure: false }),
    [asked, user.role]
  )
  const mine = FAQS.filter((f) => f.roles.includes(user.role))
  const groups = [...new Set(mine.map((f) => f.group))]
  const best = picked ?? found.faqs[0]
  const related = picked ? [] : found.faqs.slice(1)
  const tries =
    user.role === 'admin'
      ? ['find a Spanish translator', 'why can’t I delete an activity', 'export a report']
      : ['cancel a shift', 'how does the waitlist work', 'get a certificate']

  // The topic list is below the answer, so bring a newly opened answer back into view.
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
      <form onSubmit={ask} className="flex gap-3" role="search">
        <Input
          data-page-search
          autoFocus
          aria-label="Ask a question"
          className="h-12 flex-1 text-base"
          placeholder={user.role === 'admin' ? 'e.g. how do I approve hours?' : 'e.g. how do I log my hours?'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" className="h-12 px-7 text-base">
          Ask
        </Button>
      </form>

      <div ref={answerBox} aria-live="polite" className="mt-6 scroll-my-6">
        {asked && !best && (
          <Sheet className="p-6">
            <p className="c-title [overflow-wrap:anywhere]">No answer matched “{asked}”.</p>
            <p className="mt-3 max-w-[62ch] text-base text-text-2">
              Try one or two words, like “hours” or “password”, or choose a topic from the list below.
              {user.role === 'volunteer' && ' You can also ask your coordinator.'}
            </p>
          </Sheet>
        )}
        {best && (
          <AnswerCard
            key={best.id}
            faq={best}
            label={picked ? undefined : found.sure ? 'Best answer' : 'Did you mean'}
          />
        )}
        {related.length > 0 && (
          <Section title="Related questions">
            <div className="flex flex-wrap gap-2">
              {related.map((f) => (
                <Button key={f.id} variant="outline" size="sm" onClick={() => open(f)}>
                  {f.question}
                </Button>
              ))}
            </div>
          </Section>
        )}
        {!asked && !picked && (
          <p className="text-sm">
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

      <Section title="All topics">
        <div className="columns-1 gap-x-6 min-[900px]:columns-2">
          {groups.map((g) => (
            <section key={g} aria-label={g} className="mb-6 break-inside-avoid pb-px">
              <Sheet>
                <h3 className="px-5 pt-4 pb-2 text-base font-bold">{g}</h3>
                <ul className="divide-y border-t">
                  {mine
                    .filter((f) => f.group === g)
                    .map((f) => (
                      <li key={f.id}>
                        <button
                          type="button"
                          aria-current={best?.id === f.id ? 'true' : undefined}
                          onClick={() => open(f)}
                          className="w-full px-5 py-3 text-left text-sm hover:bg-accent focus-visible:-outline-offset-2 aria-[current=true]:bg-muted aria-[current=true]:font-semibold"
                        >
                          {f.question}
                        </button>
                      </li>
                    ))}
                </ul>
              </Sheet>
            </section>
          ))}
        </div>
      </Section>

      <Section title="Keyboard shortcuts">
        <Sheet className="max-w-md">
          <dl className="divide-y">
            {SHORTCUTS.map(([label, key]) => (
              <div key={key} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <dt>{label}</dt>
                <dd>
                  <kbd className="rounded-md border bg-muted px-2 py-0.5 font-mono text-xs">{key}</kbd>
                </dd>
              </div>
            ))}
          </dl>
        </Sheet>
      </Section>
    </Page>
  )
}
