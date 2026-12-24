/**
 * Help & questions: type a question in your own words and get the best matching
 * answers from the offline guide, or browse every topic for your role.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageBody, PageHeader, Panel } from '@/components/page'
import { Pill } from '@/components/status'
import { useUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import { FAQS, search, type Faq, type HelpResult } from '@shared/help'

const SHORTCUTS = [
  ['Jump to search', '/'],
  ['Open help', '?'],
  ['Move to the next item', 'Tab'],
  ['Close a dialog or menu', 'Esc']
]

function AnswerCard({ faq, label }: { faq: Faq; label?: 'Best answer' | 'Did you mean' }): React.JSX.Element {
  return (
    // Asking is often an Enter press, so the new answer only fades (no slide) and stays quick.
    <article className="turnout-in rounded-2xl border bg-card p-5 duration-pop ease-snappy fade-in-0">
      {label && <Pill tone={label === 'Best answer' ? 'green' : 'gray'}>{label}</Pill>}
      <h2 className={cn('text-lg font-medium', label && 'mt-3')}>{faq.question}</h2>
      <p className="mt-2 max-w-[65ch] leading-relaxed">{faq.answer}</p>
      {faq.link && (
        <Button variant="secondary" size="sm" className="mt-4" asChild>
          <Link to={faq.link}>
            Take me there <ArrowRight aria-hidden />
          </Link>
        </Button>
      )}
    </article>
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
    <>
      <PageHeader
        title="Help & questions"
        subtitle="Ask in your own words. Answers come from the built-in guide and work offline."
      />
      <PageBody>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            <form onSubmit={ask} className="flex gap-2" role="search">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  data-page-search
                  autoFocus
                  aria-label="Ask a question"
                  className="h-10 pl-9"
                  placeholder={
                    user.role === 'admin'
                      ? 'e.g. how do I approve hours?'
                      : 'e.g. how do I log my hours?'
                  }
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
              <Button type="submit" className="h-10">
                Ask
              </Button>
            </form>
            <div ref={answerBox} aria-live="polite" className="scroll-my-6 space-y-5">
              {asked && !best && (
                <div className="rounded-xl border border-dashed p-6">
                  <p className="font-medium">No answer matched “{asked}”.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try one or two words, like “hours” or “password”, or choose a topic from the list
                    below.{user.role === 'volunteer' && ' You can also ask your coordinator.'}
                  </p>
                </div>
              )}
              {best && (
                <AnswerCard
                  key={best.id}
                  faq={best}
                  label={picked ? undefined : found.sure ? 'Best answer' : 'Did you mean'}
                />
              )}
              {related.length > 0 && (
                <div>
                  <h2 className="mb-2 text-lg font-medium">Related questions</h2>
                  <div className="flex flex-wrap gap-2">
                    {related.map((f) => (
                      <Button
                        key={f.id}
                        variant="outline"
                        size="sm"
                        onClick={() => open(f)}
                      >
                        {f.question}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {!asked && !picked && (
                <p className="text-sm text-muted-foreground">
                  Try:{' '}
                  {(user.role === 'admin'
                    ? [
                        'find a Spanish translator',
                        'why can’t I delete an activity',
                        'export a report'
                      ]
                    : ['cancel a shift', 'how does the waitlist work', 'get a certificate']
                  ).map((s, i) => (
                    <span key={s}>
                      {i > 0 && ', '}
                      <button
                        type="button"
                        className="text-primary underline underline-offset-3 transition-opacity duration-feedback hover:decoration-2 not-focus-visible:active:text-foreground not-focus-visible:active:opacity-70"
                        onClick={() => ask(undefined, s)}
                      >
                        {s}
                      </button>
                    </span>
                  ))}
                </p>
              )}
            </div>
            <Panel title="All topics">
              <div className="-mb-5 gap-x-6 sm:columns-2">
                {groups.map((g) => (
                  <section key={g} aria-label={g} className="break-inside-avoid pb-5">
                    <h3 className="text-sm font-medium">{g}</h3>
                    <ul className="-mx-2 mt-1 space-y-0.5">
                      {mine
                        .filter((f) => f.group === g)
                        .map((f) => (
                          <li key={f.id}>
                            {/* A row presses with a colour, not a scale, so its text never shifts under the pointer. */}
                            <Button
                              type="button"
                              variant="ghost"
                              aria-current={best?.id === f.id ? 'true' : undefined}
                              className="h-auto w-full justify-start rounded-md px-2 py-1.5 text-left font-normal whitespace-normal text-text-2 hover:bg-muted active:scale-100! not-focus-visible:active:bg-foreground/10 aria-current:bg-accent aria-current:font-medium aria-current:text-foreground"
                              onClick={() => open(f)}
                            >
                              {f.question}
                            </Button>
                          </li>
                        ))}
                    </ul>
                  </section>
                ))}
              </div>
            </Panel>
          </div>

          <div>
            <Panel title="Keyboard shortcuts">
              <dl className="space-y-2 text-sm">
                {SHORTCUTS.map(([label, key]) => (
                  <div key={key} className="flex items-center justify-between">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>
                      <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {key}
                      </kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </div>
      </PageBody>
    </>
  )
}
