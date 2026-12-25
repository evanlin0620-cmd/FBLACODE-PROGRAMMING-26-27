/**
 * The app frame after login: a green sidebar (charcoal in the dark theme) with the everyday pages, the next few shifts
 * (each marked with its activity-type dot), and the account menu at the bottom. Keyboard shortcuts:
 * "/" jumps to the page's search box, "?" opens Help.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  Award,
  Bell,
  CalendarDays,
  ChartColumn,
  ChevronsUpDown,
  CircleHelp,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  Home,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  Users,
  type LucideIcon
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Odometer } from '@/components/count-up'
import { toast } from 'sonner'
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { api } from '@/lib/api'
import { fmtDay, initials, today } from '@/lib/format'
import { typeInk } from '@/lib/activity-style'
import { LEAVE, unsaved } from '@/lib/unsaved'
import { cn } from '@/lib/utils'
import { BrandMark } from '@/components/brand-mark'
import type { Activity } from '@shared/types'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

/** Everyday pages, in the sidebar. */
const NAV: Record<'volunteer' | 'admin', NavItem[]> = {
  volunteer: [
    { to: '/dashboard', label: 'Dashboard', icon: Home },
    { to: '/activities', label: 'Find activities', icon: Search },
    { to: '/shifts', label: 'My shifts', icon: CalendarDays },
    { to: '/hours', label: 'My hours', icon: Clock },
    { to: '/certificate', label: 'Certificates', icon: Award },
    { to: '/notifications', label: 'Notifications', icon: Bell }
  ],
  admin: [
    { to: '/admin', label: 'Impact', icon: ChartColumn, end: true },
    { to: '/admin/activities', label: 'Activities', icon: CalendarDays },
    { to: '/admin/approvals', label: 'Hour approvals', icon: ClipboardCheck },
    { to: '/admin/volunteers', label: 'Volunteers', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: FileText }
  ]
}

const ACCOUNT: NavItem = { to: '/account', label: 'My account', icon: KeyRound }

