/**
 * PROTOTYPE, throwaway. Question: how should the sign-up use icons, the Turnout mark and motion?
 * The flow itself (pick a shift → plan → goal → account) was settled on 2026-12-13 and stays; only the look changes.
 * Archived after the verdict: these files ran on /signup?variant=A|B|C in the app; they no longer compile here.
 * Nothing here writes: finishing a variant shows what it WOULD create.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useQuery } from '@/lib/hooks'
import type { Activity } from '@shared/types'
import VariantA, { name as nameA } from './variant-a'
import VariantB, { name as nameB } from './variant-b'
import VariantC, { name as nameC } from './variant-c'

/** What every variant gets, and what it hands back when the person finishes. */
export interface ProtoProps {
  /** Open shifts, the same deck the real sign-up shows. */
  deck: Activity[]
  /** Call at the end with everything the flow collected; the host shows it instead of creating an account. */
  onDone: (state: Record<string, unknown>) => void
}

const VARIANTS = [
  { key: 'A', name: nameA, C: VariantA },
  { key: 'B', name: nameB, C: VariantB },
  { key: 'C', name: nameC, C: VariantC }
]

export default function SignupLookPrototype(): React.JSX.Element {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const deck = useQuery('activities.preview')
  const [done, setDone] = useState<Record<string, unknown> | null>(null)
  const i = Math.max(0, VARIANTS.findIndex((v) => v.key === params.get('variant')))
  const v = VARIANTS[i]
  const go = (d: number): void => {
    setDone(null)
    navigate(`/signup?variant=${VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length].key}`, { replace: true })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, [contenteditable]') || !e.altKey) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      {done ? (
        <div className="grid min-h-svh place-items-center p-8">
          <div className="w-full max-w-lg rounded-2xl border bg-card p-6">
            <p className="text-sm font-medium">Prototype: nothing was saved. This is what the flow collected.</p>
            <pre className="mt-3 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(done, null, 2)}</pre>
            <button className="mt-4 text-sm underline underline-offset-4" onClick={() => setDone(null)}>
              Run it again
            </button>
          </div>
        </div>
      ) : deck.data ? (
        <v.C key={v.key} deck={deck.data} onDone={setDone} />
      ) : null}
      {/* Switcher: Alt+←/→ (plain arrows belong to the variants' own choices). Not part of the design. */}
      <div
        data-prototype-switcher
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-900 px-1.5 py-1 text-xs text-white shadow-lg"
      >
        <button aria-label="Previous variant" className="grid size-7 place-items-center rounded-full hover:bg-white/15" onClick={() => go(-1)}>
          <ChevronLeft className="size-4" />
        </button>
        <span className="px-2 tabular-nums">
          {v.key} ({v.name})
        </span>
        <button aria-label="Next variant" className="grid size-7 place-items-center rounded-full hover:bg-white/15" onClick={() => go(1)}>
          <ChevronRight className="size-4" />
        </button>
      </div>
    </>
  )
}
