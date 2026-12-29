import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Award, Bell, CalendarDays, ChartColumn, CheckCheck, CircleHelp, Clock3, Contact, CornerDownLeft, FileChartColumn, History, House, LogOut, Mail, Moon, Plus, Search, Settings, Sun, User, Users, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { BrandMark } from '@/components/brand-mark'
import { api } from '@/lib/api'
import { TYPE_STYLE } from '@/lib/activity-style'
import { fmtDay, initials } from '@/lib/format'
import { useSession, useUser } from '@/lib/session'
import { LEAVE } from '@/lib/unsaved'

type Entry = [string, string, LucideIcon]
const volunteer: Entry[] = [
  ['Home', '/dashboard', House], ['Find activities', '/activities', Search],
  ['My shifts', '/shifts', CalendarDays], ['My hours', '/hours', Clock3],
  ['Certificates', '/certificate', Award]
]
const coordinator: Entry[] = [
  ['Impact', '/admin', ChartColumn], ['Activities', '/admin/activities', CalendarDays],
  ['Approvals', '/admin/approvals', CheckCheck], ['Volunteers', '/admin/volunteers', Users],
  ['Reports', '/admin/reports', FileChartColumn]
]
const extras: Entry[] = [
  ['New activity', '/admin/activities/new', Plus], ['Email outbox', '/admin/outbox', Mail],
  ['Audit log', '/admin/audit', History], ['Settings', '/admin/settings', Settings]
]
const profile: Entry[] = [['My profile', '/profile', Contact]]
type Found = [label: string, target: string, Icon: LucideIcon, sub?: string]
const common: Entry[] = [['Notifications', '/notifications', Bell], ['Help', '/help', CircleHelp], ['My account', '/account', User]]

/** Ctrl+K: pages, commands, and real shifts and people by name. `account` is the same list as a menu under the avatar. */
function Commands({ entries, close, account }: { entries: Entry[]; close: () => void; account: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const [index, setIndex] = useState(0)
  const navigate = useNavigate()
  const { logout, theme, setThemePref } = useSession()
  const user = useUser()
  const admin = user.role === 'admin'
  const [records, setRecords] = useState<{ term: string; list: Found[] }>({ term: '', list: [] })
  const results: Found[] = [...entries, [theme === 'dark' ? 'Use light theme' : 'Use dark theme', 'theme', theme === 'dark' ? Sun : Moon] as Entry, ['Sign out', 'exit', LogOut] as Entry]
  const term = q.trim()
  const matches: Found[] = [...results.filter(([label]) => label.toLowerCase().includes(term.toLowerCase())), ...(records.term === term ? records.list : [])]
  useEffect(() => {
    if (term.length < 2) return
    let live = true
    const timer = setTimeout(() => void Promise.all([
      api('activities.list', { q: term }), admin ? api('volunteers.search', { q: term }) : []
    ]).then(([shifts, people]) => {
      if (live) setRecords({ term, list: [
        ...people.slice(0, 5).map((v): Found => [v.fullName, '/admin/volunteers/' + v.userId, User, v.email]),
        ...shifts.slice(0, 6).map((a): Found => [a.title, (admin ? '/admin' : '') + '/activities/' + a.id, TYPE_STYLE[a.type].Icon, fmtDay(a.startAt) + ', ' + a.location])
      ] })
    }).catch(() => {}), 120)
    return () => { live = false; clearTimeout(timer) }
  }, [term, admin])
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    d.querySelector('input')?.focus()
    return () => d.close()
  }, [])
  useEffect(() => { ref.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }) }, [index, q])
  async function pick(target: string) {
    close()
    if (target === 'theme') setThemePref(theme === 'dark' ? 'light' : 'dark')
    else if (target === 'exit') {
      try { await logout(); navigate('/login', { state: LEAVE }) }
      catch { toast.error('Couldn’t sign out. Please try again.') }
    } else navigate(target)
  }
  return <dialog className={'wb-palette' + (account ? ' wb-account' : '')} aria-label={account ? 'Account menu' : 'Search and commands'} ref={ref} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
    {account && <div className="p-4"><p className="font-semibold">{user.fullName}</p><p className="text-xs text-muted-foreground">{admin ? 'Coordinator' : 'Volunteer'}, {user.email}</p></div>}
    <div className={account ? 'sr-only' : 'wb-line p-4'}><Search size={18} />
      <input className="min-w-0 flex-1" aria-label="Find a command" role="combobox" aria-controls="wb-options" aria-expanded aria-activedescendant={matches.length ? 'cmd-' + index : undefined} value={q} placeholder={admin ? 'Search shifts, volunteers and pages' : 'Search shifts and pages'} onChange={e => { setQ(e.target.value); setIndex(0) }}
        onKeyDown={e => {
          if (!matches.length) return
          if (e.key === 'Enter') void pick(matches[index]![1])
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length)
          }
        }} />
      <kbd>Esc</kbd>
    </div>
    <div id="wb-options" role="listbox" aria-label="Commands">
      {matches.map(([label, target, Icon, sub], i) => <button type="button" role="option" tabIndex={-1} key={target} id={'cmd-' + i} aria-selected={i === index} onClick={() => void pick(target)}>
        <Icon size={16} className="shrink-0" /><span className="min-w-0 truncate text-left">{label}{sub && <span className="wb-sub">{sub}</span>}</span>{index === i && <CornerDownLeft size={15} className="ml-auto" />}
      </button>)}
      {!matches.length && <p className="p-4">Nothing matches “{term}”.</p>}
    </div>
  </dialog>
}

