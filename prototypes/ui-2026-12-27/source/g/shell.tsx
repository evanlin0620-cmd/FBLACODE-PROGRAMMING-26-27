/** PROTOTYPE variant G: the frame. A's sidebar, lying on the same desk as the page; a rail of icons with words under 1100px. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Award, Bell, CalendarCheck, CalendarDays, ChevronsUpDown, CircleHelp, ClipboardCheck, Clock, FileText, History, Home, KeyRound,
  Loader2, LogOut, Mail, Monitor, Moon, Search, Settings, Sun, User, Users, type LucideIcon
} from 'lucide-react'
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
import { BrandMark } from '@/components/brand-mark'
import { Odometer } from '@/components/count-up'
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { api } from '@/lib/api'
import { initials } from '@/lib/format'
import { LEAVE, unsaved } from '@/lib/unsaved'
import { cn } from '@/lib/utils'
import { heldReviews } from './throw'

const NAV: Record<'volunteer' | 'admin', { to: string; label: string; icon: LucideIcon; end?: boolean }[]> = {
  volunteer: [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/activities', label: 'Find a shift', icon: Search },
    { to: '/shifts', label: 'My shifts', icon: CalendarCheck },
    { to: '/hours', label: 'My hours', icon: Clock },
    { to: '/certificate', label: 'Certificates', icon: Award },
    { to: '/notifications', label: 'Notifications', icon: Bell }
  ],
  admin: [
    { to: '/admin', label: 'Home', icon: Home, end: true },
    { to: '/admin/activities', label: 'Activities', icon: CalendarDays },
    { to: '/admin/approvals', label: 'Hours to check', icon: ClipboardCheck },
    { to: '/admin/volunteers', label: 'Volunteers', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: FileText }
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

/** What each page has waiting: shifts and unread messages for a volunteer, hour logs for a coordinator. */
function useCounts(role: 'volunteer' | 'admin'): Record<string, number> {
  const { pathname } = useLocation()
  const [n, setN] = useState<Record<string, number>>({})
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const bump = (): void => setTick((t) => t + 1)
    window.addEventListener('servehub:counts', bump)
    return () => window.removeEventListener('servehub:counts', bump)
  }, [])
  useEffect(() => {
    let alive = true
    const load: Promise<Record<string, number>> =
      role === 'admin'
        ? api('hours.forReview', 'pending').then((h) => ({ '/admin/approvals': h.filter((l) => !heldReviews.has(l.id)).length }))
        : Promise.all([api('notifications.mine'), api('signups.mine')]).then(([x, mine]) => ({
            '/notifications': x.filter((m) => !m.readAt).length,
            '/shifts': mine.length
          }))
    load.then((c) => alive && setN(c)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [role, pathname, tick])
  return n
}
const SAYS: Record<string, string> = { '/admin/approvals': 'waiting', '/notifications': 'unread', '/shifts': 'coming up' }

/** The current page is the one piece of paper on the desk. Under 1100px the words sit below the icon. */
const item =
  'relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-text-2 hover:bg-secondary/70 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:shadow-[var(--lift-1)] max-[1099px]:h-auto max-[1099px]:min-h-13 max-[1099px]:flex-col max-[1099px]:justify-center max-[1099px]:gap-1 max-[1099px]:px-1 max-[1099px]:py-1.5 max-[1099px]:text-center max-[1099px]:text-2xs max-[1099px]:leading-tight'

export function Shell(): React.JSX.Element {
  const user = useUser()
  const { logout, theme, themePref, setThemePref, org, example } = useSession()
  const navigate = useNavigate()
  const counts = useCounts(user.role)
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
      <aside className="flex w-60 shrink-0 flex-col px-3 max-[1099px]:w-[5.5rem] max-[1099px]:px-2" data-print-hide>
        <div className="flex min-h-20 shrink-0 items-center gap-2.5 px-3 max-[1099px]:min-h-16 max-[1099px]:justify-center max-[1099px]:px-0" title={org}>
          <BrandMark size={28} stroke="var(--c-mark)" />
          <span className="min-w-0 max-[1099px]:sr-only">
            <span className="block text-lg leading-tight font-bold tracking-tight">Turnout</span>
            <span className="line-clamp-2 text-xs leading-tight text-muted-foreground">{org}</span>
          </span>
        </div>
        <nav aria-label="Main menu" className="min-h-0 flex-1 overflow-y-auto py-2 [scrollbar-width:none]">
          <ul className="space-y-1">
            {NAV[user.role].map((n) => {
              const c = counts[n.to] ?? 0
              return (
                <li key={n.to}>
                  <NavLink to={n.to} end={n.end} className={item} data-nav={n.to}>
                    <n.icon className="size-[1.15rem] shrink-0" strokeWidth={1.75} aria-hidden />
                    <span className="min-w-0 flex-1 max-[1099px]:flex-none">{n.label}</span>
                    {c > 0 && (
                      <span className="text-xs font-semibold tabular-nums max-[1099px]:absolute max-[1099px]:top-1 max-[1099px]:right-2.5">
                        {/* Rolls to the new count, so a sign-up or an approval is seen arriving. */}
                        <Odometer value={c} text={c > 99 ? '99+' : String(c)} />
                        <span className="sr-only">{c} {SAYS[n.to]}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="shrink-0 space-y-1 py-3">
          {example && <p className="px-3 pb-1 text-xs text-muted-foreground max-[1099px]:px-0 max-[1099px]:text-center max-[1099px]:text-2xs">Example data</p>}
          <NavLink to="/help" className={item} title="Help and questions (?)">
            <CircleHelp className="size-[1.15rem] shrink-0" strokeWidth={1.75} aria-hidden />
            <span>Help</span>
          </NavLink>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left hover:bg-secondary/70 data-[state=open]:bg-secondary/70 max-[1099px]:justify-center">
              <span className="sr-only">Account menu for {user.fullName}</span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-xs font-semibold shadow-[var(--lift-1)]" aria-hidden>
                {initials(user.fullName)}
              </span>
              <span className="min-w-0 flex-1 max-[1099px]:hidden" aria-hidden>
                <span className="block truncate text-sm leading-tight font-medium">{user.fullName}</span>
                <span className="block text-xs text-muted-foreground">{user.role === 'admin' ? 'Coordinator' : 'Volunteer'}</span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground max-[1099px]:hidden" strokeWidth={1.75} aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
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
      <main ref={main} id="main" className="relative min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <div key={pathname} className={cn(!nav?.preview && !nav?.welcome && 'animate-page')}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
