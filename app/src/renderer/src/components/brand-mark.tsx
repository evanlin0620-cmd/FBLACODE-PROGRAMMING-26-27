import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * The Turnout mark, "Room for one more": four tally bars of different heights, like people standing together, in the
 * current text colour, and the fifth stroke rising across them in green, in its own channel. The fifth is you.
 * Same geometry as build/brand/make.mjs. Light on dark (the dark theme, the green frame) the bars thin from 30 to 28, as they read heavier.
 */
const BARS = ['M53 63V213', 'M103 43V213', 'M153 61V213', 'M203 35V213']
const SWEEP = 'M25 153Q128 141 231 78'

export function BrandMark({
  size,
  className,
  stroke = 'var(--primary)',
  reversed = 'auto',
  draw
}: {
  size: number
  className?: string
  /** The fifth stroke's colour; the bars use the current text colour. */
  stroke?: string
  /** 'auto' thins the bars when they are light on dark (--mark-bar); false for marks that sit on paper in both themes (the certificate). */
  reversed?: 'auto' | false
  /** Draws it like a tally: when each bar starts, then the stroke that crosses them, in ms. */
  draw?: number[]
}): React.JSX.Element {
  const channel = 'mark' + useId().replace(/[^a-zA-Z0-9]/g, '') // React ids carry punctuation that url(#…) rejects
  // One window uncovers the stroke and its channel together, so the bars are whole until it crosses them.
  const pen = draw && `url(#${channel}-pen)`
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      aria-hidden
    >
      <defs>
        {draw && (
          <clipPath id={`${channel}-pen`}>
            <rect width="256" height="256" className="animate-strike" style={{ animationDelay: `${draw[BARS.length]}ms` }} />
          </clipPath>
        )}
        <mask id={channel} maskUnits="userSpaceOnUse">
          <rect width="256" height="256" fill="#fff" />
          <path d={SWEEP} fill="none" stroke="#000" strokeWidth={64} strokeLinecap="round" clipPath={pen} />
        </mask>
      </defs>
      <g
        mask={`url(#${channel})`}
        stroke="currentColor"
        strokeLinecap="round"
        className={reversed === 'auto' ? '[stroke-width:var(--mark-bar)]' : '[stroke-width:30]'}
      >
        {BARS.map((d, i) => (
          <path key={d} d={d} className={draw && 'origin-bottom animate-tally [transform-box:fill-box]'} style={draw && { animationDelay: `${draw[i]}ms` }} />
        ))}
      </g>
      <path d={SWEEP} fill="none" stroke={stroke} strokeWidth={32} strokeLinecap="round" clipPath={pen} />
    </svg>
  )
}