export function Shell() {
  const user = useUser()
  const admin = user.role === 'admin'
  const { org, example } = useSession()
  const [menu, setMenu] = useState<'all' | 'account' | null>(null)
  const [count, setCount] = useState(0)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const main = useRef<HTMLElement>(null)
  const links = admin ? coordinator : volunteer
  const account = [...(admin ? extras : profile), ...common]
  useEffect(() => {
    let active = true
    const update = async () => {
      const n = admin ? (await api('hours.forReview', 'pending')).length : (await api('notifications.mine')).filter(item => !item.readAt).length
      if (active) setCount(n)
    }
    const refresh = () => void update().catch(() => {})
    refresh()
    window.addEventListener('servehub:counts', refresh)
    main.current?.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
    return () => { active = false; window.removeEventListener('servehub:counts', refresh) }
  }, [pathname, admin])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('[role="alertdialog"],[role="dialog"]')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenu(v => v ? null : 'all')
      } else if (!menu && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')) {
        const find = main.current?.querySelector<HTMLInputElement>('.wb-search input')
        const selected = main.current?.querySelector<HTMLButtonElement>('.wb-row[aria-pressed=true]')
        if (selected && (e.target === document.body || e.target === main.current) && ['ArrowUp','ArrowDown','j','k','Enter'].includes(e.key)) {
          e.preventDefault()
          selected.focus()
          selected.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, bubbles: true, cancelable: true }))
        }
        if (e.key === '?') { e.preventDefault(); navigate('/help') }
        if (e.key === '/' && find) { e.preventDefault(); find.select() }
        if (e.key === 'Escape' && (e.target as HTMLElement)?.closest('.wb-detail')) main.current?.querySelector<HTMLButtonElement>('.wb-row[aria-pressed=true]')?.focus()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [menu, navigate])
  return <div className="wb-shell">
    <header className="wb-top" data-print-hide>
      <Link to={links[0]![1]} className="wb-brand"><BrandMark size={25} stroke="#9ebdff" />Turnout</Link>
      <nav aria-label="Main">
        {links.map(([label, to, Icon]) => <NavLink key={to} to={to} end={to === '/admin'}>
          <Icon size={16} />{label}{to === '/admin/approvals' && count > 0 && <b>{count}</b>}
        </NavLink>)}
      </nav>
      <button className="wb-command" onClick={() => setMenu('all')} aria-label="Search and commands (Ctrl+K)"><Search size={15} /><span>Search</span><kbd>Ctrl K</kbd></button>
      <Link className="wb-tool" aria-label="Help" title="Help" to="/help"><CircleHelp size={18}/></Link>
      <Link className="wb-tool" aria-label={admin ? 'Email outbox' : 'Notifications, ' + count + ' unread'} title={admin ? 'Email outbox' : 'Notifications'} to={admin ? '/admin/outbox' : '/notifications'}>{admin ? <Mail size={18}/> : <><Bell size={18}/>{count > 0 && <b>{count}</b>}</>}</Link>
      <button className="wb-user" aria-label={'Account menu for ' + user.fullName} title={user.fullName + ', account menu'} onClick={() => setMenu('account')}>{initials(user.fullName)}</button>
    </header>
    <main id="main" ref={main} tabIndex={-1}><Outlet /></main>
    <footer className="wb-foot" data-print-hide>
      <div className="wb-line min-w-0"><span className="truncate" title={org}>{org}</span>{example && <span className="shrink-0">(example data)</span>}</div>
      <div className="wb-line"><kbd>↑ ↓</kbd> Select <kbd>Enter</kbd> Details <kbd>Ctrl K</kbd> Search</div>
    </footer>
    {menu && <Commands account={menu === 'account'} entries={menu === 'account' ? account : [...links, ...account]} close={() => setMenu(null)} />}
  </div>
}