/** Occasional pages: in the account menu. */
const MENU: Record<'volunteer' | 'admin', NavItem[]> = {
  volunteer: [{ to: '/profile', label: 'My profile', icon: User }, ACCOUNT],
  admin: [
    { to: '/admin/outbox', label: 'Email outbox', icon: Mail },
    { to: '/admin/audit', label: 'Audit log', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    ACCOUNT
  ]
}

interface SidebarData {
  unread: number
  pending: number
  /** The volunteer's own next shifts, or for a coordinator the next open shifts. */
  soon: Activity[]
  /** Ids in `soon` that weren't there on the previous load (none on the first load). */
  fresh: ReadonlySet<number>
}

/** Counts and the "coming up" list, refreshed whenever the page changes or a screen asks (refreshNavCounts). */
function useSidebarData(role: 'volunteer' | 'admin'): SidebarData {
  const location = useLocation()
  const [data, setData] = useState<SidebarData>({
    unread: 0,
    pending: 0,
    soon: [],
    fresh: new Set()
  })
  const [tick, setTick] = useState(0)
  const seen = useRef<Set<number> | null>(null)
  useEffect(() => {
    const bump = (): void => setTick((t) => t + 1)
    window.addEventListener('servehub:counts', bump)
    return () => window.removeEventListener('servehub:counts', bump)
  }, [])
  useEffect(() => {
    let alive = true
    const load: Promise<Omit<SidebarData, 'fresh'>> =
      role === 'admin'
        ? Promise.all([
            api('hours.forReview', 'pending'),
            api('activities.list', { from: today() })
          ]).then(([h, a]) => ({
            unread: 0,
            pending: h.length,
            soon: a.filter((x) => x.status === 'open').slice(0, 4)
          }))
        : Promise.all([api('notifications.mine'), api('signups.mine')]).then(([n, mine]) => ({
            unread: n.filter((x) => !x.readAt).length,
            pending: 0,
            soon: mine.slice(0, 4)
          }))
    load
      .then((d) => {
        if (!alive) return
        // Change blindness: a shift that joins this list after a sign-up would appear unnoticed in the corner,
        // so it arrives with the green wash new rows use.
        const before = seen.current
        seen.current = new Set(d.soon.map((a) => a.id))
        setData({
          ...d,
          fresh: new Set(before ? d.soon.filter((a) => !before.has(a.id)).map((a) => a.id) : [])
        })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [role, location.pathname, tick])
  return data
}

const count = (n: number): string => (n > 99 ? '99+' : String(n))

/** One sidebar row. Hover is a colour change only; the current page gets one surface step and a hairline. */
const row =
  'flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-sm text-text-2 underline-offset-4 duration-feedback aria-[current=page]:transition-none hover:bg-sidebar-accent/60 hover:text-foreground not-focus-visible:active:bg-foreground/10 aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-foreground aria-[current=page]:shadow-[inset_0_0_0_1px_var(--border)] aria-[current=page]:hover:underline'

function Section({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="mt-6 first:mt-0">
      <p className="mb-2 px-2.5 text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

export function AppShell(): React.JSX.Element {
  const user = useUser()
  const { logout, theme, themePref, setThemePref, org } = useSession()
  const navigate = useNavigate()
  const side = useSidebarData(user.role)
  const [leaving, setLeaving] = useState(false)
  const { pathname, state } = useLocation()
  // A card flying into its page, or the once-per-login entrance, is already the motion: no second page fade.
  const nav = state as { preview?: unknown; welcome?: unknown } | null
  const calm = Boolean(nav?.preview || nav?.welcome)

  // Messages belong to the page they came from; clear them when the page changes.
  // Not on arrival, so the "Welcome" toast from sign-up survives the landing.
  const arrived = useRef(false)
  useEffect(() => {
    if (arrived.current) toast.dismiss()
    arrived.current = true
  }, [pathname])

  // Every page opens at its top, and its heading takes the focus unless the page focused a field of its own.
  const main = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    main.current!.scrollTop = 0
    if (!main.current!.contains(document.activeElement))
      main.current!.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname])

  // Keyboard shortcuts. Ignored while typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const t = e.target as HTMLElement
      if (
        t.closest('input, textarea, select, [contenteditable="true"]') ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        // A dialog or the shift sheet is up: a shortcut would change the page behind it.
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

  const badgeFor = (to: string): number =>
    to === '/admin/approvals' ? side.pending : to === '/notifications' ? side.unread : 0
  const detailPath = (a: Activity): string =>
    user.role === 'admin' ? `/admin/activities/${a.id}` : `/activities/${a.id}`

  return (
    <div className="flex h-svh" data-app-frame>
      <aside className="flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar on-green" data-print-hide>
        <div className="flex min-h-16 shrink-0 items-center gap-1.5 px-5 py-2">
          <BrandMark size={24} />
          <span className="min-w-0">
            <span className="block text-base leading-tight font-medium">Turnout</span>
            <span
              className="line-clamp-2 text-xs leading-tight break-words text-muted-foreground"
              title={org}
            >
              {org}
            </span>
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label="Main menu">
            <Section label="Menu">
              <ul className="space-y-0.5">
                {NAV[user.role].map((item) => {
                  const badge = badgeFor(item.to)
                  return (
                    <li key={item.to}>
                      <NavLink to={item.to} end={item.end} className={row}>
                        <item.icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {badge > 0 && (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {/* Rolls to the new count, so an approval or a read message is seen happening. */}
                            <Odometer value={badge} text={count(badge)} />
                            <span className="sr-only">{count(badge)}</span>
                            {item.to === '/admin/approvals' && (
                              <span className="sr-only"> entries waiting</span>
                            )}
                            {item.to === '/notifications' && (
                              <span className="sr-only"> unread</span>
                            )}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </Section>
          </nav>

          {side.soon.length > 0 && (user.role === 'admin' || pathname !== '/dashboard') && (
            <Section label={user.role === 'admin' ? 'Open shifts' : 'Coming up'}>
              <ul className="space-y-0.5">
                {side.soon.map((a) => (
                  <li key={a.id}>
                    <NavLink
                      to={detailPath(a)}
                      className={cn(
                        row,
                        side.fresh.has(a.id) && 'flash-wash'
                      )}
                      title={`${a.title}, ${a.type}`}
                    >
                      {/* The signature: every shift carries its activity-type dot. */}
                      {/* As wide as a menu icon, so both lists' text starts on one edge. */}
                      <span className="grid w-4 shrink-0 place-items-center" aria-hidden>
                        <span className="size-2 rounded-full" style={{ background: typeInk(a.type) }} />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{a.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {fmtDay(a.startAt).replace(/^\w+, /, '')}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <div className="shrink-0 space-y-0.5 border-t p-3">
          <NavLink to="/help" className={row}>
            <CircleHelp className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className="flex-1">Help &amp; questions</span>
            <kbd className="rounded border bg-background px-1 font-mono text-xs leading-4 text-muted-foreground">
              ?
            </kbd>
          </NavLink>
          {/* Not modal: a modal menu hides the app with aria-hidden while its controls stay focusable (axe aria-hidden-focus). */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="flex w-full items-center gap-1.5 rounded-lg p-1.5 text-left duration-feedback hover:bg-sidebar-accent/60 not-focus-visible:active:bg-foreground/10 data-[state=open]:bg-sidebar-accent/60">
              <span className="sr-only">Account menu for </span>
              <span
                className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-2xs font-medium"
                aria-hidden
              >
                {initials(user.fullName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight">{user.fullName}</span>
                <span className="block text-xs leading-tight text-muted-foreground">
                  {user.role === 'admin' ? 'Coordinator' : 'Volunteer'}
                </span>
              </span>
              <ChevronsUpDown
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.5}
                aria-hidden
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
              className="w-[var(--radix-dropdown-menu-trigger-width)]"
              // The page it opened already has the focus; don't pull it back to the menu.
              onCloseAutoFocus={(e) => {
                if (main.current?.contains(document.activeElement)) e.preventDefault()
              }}
            >
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {MENU[user.role].map((item) => (
                <DropdownMenuItem
                  key={item.to}
                  onSelect={() => navigate(item.to)}
                  aria-current={pathname.startsWith(item.to) ? 'page' : undefined}
                  className="aria-[current=page]:font-medium"
                >
                  <item.icon aria-hidden /> {item.label}
                </DropdownMenuItem>
              ))}
              {/* A submenu: Radix keeps it open while the pointer travels diagonally toward it (menu aim). */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  {theme === 'dark' ? <Moon aria-hidden /> : <Sun aria-hidden />} Theme
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup
                    value={themePref}
                    onValueChange={(v) => setThemePref(v as ThemePref)}
                  >
                    <DropdownMenuRadioItem value="dark">
                      <Moon aria-hidden /> Dark
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="light">
                      <Sun aria-hidden /> Light
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system">
                      <Monitor aria-hidden /> Match Windows
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                aria-busy={leaving || undefined}
                onSelect={async (e) => {
                  // The menu stays open with a spinner until the session has really ended.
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
                }}
              >
                {leaving ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <LogOut aria-hidden />} Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* relative: absolute children (sr-only text, chart layers) scroll inside main instead of stretching the page */}
      <main ref={main} id="main" className="relative min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
        {/* Keyed by page so each page change gets the short fade-and-rise; reduced motion turns it off. */}
        <div key={pathname} className={calm ? undefined : 'animate-page'}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
