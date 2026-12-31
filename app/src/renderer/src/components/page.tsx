/**
 * Page layout pieces shared by every screen: the header with title and actions,
 * the scrollable body, and the loading / error / empty states.
 */
import type { ReactNode } from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty'
import { cn } from '@/lib/utils'
import type { ApiError } from '@/lib/api'
import { type Paged } from '@/lib/hooks'
import { fmtCount, hoursText } from '@/lib/format'

/** Shows a skeleton while loading, a retry panel on error, otherwise the children. */
export function Loader<T>({
  query,
  children,
  skeleton = 'cards'
}: {
  query: { data: T | undefined; error: ApiError | null; loading: boolean; reload: () => void }
  children: (data: T) => ReactNode
  skeleton?: Shape
}): React.JSX.Element {
  if (query.error && query.data === undefined)
    return <ErrorPanel message={query.error.message} onRetry={query.reload} />
  if (query.data === undefined) return <LoadingSkeleton kind={skeleton} />
  return <>{children(query.data)}</>
}

type Shape = 'cards' | 'table' | 'form' | 'home'

/**
 * The shape of the page that's coming, never a blank page or a lone spinner. 'home' matches both home pages: a title,
 * the flyers beside a panel, then the calendar.
 */
export function LoadingSkeleton({ kind }: { kind: Shape }): React.JSX.Element {
  return (
    <div role="status" aria-label="Loading" className="animate-appear space-y-4">
      {kind === 'cards' && (
        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 max-md:grid-cols-1 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-80 rounded-flyer" />
          ))}
        </div>
      )}
      {kind === 'table' &&
        [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
      {kind === 'form' &&
        [0, 1, 2].map((i) => <Skeleton key={i} className="h-16 max-w-xl rounded-2xl" />)}
      {kind === 'home' && (
        <>
          <Skeleton className="mt-10 mb-8 h-11 w-96 rounded-2xl" />
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 max-md:grid-cols-1">
            <Skeleton className="h-[26rem] rounded-flyer" />
            <Skeleton className="h-[26rem] rounded-flyer" />
          </div>
          <Skeleton className="mt-14 h-6 w-56" />
        </>
      )}
    </div>
  )
}

export function ErrorPanel({
  message,
  onRetry
}: {
  message: string
  onRetry?: () => void
}): React.JSX.Element {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5"
    >
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
      <div className="flex-1">
        <p className="font-medium">We couldn’t load this page.</p>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw aria-hidden /> Try again
        </Button>
      )}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <Empty className={cn('border border-dashed py-10', className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}

/** Under a paged list (useShowMore): how many are showing, and a button for the next page. Nothing once all show. */
export function ShowMore<T>({
  page,
  noun,
  count = true,
  className
}: {
  page: Paged<T>
  noun: string
  /** false where the page already states the count above the list */
  count?: boolean
  className?: string
}): React.JSX.Element | null {
  const left = page.total - page.shown.length
  if (left <= 0) return null
  return (
    <div
      className={cn(
        'flex items-center justify-center gap-3 py-4 text-sm text-muted-foreground',
        className
      )}
      data-print-hide
    >
      {count && (
        <span className="tabular-nums" aria-live="polite">
          Showing {fmtCount(page.shown.length)} of {fmtCount(page.total)} {noun}
        </span>
      )}
      <Button variant="outline" size="sm" onClick={page.showMore}>
        Show {fmtCount(Math.min(left, page.step))} more
      </Button>
    </div>
  )
}

/** The numbers behind a chart, for screen readers. The SVG chart itself is aria-hidden. */
export function ChartTable({
  caption,
  rows
}: {
  caption: string
  /** Hours. */
  rows: { label: string; value: number }[]
}): React.JSX.Element {
  return (
    // On a wrapper: a table ignores the 1px width and pushed the page sideways.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>
                {hoursText(r.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
