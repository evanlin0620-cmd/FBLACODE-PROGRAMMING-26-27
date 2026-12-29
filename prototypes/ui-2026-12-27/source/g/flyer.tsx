/** PROTOTYPE variant G: a flyer at full size: the next shift on the home, and the one a flyer opens into on its page. */
import { useRef, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { When } from '@/components/journey'
import { TYPE_STYLE } from '@/lib/activity-style'
import { closedLabel, fmtRange } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Activity } from '@shared/types'
import { spotsLabel } from '../spots'
import { DateMark, TearTabs, spotsText, standing, useOpenFlyer } from './kit'
import type { Pull } from './pull'

export function BigFlyer({ a, to, pull, actions, children, className }: {
  a: Activity
  /** Opens this page when pressed. Leave out on the page itself, where the flyer lands (`data-flyer-page`). */
  to?: string
  /** For someone who can sign up here: adds the tab to pull. Put `<SignUp pull={pull} />` in `actions`. */
  pull?: Pull
  actions?: ReactNode
  children?: ReactNode
  className?: string
}): React.JSX.Element {
  const { Icon } = TYPE_STYLE[a.type]
  const el = useRef<HTMLElement>(null)
  const openFlyer = useOpenFlyer()
  const closed = closedLabel(a)
  return (
    <article ref={el} data-poster={a.type} data-flyer-page={to ? undefined : ''} className={cn('c-poster @container flex min-w-0 flex-col', className)}>
      <div className="c-face c-paper flex flex-1 flex-col p-7 max-lg:p-6">
        <div className="flex items-start justify-between gap-4">
          <DateMark stamp={a.startAt} size="clamp(5rem, 24cqw, 8.5rem)" className="pt-2" />
          <p className="flex min-w-0 flex-col items-end gap-1.5 text-right text-sm font-semibold">
            <Icon className="size-14 opacity-80 @max-[22rem]:size-10" strokeWidth={1.1} aria-hidden />
            {a.type}
          </p>
        </div>
        <h2 className="mt-7 max-w-[20ch] text-3xl leading-[1.05] font-bold tracking-tight [overflow-wrap:anywhere] @max-[22rem]:text-2xl">
          {to ? (
            <Link
              to={to}
              onClick={(e: MouseEvent) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                openFlyer(el.current!, to, { preview: a })
              }}
              className="after:absolute after:inset-0 after:rounded-[var(--c-corner)] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring focus-visible:after:outline-solid"
            >
              {a.title}
            </Link>
          ) : (
            fmtRange(a.startAt, a.endAt) // the page heading is the title
          )}
        </h2>
        <p className="mt-2.5 text-base">
          {to && <span className="font-semibold tabular-nums">{fmtRange(a.startAt, a.endAt)}</span>}
          {!closed && <>{to && ', '}<When stamp={a.startAt} /></>}
          <span className="block [overflow-wrap:anywhere]">{a.location}</span>
        </p>
        {children}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-6">
          <p className="text-sm font-semibold tabular-nums">
            {standing(a) && <span className="block">{standing(a)}</span>}
            {closed === 'Cancelled' ? 'Cancelled' : closed ? spotsLabel(a, true) : spotsText(a)}
          </p>
          {actions && <div className="relative z-[1] flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
      <TearTabs confirmed={a.confirmed} capacity={a.capacity} mine={a.mySignup === 'confirmed'} pull={pull} height={38} />
    </article>
  )
}
