import { cn } from '@/lib/utils'

// Full-width fill slid left inside the clipped track: animates on the compositor, unlike width.
const FILL = 'h-full w-full rounded-full transition-transform duration-travel ease-snappy'

/**
 * A labeled progress bar for hours toward a goal or bars in a ranked list.
 * `introDelay` fills it from empty once (the dashboard's first view after login).
 */
export function Meter({
  value,
  max,
  label,
  introDelay
}: {
  value: number
  max: number
  label: string
  introDelay?: number
}): React.JSX.Element {
  const pct = max <= 0 ? 0 : Math.min(100, (value / max) * 100)
  return (
    <div className="h-2 overflow-hidden rounded-full bg-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div
        className={cn(FILL, 'bg-primary', introDelay !== undefined && 'animate-fill')}
        style={{ transform: `translateX(${pct - 100}%)`, ...(introDelay !== undefined && { animationDelay: `${introDelay}ms` }) }}
      />
    </div>
  )
}
