import type { ReactNode } from 'react'
import { Search, Inbox } from 'lucide-react'
import { initials } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'
import { TYPE_STYLE, typeInk } from '@/lib/activity-style'
import type { ActivityType } from '@shared/types'

export function Desk({ title, sub, count, actions, children, detail, detailLabel = 'Selection details' }: {
  title: string; sub?: string; count?: number; actions?: ReactNode; children: ReactNode; detail?: ReactNode; detailLabel?: string
}) {
  usePageTitle(title)
  return <div className={'wb-desk' + (detail === undefined ? ' wb-single' : '')}>
    <section className="wb-left" aria-label={title}>
      <header className="wb-heading"><h1>{title}</h1>{count != null && <span className="wb-count">{count}</span>}
        {sub && <p className="wb-caption min-w-0 truncate">{sub}</p>}
        <div className="wb-line ml-auto">{actions}</div>
      </header>
      {children}
    </section>
    {detail !== undefined && <aside className="wb-detail" tabIndex={-1} aria-label={detailLabel}>{detail || <Empty>Details show up here.</Empty>}</aside>}
  </div>
}

export function Find({ value, set, label }: { value: string; set: (q: string) => void; label: string }) {
  return <label className="wb-search"><Search size={15} /><input type="search" maxLength={100} value={value} onChange={e => set(e.target.value)} placeholder={label} aria-label={label}/>{!value && <kbd>/</kbd>}</label>
}

/** `tabbable`: no row is chosen yet, so this one takes Tab. */
export function Row({ active, select, cols, children, tabbable = false }: { active: boolean; select: () => void; cols: string; children: ReactNode; tabbable?: boolean }) {
  return <button type="button" className="wb-row" style={{ gridTemplateColumns: cols }} aria-pressed={active}
    tabIndex={active || tabbable ? 0 : -1} onClick={e => {
      if (!active) e.currentTarget.closest('.wb-desk')?.querySelector('.wb-detail')?.scrollTo(0,0)
      select()
    }} onKeyDown={e => {
      const row = e.currentTarget
      if (e.key === 'Enter' && active) {
        e.preventDefault()
        const detail = row.closest('.wb-desk')?.querySelector<HTMLElement>('.wb-detail')
        if (detail) (detail.querySelector<HTMLElement>('a,button:not([disabled]),input,textarea') ?? detail).focus()
      }
      if (!['ArrowUp','ArrowDown','Home','End','j','k'].includes(e.key)) return
      e.preventDefault()
      const rows = Array.from(row.closest('.wb-left')!.querySelectorAll<HTMLButtonElement>('.wb-row'))
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : rows.indexOf(row) + (['ArrowDown','j'].includes(e.key) ? 1 : -1)
      rows[next]?.click()
      rows[next]?.focus()
    }}>{children}</button>
}

export function Columns({ cols, children }: { cols: string; children: ReactNode }) {
  return <div className="wb-columns" style={{ gridTemplateColumns: cols }}>{children}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="wb-empty" role="status"><Inbox size={22} />{children}</div>
}

export function Mark({ type }: { type: ActivityType }) {
  const Icon = TYPE_STYLE[type].Icon
  return <span className="wb-mark wb-type" title={type} style={{ color: typeInk(type) }}><Icon size={17} /></span>
}

export function Person({ name }: { name: string }) {
  return <span aria-hidden className="wb-avatar">{initials(name)}</span>
}

export function Item({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return <span className="wb-line min-w-0">{children}<span className="min-w-0">
    <span className="block truncate font-medium" title={title}>{title}</span>
    {sub && <span className="wb-caption block truncate" title={sub}>{sub}</span>}
  </span></span>
}

export function Section({ title, children, extra }: { title: string; children: ReactNode; extra?: ReactNode }) {
  return <section className="wb-section"><h3 className="wb-line">{title}<span className="ml-auto">{extra}</span></h3>{children}</section>
}

export function Gauge({ value, max, pending = 0 }: { value: number; max: number; pending?: number }) {
  const ticks = Math.max(1, Math.min(Math.ceil(max), 50))
  return <div className="wb-gauge" aria-hidden style={{ maskSize: 'calc((100% + 2px) / ' + ticks + ') 100%' }}>
    <div style={{ width: Math.min(100, 100 * value / Math.max(1, max)) + '%' }} />
    <div style={{ width: Math.min(100, 100 * pending / Math.max(1, max)) + '%' }} />
  </div>
}
