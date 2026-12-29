/** Approved hours, one bar per month from zero: the same chart on the coordinator’s home and in Reports, on screen and on paper. */
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ChartTable } from '@/components/page'
import { monthBars } from '@/lib/chart'
import { fmtHours, fmtMonthYear, today } from '@/lib/format'
import { step } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function MonthBars({
  months,
  intro = false
}: {
  months: { month: string; hours: number }[]
  intro?: boolean
}): React.JSX.Element {
  const bars = monthBars(months, today().slice(0, 7))
  const max = Math.max(1, ...months.map((m) => m.hours))
  return (
    <>
      <ChartTable
        caption="Approved hours by month"
        unit="hours"
        rows={bars.map((b) => ({ label: `${fmtMonthYear(b.month)}${b.soFar ? ' so far' : ''}`, value: b.hours }))}
      />
      {/* Grows with its panel, so it ends level with the one beside it. */}
      <div className="flex max-h-[380px] min-h-[220px] flex-1 text-2xs leading-4" aria-hidden>
        {bars.map((b, i) => {
          const height = `calc((100% - 1.5rem) * ${b.hours / max})` // the 1.5rem holds the tallest bar's label
          const column = (
            <div key={b.month} className="group flex min-w-0 flex-1 flex-col text-muted-foreground">
              <div className="relative flex-1 border-b border-input">
                <div
                  className={cn(
                    'absolute inset-x-[14%] bottom-0 mx-auto max-w-14 rounded-t-[0.625rem]',
                    // The month in progress isn't a result yet: an outlined, paler bar.
                    b.soFar ? 'border-[1.5px] border-b-0 border-primary bg-primary/20' : 'bg-primary',
                    !b.exact && 'group-hover:opacity-80 print:opacity-100!',
                    b.hours > 0 && 'min-h-0.5',
                    intro && 'origin-bottom animate-grow [--grow-from:1_0]'
                  )}
                  style={{ height, animationDelay: intro ? `${step('bar', i)}ms` : undefined }}
                />
                <span
                  className="absolute inset-x-0 mb-1 flex justify-center whitespace-nowrap text-foreground tabular-nums"
                  style={{ bottom: height }}
                >
                  {b.value}
                </span>
              </div>
              <span className={cn('mt-2 flex h-4 justify-center', b.soFar && 'text-foreground')}>{b.name}</span>
              <span className="flex h-4 justify-center whitespace-nowrap">{b.under}</span>
            </div>
          )
          // Only where the label can't say it all. The tip sits above the plot, clear of the other bars.
          return b.exact ? (
            column
          ) : (
            <Tooltip key={b.month}>
              <TooltipTrigger asChild>{column}</TooltipTrigger>
              <TooltipContent side="top">
                {fmtMonthYear(b.month)}: {fmtHours(b.hours)} hours{b.soFar ? ' so far' : ''}
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
      {bars.some((b) => !b.exact) && (
        <p className="mt-3 text-xs text-muted-foreground">Exact totals for each month are under All entries.</p>
      )}
    </>
  )
}
