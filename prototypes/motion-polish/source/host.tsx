/**
 * PROTOTYPE, throwaway. Question: how should Turnout's volunteer home and its shift sheet look and move?
 * Variants on the real /dashboard route (#/dashboard?variant=A|B|C|D), only in a `--mode prototype` build.
 * A is the current page, untouched. The pick sticks for the session, so the sign-in entrance shows the chosen one.
 * Alt+← / Alt+→ cycle variants. Nothing here writes beyond what the real page already does (sign up / leave).
 */
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { VolunteerDashboard } from '@/pages/volunteer/dashboard'
import VariantB, { name as nameB } from './variant-b'
import VariantC, { name as nameC } from './variant-c'
import VariantD, { name as nameD } from './variant-d'

const VARIANTS = [
  { key: 'A', name: 'Current', C: VolunteerDashboard },
  { key: 'B', name: nameB, C: VariantB },
  { key: 'C', name: nameC, C: VariantC },
  { key: 'D', name: nameD, C: VariantD }
]

export default function MotionPrototype(): React.JSX.Element {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const asked = params.get('variant')
  if (asked) sessionStorage.setItem('proto-variant', asked)
  const key = asked ?? sessionStorage.getItem('proto-variant') ?? 'A'
  const i = Math.max(0, VARIANTS.findIndex((v) => v.key === key))
  const v = VARIANTS[i]!
  const go = (d: number): void =>
    void navigate(`/dashboard?variant=${VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length]!.key}`, { replace: true })

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input, textarea, [contenteditable]') || !e.altKey) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      <v.C key={v.key} />
      <div
        role="group"
        aria-label="Prototype variant"
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-foreground px-1.5 py-1 text-sm text-background shadow-lg"
      >
        <button type="button" aria-label="Previous variant" onClick={() => go(-1)} className="grid size-7 place-items-center rounded-full hover:bg-background/15">
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <span className="min-w-40 px-1 text-center tabular-nums">
          {v.key} ({v.name})
        </span>
        <button type="button" aria-label="Next variant" onClick={() => go(1)} className="grid size-7 place-items-center rounded-full hover:bg-background/15">
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </div>
    </>
  )
}
