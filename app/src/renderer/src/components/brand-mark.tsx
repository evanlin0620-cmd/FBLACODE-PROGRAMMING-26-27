import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * The Turnout mark, "Counted in": four tally bars in the current text colour and the fifth stroke drawn across them
 * in green, in its own channel. Four counted; the fifth is you. Same geometry as build/brand/make.mjs.
 * In the dark theme the bars thin from 28 to 26, because light on dark reads heavier.
 */
const BARS = [45, 91, 137, 183]
const LINE = { x1: 30, y1: 181, x2: 226, y2: 75 }

function Bars({ w, className }: { w: number; className?: string }): React.JSX.Element {
  return (
    <g className={className}>
      {BARS.map((x) => (
        <rect key={x} x={x + (28 - w) / 2} y={44} width={w} height={168} rx={3} />
      ))}
    </g>
  )
}

export function BrandMark({
  size,
  className,
  stroke = 'var(--primary)',
  reversed = 'auto'
}: {
  size: number
  className?: string
  /** The fifth stroke's colour; the bars use the current text colour. */
  stroke?: string
  /** 'auto' thins the bars in the dark theme; false for marks that sit on paper in both themes (the certificate). */
  reversed?: 'auto' | false
}): React.JSX.Element {
  const channel = 'mark' + useId().replace(/[^a-zA-Z0-9]/g, '') // React ids carry punctuation that url(#…) rejects
  return (
    <svg
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      aria-hidden
    >
      <defs>
        <mask id={channel} maskUnits="userSpaceOnUse">
          <rect width="256" height="256" fill="#fff" />
          <line {...LINE} stroke="#000" strokeWidth={40} strokeLinecap="round" />
        </mask>
      </defs>
      <g mask={`url(#${channel})`} fill="currentColor">
        <Bars w={28} className={reversed === 'auto' ? 'dark:hidden' : undefined} />
        {reversed === 'auto' && <Bars w={26} className="hidden dark:inline" />}
      </g>
      <line {...LINE} stroke={stroke} strokeWidth={24} strokeLinecap="round" />
    </svg>
  )
}
