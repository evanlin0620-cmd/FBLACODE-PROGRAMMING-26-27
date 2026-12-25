/**
 * Page layout pieces shared by every screen: the header with title and actions,
 * the scrollable body, and the loading / error / empty states.
 */
import type { CSSProperties, ReactNode } from 'react'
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
import { usePageTitle, type Paged } from '@/lib/hooks'
import { fmtCount } from '@/lib/format'

export function PageHeader({
  title,
  subtitle,
  actions
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
}): React.JSX.Element {
  usePageTitle(title)
  // The actions never wrap; the subtitle drops under the title instead of truncating,
  // because many subtitles are instructions that must stay readable at 960px.
  return (
    <header
      className="flex min-h-16 items-center justify-between gap-6 border-b px-8 py-3"
      data-print-hide
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
        {/* Takes the focus when the page opens (AppShell), so a screen reader says where you are. */}
        <h1 tabIndex={-1} className="min-w-0 text-xl font-medium outline-none">
          {title}
        </h1>
        {subtitle && <p className="min-w-0 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {/* Buttons do nothing on paper (and a Save as PDF in progress would print as a spinner). */}
      {actions && (
        <div className="flex shrink-0 items-center gap-2" data-print-hide>
          {actions}
        </div>
      )}
    </header>
  )
}

export function PageBody({
  children,
  className
}: {
  children: ReactNode
  className?: string
}): React.JSX.Element {
  return <div className={cn('mx-auto w-full max-w-[1200px] px-8 py-8', className)}>{children}</div>
}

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
 * The shape of the page that's coming, never a blank page or a lone spinner. 'home' matches the volunteer home's
 * blocks at their real heights (next shift and recommendations), so nothing jumps when data lands.
 */
export function LoadingSkeleton({ kind }: { kind: Shape }): React.JSX.Element {
  return (
    <div role="status" aria-label="Loading" className="animate-appear space-y-4">
      {kind === 'cards' && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      )}
      {kind === 'table' &&
        [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11 rounded-md" />)}
      {kind === 'form' &&
        [0, 1, 2].map((i) => <Skeleton key={i} className="h-16 max-w-xl rounded-md" />)}
      {kind === 'home' && (
        <div className="space-y-6">
          {/* The Agenda's shape: the hours card, the 7-day strip, a day heading and its rows. */}
          <Skeleton className="h-[92px] rounded-2xl" />
          <div className="grid grid-cols-7 gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-[76px] rounded-xl" />
            ))}
          </div>
          <div className="space-y-2">
            <Skeleton className="h-5 w-28" />
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[68px] rounded-xl" />
            ))}
          </div>
        </div>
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
    <Empty className={cn('rounded-2xl border border-dashed py-10', className)}>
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
  unit,
  rows
}: {
  caption: string
  unit: string
  rows: { label: string; value: number }[]
}): React.JSX.Element {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td>
              {r.value} {unit}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** A titled white panel. Used for dashboard sections; never nested. */
export function Panel({
  title,
  description,
  action,
  children,
  className,
  style
}: {
  title?: string
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  style?: CSSProperties
}): React.JSX.Element {
  return (
    <section className={cn('rounded-2xl border bg-card p-6', className)} style={style}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-4 print:break-inside-avoid print:break-after-avoid">
          <div>
            {title && <h2 className="text-lg font-medium">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
