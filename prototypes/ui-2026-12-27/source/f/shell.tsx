import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Award, CalendarDays, CalendarPlus, CheckCheck, ChevronUp, Clock, House, Search, Users, ChartColumn, Bell, CircleHelp, History, KeyRound, Loader2, LogOut, Mail, Monitor, Moon, Settings, Sun, User } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Odometer } from '@/components/count-up'
import { BrandMark } from '@/components/brand-mark'
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { api } from '@/lib/api'
import { initials } from '@/lib/format'
import { LEAVE, unsaved } from '@/lib/unsaved'
import { cn } from '@/lib/utils'

const NAV = {
  volunteer: [
    { icon: House, to: '/dashboard', label: 'Home' },
    { icon: Search, to: '/activities', label: 'Find a shift' },
    { icon: CalendarDays, to: '/shifts', label: 'My shifts' },
    { icon: Clock, to: '/hours', label: 'My hours' },
    { icon: Award, to: '/certificate', label: 'Certificates' }
  ],
  admin: [
    { icon: House, to: '/admin', label: 'Home', end: true },
    { icon: CalendarPlus, to: '/admin/activities', label: 'Activities' },
    { icon: CheckCheck, to: '/admin/approvals', label: 'Review hours' },
    { icon: Users, to: '/admin/volunteers', label: 'Volunteers' },
    { icon: ChartColumn, to: '/admin/reports', label: 'Reports' }
  ]
}
const ACCOUNT = { to: '/account', label: 'My account', icon: KeyRound }
const MENU = {
  volunteer: [{ to: '/profile', label: 'My profile', icon: User }, ACCOUNT],
  admin: [
    { to: '/admin/outbox', label: 'Email outbox', icon: Mail },
    { to: '/admin/audit', label: 'Audit log', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    ACCOUNT
  ]
}

/** Unread messages for a volunteer, hour logs waiting for a coordinator. */
function useCount(role: 'volunteer' | 'admin'): number {
  const { pathname } = useLocation()
  const [n, setN] = useState(0)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const bump = (): void => setTick((t) => t + 1)
    window.addEventListener('servehub:counts', bump)
    return () => window.removeEventListener('servehub:counts', bump)
  }, [])
  useEffect(() => {
    let alive = true
    const load =
      role === 'admin'
        ? api('hours.forReview', 'pending').then((h) => h.length)
        : api('notifications.mine').then((x) => x.filter((m) => !m.readAt).length)
    load.then((c) => alive && setN(c)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [role, pathname, tick])
  return n
}

const item = 'f-press flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-sm font-medium text-text-2 hover:bg-accent aria-[current=page]:bg-[var(--f-selection)] aria-[current=page]:font-semibold aria-[current=page]:text-[#222326]'

function Count({ n, says }: { n: number; says: string }): React.JSX.Element | null {
  if (n === 0) return null
  return (
    <span className="ml-auto grid min-h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-2xs font-semibold text-primary-foreground">
      <Odometer value={n} text={n > 99 ? '99+' : String(n)} />
      <span className="sr-only">{n} {says}</span>
    </span>
  )
}

export function Shell(): React.JSX.Element {
  const user = useUser()
  const { logout, theme, themePref, setThemePref, org, example } = useSession()
  const navigate = useNavigate()
  const count = useCount(user.role)
  const [leaving, setLeaving] = useState(false)
  const { pathname, state } = useLocation()
  const nav = state as { preview?: unknown; welcome?: unknown } | null
  const main = useRef<HTMLElement>(null)

  const arrived = useRef(false)
  useEffect(() => {
    if (arrived.current) toast.dismiss()
    arrived.current = true
  }, [pathname])
  useLayoutEffect(() => {
    main.current!.scrollTop = 0
    const area = main.current!
    const focusHeading = (): void => {
      if (!area.contains(document.activeElement)) area.querySelector('h1')?.focus({ preventScroll: true })
    }
    if (area.querySelector('h1')) {
      focusHeading()
      return
    }
    // Data-backed home headings mount just after the route change.
    const observer = new MutationObserver(() => {
      if (!area.querySelector('h1')) return
      observer.disconnect()
      focusHeading()
    })
    observer.observe(area, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname])
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement
      if (
        t.closest('input, textarea, select, [contenteditable="true"]') ||
        e.ctrlKey || e.metaKey || e.altKey ||
        document.querySelector('[role="dialog"], [role="alertdialog"]')
      )
        return
      if (e.key === '/') {
        const search = document.querySelector<HTMLInputElement>('[data-page-search]')
        if (search) {
          e.preventDefault()
          search.focus()
        }
      } else if (e.key === '?') {
        e.preventDefault()
        navigate('/help')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const signOut = async (e: Event): Promise<void> => {
    e.preventDefault()
    if (leaving || (unsaved.ask && !(await unsaved.ask()))) return
    setLeaving(true)
    try {
      await logout()
      navigate('/login', { state: LEAVE })
    } catch {
      setLeaving(false)
      toast.error('Could not log out. Try again.')
    }
  }

  return (
    <div className="flex h-svh" data-app-frame>
      <aside className="f-nav flex shrink-0 flex-col overflow-y-auto px-3 pt-7 pb-4" data-print-hide>
        <div className="px-3">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <BrandMark size={30} stroke="var(--c-mark)" /> Turnout
          </div>
          <p title={org} className="mt-2 line-clamp-2 text-xs leading-snug text-text-2 [overflow-wrap:anywhere]">{org}</p>
          {example && <p className="mt-1 text-xs font-semibold text-primary">Example data</p>}
        </div>
        <nav aria-label="Main menu" className="mt-8 mb-5 space-y-1">
          {NAV[user.role].map((n) => (
            <NavLink key={n.to} to={n.to} end={'end' in n} className={item}>
              <n.icon className="size-[1.1rem] shrink-0" aria-hidden />
              {n.label}
              {n.to === '/admin/approvals' && <Count n={count} says="waiting" />}
            </NavLink>
          ))}
          {user.role === 'volunteer' && (
            <NavLink to="/notifications" className={item}>
              <Bell className="size-[1.1rem] shrink-0" aria-hidden />
              Notifications
              <Count n={count} says="unread" />
            </NavLink>
          )}
        </nav>
        <div className="mt-auto">
          <NavLink to="/help" className={item} title="Help and questions (?)">
            <CircleHelp className="size-[1.1rem]" aria-hidden /> Help
            <kbd className="ml-auto text-xs">?</kbd>
          </NavLink>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="f-press mt-2 flex w-full items-center gap-2 rounded-xl p-2 text-left hover:bg-accent data-[state=open]:bg-accent">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--f-selection)] text-xs font-bold text-[#222326]" aria-hidden>
                {initials(user.fullName)}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-sm leading-tight font-semibold [overflow-wrap:anywhere]" title={user.fullName}>{user.fullName}</span>
                <span className="block text-xs text-text-2">{user.role === 'admin' ? 'Coordinator' : 'Volunteer'}</span>
              </span>
              <span className="sr-only">Account menu</span>
              <ChevronUp aria-hidden className="ml-auto size-4 shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start" side="top"
              className="w-60"
              onCloseAutoFocus={(e) => {
                if (main.current?.contains(document.activeElement)) e.preventDefault()
              }}
            >
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate font-semibold">{user.fullName}</span>
                <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {MENU[user.role].map((m) => (
                <DropdownMenuItem
                  key={m.to}
                  onSelect={() => navigate(m.to)}
                  aria-current={pathname.startsWith(m.to) ? 'page' : undefined}
                  className="aria-[current=page]:font-semibold"
                >
                  <m.icon aria-hidden /> {m.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                {theme === 'dark' ? <Moon className="size-3.5" aria-hidden /> : <Sun className="size-3.5" aria-hidden />}
                Theme
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup value={themePref} onValueChange={(v) => setThemePref(v as ThemePref)}>
                <DropdownMenuRadioItem value="light"><Sun aria-hidden /> Light</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark"><Moon aria-hidden /> Dark</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system"><Monitor aria-hidden /> Match Windows</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem aria-busy={leaving || undefined} onSelect={(e) => void signOut(e)}>
                {leaving ? <Loader2 aria-hidden className="animate-spin" /> : <LogOut aria-hidden />} Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <main ref={main} id="main" className="relative min-h-0 min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <div key={pathname} className={cn(!nav?.preview && !nav?.welcome && 'animate-page')}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
