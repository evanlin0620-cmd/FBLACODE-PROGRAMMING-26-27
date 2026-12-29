/** PROTOTYPE variant C: the frame. One bar across the top, no sidebar; the page's own calendar is the navigation. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Bell, CircleHelp, History, KeyRound, Loader2, LogOut, Mail, Monitor, Moon, Settings, Sun, User } from 'lucide-react'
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
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { api } from '@/lib/api'
import { initials } from '@/lib/format'
import { LEAVE, unsaved } from '@/lib/unsaved'
import { cn } from '@/lib/utils'

const NAV = {
  volunteer: [
    { to: '/dashboard', label: 'Home' },
    { to: '/activities', label: 'Find a shift' },
    { to: '/shifts', label: 'My shifts' },
    { to: '/hours', label: 'My hours' },
    { to: '/certificate', label: 'Certificates' }
  ],
  admin: [
    { to: '/admin', label: 'Home', end: true },
    { to: '/admin/activities', label: 'Activities' },
    { to: '/admin/approvals', label: 'Hours to check' },
    { to: '/admin/volunteers', label: 'Volunteers' },
    { to: '/admin/reports', label: 'Reports' }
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

const item =
  'relative flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap hover:bg-accent aria-[current=page]:bg-foreground aria-[current=page]:text-background focus-visible:-outline-offset-4 aria-[current=page]:focus-visible:outline-background'

function Count({ n, says }: { n: number; says: string }): React.JSX.Element | null {
  if (n === 0) return null
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-current px-1 text-2xs tabular-nums">
      <span className="text-background in-aria-[current=page]:text-foreground">
        {n > 99 ? '99+' : n}
        <span className="sr-only"> {says}</span>
      </span>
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
    if (!main.current!.contains(document.activeElement))
      main.current!.querySelector('h1')?.focus({ preventScroll: true })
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
    <div className="flex h-svh flex-col" data-app-frame>
      <header className="flex h-14 shrink-0 items-center gap-4 border-b-2 border-foreground pr-4 pl-8" data-print-hide>
        <div className="flex min-w-0 items-center gap-2" title={org}>
          <BrandMark size={26} stroke="var(--c-mark)" />
          <span className="text-lg font-bold tracking-tight">Turnout</span>
          <span className="ml-2 max-w-60 truncate text-sm text-text-2 max-xl:hidden">{org}</span>
          {example && <span className="shrink-0 rounded-full bg-warning-bg px-2 text-xs font-medium text-warning">Example data</span>}
        </div>
        <nav aria-label="Main menu" className="ml-auto min-w-0 overflow-x-auto [scrollbar-width:none]">
          <ul className="flex h-full">
            {NAV[user.role].map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={'end' in n} className={item}>
                  {n.label}
                  {n.to === '/admin/approvals' && <Count n={count} says="waiting" />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center">
          {user.role === 'volunteer' && (
            <NavLink to="/notifications" className={item} title="Notifications">
              <Bell className="size-[1.15rem]" aria-hidden />
              <span className="sr-only">Notifications</span>
              <Count n={count} says="unread" />
            </NavLink>
          )}
          <NavLink to="/help" className={item} title="Help and questions (?)">
            <CircleHelp className="size-[1.15rem]" aria-hidden />
            <span className="sr-only">Help and questions</span>
          </NavLink>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="ml-2 grid place-items-center rounded-full">
              <span className="grid size-9 place-items-center rounded-full border-2 border-foreground text-xs font-bold hover:bg-accent">
                <span aria-hidden>{initials(user.fullName)}</span>
                <span className="sr-only">Account menu for {user.fullName}</span>
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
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
      </header>
      <main ref={main} id="main" className="relative min-h-0 min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        <div key={pathname} className={cn(!nav?.preview && !nav?.welcome && 'animate-page')}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
