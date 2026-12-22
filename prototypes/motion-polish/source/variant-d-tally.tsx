/**
 * PROTOTYPE (variant D). The hours tally, drawn in step with the number beside it: each approved stroke lands
 * the moment the counting figure passes its hour. Strokes grow with `scale` (never stroke-dashoffset), so they
 * stay on the compositor: the four uprights grow downward from the top, the slash grows from its start point.
 */
import { fmtHours, tallyUnit } from '@/lib/format'
import { motionMs } from '@/lib/motion'

type Mark = 'approved' | 'pending' | 'open'

export const TALLY_CSS = `
.d-stroke, .d-slash { transform-box: fill-box; }
.d-stroke { transform-origin: 50% 0; animation: d-stroke var(--vt-move) var(--ease-snappy) backwards; }
.d-slash { transform-origin: 0 100%; animation: d-slash var(--vt-move) var(--ease-snappy) backwards; }
@keyframes d-stroke { from { scale: 1 0; } }
@keyframes d-slash { from { scale: 0; } }
`

/** When mark i should start so it finishes as CountUp's quartic ease-out passes (i + 1) hours, in ms. */
const startFor = (i: number, unit: number, approved: number, offset: number): number => {
  const share = Math.min(1, ((i + 1) * unit) / approved)
  const crossed = motionMs('count-up') * (1 - (1 - share) ** 0.25)
  return Math.max(0, offset + crossed - motionMs('vt-move'))
}

export function DTally({
  approved,
  pending,
  goal,
  intro,
  offset
}: {
  approved: number
  pending: number
  goal: number
  intro: boolean
  /** The count-up's own start, so the strokes keep time with it. */
  offset: number
}): React.JSX.Element {
  const unit = tallyUnit(goal)
  const total = Math.max(5, Math.ceil(goal / unit / 5) * 5)
  const a = Math.floor(approved / unit)
  const p = Math.floor((approved + pending) / unit)
  const marks: Mark[] = Array.from({ length: total }, (_, i) => (i < a ? 'approved' : i < p ? 'pending' : 'open'))
  const groups = Array.from({ length: total / 5 }, (_, g) => marks.slice(g * 5, g * 5 + 5))
  const color = (m: Mark): string =>
    m === 'approved' ? 'var(--primary)' : m === 'pending' ? 'var(--pending-a)' : 'var(--track)'
  const draw = (i: number, m: Mark, slash: boolean): { className?: string; style?: React.CSSProperties } =>
    intro && m === 'approved'
      ? {
          className: slash ? 'd-slash' : 'd-stroke',
          style: { animationDelay: `${startFor(i, unit, approved, offset)}ms` }
        }
      : {}
  const left = Math.max(0, goal - approved)

  return (
    <div
      className="flex flex-wrap gap-x-3 gap-y-2"
      role="img"
      aria-label={`Tally: ${fmtHours(approved)} hours approved, ${fmtHours(pending)} waiting, ${fmtHours(left)} to go${unit > 1 ? `. Each mark is ${unit} hours` : ''}`}
    >
      {groups.map((g, gi) => (
        <svg key={gi} width="35" height="24" viewBox="0 0 58 40" className="overflow-visible" aria-hidden>
          {g[4] === 'open' && (
            <line x1={2} y1={32} x2={52} y2={8} stroke={color('open')} strokeWidth={5} strokeLinecap="round" />
          )}
          {g.slice(0, 4).map((m, i) => (
            <line
              key={i}
              x1={8 + i * 12}
              x2={8 + i * 12}
              y1={4}
              y2={36}
              stroke={color(m)}
              strokeWidth={6}
              strokeLinecap="round"
              {...draw(gi * 5 + i, m, false)}
            />
          ))}
          {g[4] !== 'open' && (
            <line
              x1={2}
              y1={32}
              x2={52}
              y2={8}
              stroke={color(g[4]!)}
              strokeWidth={5}
              strokeLinecap="round"
              {...draw(gi * 5 + 4, g[4]!, true)}
            />
          )}
        </svg>
      ))}
    </div>
  )
}
