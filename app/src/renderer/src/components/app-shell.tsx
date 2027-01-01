/** The frame around every signed-in page: the green sidebar, with the next few shifts under its links. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router'
import {
  Award,
  Bell,
  CalendarDays,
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
  Users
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BrandMark } from '@/components/brand-mark'
import { Odometer } from '@/components/count-up'
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { api } from '@/lib/api'
import { closedLabel, initials, today } from '@/lib/format'
import { LEAVE_TOAST } from '@/lib/hooks'
import { markLeft, useLeaving } from '@/lib/leaving'
import { LEAVE, unsaved } from '@/lib/unsaved'
import { cn } from '@/lib/utils'
import type { Activity } from '@shared/types'
import { DayTile, longDay, useBack } from '@/components/kit'

const NAV = {
  volunteer: [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/activities', label: 'Find a shift', icon: Search },
    { to: '/shifts', label: 'My shifts', icon: CalendarDays },
    { to: '/hours', label: 'My hours', icon: Clock },
    { to: '/certificate', label: 'Certificates', icon: Award },
    { to: '/notifications', label: 'Notifications', icon: Bell, says: 'unread' }
  ],
  admin: [
    { to: '/admin', label: 'Home', icon: Home, end: true },
    { to: '/admin/activities', label: 'Shifts', icon: CalendarDays },
    { to: '/admin/approvals', label: 'Hours to check', icon: ClipboardCheck, says: 'waiting' },
    { to: '/admin/volunteers', label: 'Volunteers', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: FileText }
  ]
}
const ACCOUNT = { to: '/account', label: 'My account', icon: KeyRound }
const MENU = {
  volunteer: [{ to: '/profile', label: 'My profile', icon: User }, ACCOUNT],
  admin: [
    { to: '/admin/outbox', label: 'Sent messages', icon: Mail },
    { to: '/admin/audit', label: 'Audit log', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    ACCOUNT
  ]
}

interface Side {
  /** Unread messages for a volunteer, hour logs waiting for a coordinator. */
  count: number
  /** The volunteer's own shifts, or for a coordinator the ones with a free spot, soonest first. */
  soon: Activity[]
  /** Ids in `soon` that weren't there on the previous load. */
  fresh: ReadonlySet<number>
}

/** Refreshed whenever the page changes or a screen asks (refreshNavCounts). */
function useSide(role: 'volunteer' | 'admin'): Side {
  const { pathname } = useLocation()
  const [side, setSide] = useState<Side>({ count: 0, soon: [], fresh: new Set() })
  const [tick, setTick] = useState(0)
  const seen = useRef<Set<number> | null>(null)
  useEffect(() => {
    const bump = (): void => setTick((t) => t + 1)
    window.addEventListener('servehub:counts', bump)
    return () => window.removeEventListener('servehub:counts', bump)
  }, [])
  useEffect(() => {
    let alive = true
    const load =
      role === 'admin'
        ? Promise.all([api('hours.forReview', 'pending'), api('activities.list', { from: today() })]).then(
            ([h, a]) => ({ count: h.length, soon: a.filter((x) => !closedLabel(x) && x.confirmed < x.capacity) })
          )
        : Promise.all([api('notifications.mine'), api('signups.mine')]).then(([n, mine]) => ({
            count: n.filter((m) => !m.readAt).length,
            soon: mine
          }))
    load
      .then((d) => {
        if (!alive) return
        const before = seen.current
        seen.current = new Set(d.soon.map((a) => a.id))
        setSide({ ...d, fresh: new Set(before ? d.soon.filter((a) => !before.has(a.id)).map((a) => a.id) : []) })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [role, pathname, tick])
  return side
}

/** One sidebar row. The current page is a white pill, the same white as the page beside it. Never animated. */
const row =
  'flex min-h-9 items-center gap-2.5 rounded-full px-3 max-lg:gap-1.5 text-sm font-semibold text-text-2 hover:bg-accent hover:text-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-[var(--frame)] aria-[current=true]:text-foreground'

export function Brand({ children }: { children?: ReactNode }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark size={28} stroke="var(--mark)" />
      <div className="min-w-0">
        <p className="text-lg leading-tight font-bold tracking-tight">Turnout</p>
        {children}
      </div>
    </div>
  )
}

export function ExampleTag(): React.JSX.Element {
  return <span className="inline-block shrink-0 rounded-full bg-warning-bg px-2 text-2xs leading-5 font-semibold text-warning">Example data</span>
}

/** Where each visit was scrolled to, and the link that led on from it, by history entry: Back returns to both. */
const places = new Map<string, { top: number; link?: string | null }>()

export function AppShell(): React.JSX.Element {
  const user = useUser()
  const { logout, theme, themePref, setThemePref, org, example } = useSession()
  const navigate = useNavigate()
  const side = useSide(user.role)
  const [leaving, setLeaving] = useState(false)
  const { pathname, state, key } = useLocation()
  const arrival = useNavigationType()
  const back = useBack()
  // A flyer flying into its page, or the once-per-login entrance, is already the motion: no second page fade.
  const nav = state as { preview?: unknown; welcome?: unknown } | null
  const calm = Boolean(nav?.preview || nav?.welcome)
  const main = useRef<HTMLElement>(null)

  // Messages belong to the page they came from. Not on arrival, so the welcome toast survives the landing.
  const arrived = useRef(false)
  useEffect(() => {
    // Except a cancelled shift's, which holds its Undo.
    if (arrived.current) for (const t of toast.getToasts()) if (!String(t.id).startsWith(LEAVE_TOAST)) toast.dismiss(t.id)
    arrived.current = true
  }, [pathname])
  useLayoutEffect(() => {
    const area = main.current!
    // A hand-written hash has the key "default", shared by every such entry.
    const place = arrival === 'POP' && key !== 'default' ? places.get(key) : undefined
    const top = place?.top ?? 0
    area.scrollTop = top
    let heading: HTMLElement | null = null
    /** True once the heading has the focus, or the link they left by, and the page is as far down as it was. */
    const settle = (): boolean => {
      if (area.scrollTop < top) area.scrollTop = top
      if (!heading) {
        heading = area.querySelector('h1')
        if (!area.contains(document.activeElement)) heading?.focus({ preventScroll: true })
      }
      const link = place?.link ? area.querySelector<HTMLElement>(`a[href="${CSS.escape(place.link)}"]`) : null
      if (link && document.activeElement === heading) link.focus({ preventScroll: true })
      return heading !== null && area.scrollTop >= top - 1 && (!place?.link || link !== null)
    }
    if (settle()) return
    // Headings and lists that need data mount just after the route change.
    const observer = new MutationObserver(() => {
      if (settle()) observer.disconnect()
    })
    observer.observe(area, { childList: true, subtree: true })
    // Someone already doing something is never moved.
    const stop = (): void => observer.disconnect()
    const moves = ['wheel', 'pointerdown', 'keydown'] as const
    if (place) moves.forEach((m) => window.addEventListener(m, stop, { passive: true }))
    return () => {
      stop()
      moves.forEach((m) => window.removeEventListener(m, stop))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new page moves; how it was reached is read then
  }, [pathname])
  // After the effect above, which reads the place this one overwrites.
  const entry = useRef(key)
  useLayoutEffect(() => {
    entry.current = key
  }, [key])
  const note = (link?: string | null): void => {
    places.set(entry.current, { link: link ?? places.get(entry.current)?.link, top: main.current!.scrollTop })
  }

  // Alt with an arrow and the mouse's side buttons go back and forward, as in a browser.
  const go = useRef(back)
  useLayoutEffect(() => {
    go.current = back
  })
  useEffect(() => {
    const busy = (): boolean => document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
    const onKey = (e: KeyboardEvent): void => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      // On a Mac these keys move the cursor by a word.
      if (navigator.platform.startsWith('Mac') && (e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      if (e.repeat || busy()) return
      if (e.key === 'ArrowLeft') go.current(true)
      else void navigate(1)
    }
    const onMouse = (e: MouseEvent): void => {
      if (e.button !== 3 && e.button !== 4) return
      e.preventDefault() // Chromium's own back would be a second step
      if (busy()) return
      if (e.button === 3) go.current(false)
      else void navigate(1)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mouseup', onMouse)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mouseup', onMouse)
    }
  }, [navigate])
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

  const base = user.role === 'admin' ? '/admin/activities' : '/activities'
  const left = useLeaving()
  const soon = markLeft(side.soon, left).filter((a) => a.mySignup !== 'cancelled').slice(0, 3)
  const showSoon = soon.length > 0 && pathname !== (user.role === 'admin' ? '/admin' : '/dashboard')
  // With that shift's own row marked below, its section is only where it belongs.
  const inSoon = showSoon && soon.some((a) => pathname === `${base}/${a.id}`)
  return (
    <div className="flex h-svh" data-app-frame>
      <aside className="green-frame flex w-60 shrink-0 flex-col max-lg:w-52" data-print-hide>
        <div className="px-5 pt-6 pb-5">
          <Brand>
            <p className="line-clamp-2 text-xs leading-tight [overflow-wrap:anywhere] text-muted-foreground" title={org}>{org}</p>
          </Brand>
          {example && <div className="mt-3"><ExampleTag /></div>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-1">
          <nav aria-label="Main menu">
            <ul className="space-y-1">
              {NAV[user.role].map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    // Already here: start again from the top.
                    onClick={() => n.to === pathname && main.current?.scrollTo(0, 0)}
                    data-nav={n.to} end={'end' in n} aria-current={inSoon ? 'true' : 'page'} className={row}>
                    <n.icon className="size-[1.1rem] shrink-0" strokeWidth={1.9} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{n.label}</span>
                    {'says' in n && side.count > 0 && (
                      <span className="tabular-nums">
                        {/* Rolls to the new count, so an approval or a read message is seen happening. */}
                        <Odometer value={side.count} text={side.count > 99 ? '99+' : String(side.count)} />
                        <span className="sr-only">{side.count} {n.says}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {/* The volunteer home already shows these, so the sidebar leaves them out there. */}
          {showSoon && (
            <section aria-labelledby="soon" className="mt-7 [@media(max-height:680px)]:hidden">
              <h2 id="soon" className="mb-2 px-3 text-xs text-muted-foreground">
                {user.role === 'admin' ? 'Next open shifts' : 'Your next shifts'}
              </h2>
              <ul className="space-y-1">
                {soon.map((a) => (
                  <li key={a.id}>
                    <NavLink
                      to={`${base}/${a.id}`}
                      title={`${a.title}, ${longDay(a.startAt)}${a.mySignup === 'waitlisted' ? ', on the waitlist' : ''}`}
                      className={cn(row, 'rounded-2xl px-2 py-1.5 font-medium', side.fresh.has(a.id) && 'flash-wash')}
                    >
                      <DayTile stamp={a.startAt} type={a.type} size="sm" />
                      <span className="min-w-0 flex-1 leading-tight">
                        {a.mySignup === 'waitlisted' && <span className="block text-2xs text-muted-foreground">On the waitlist</span>}
                        <span className="line-clamp-2">{a.title}</span>
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="shrink-0 space-y-1 px-3 pt-2 pb-4">
          <NavLink to="/help" className={row}>
            <CircleHelp className="size-[1.1rem] shrink-0" strokeWidth={1.9} aria-hidden />
            <span className="flex-1">Help</span>
            <kbd className="font-sans text-xs opacity-75">?</kbd>
          </NavLink>
          {/* Not modal: a modal menu hides the app with aria-hidden while its controls stay focusable. */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 text-left hover:bg-accent data-[state=open]:bg-accent">
              <span className="sr-only">Account menu for </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold" aria-hidden>
                {initials(user.fullName)}
              </span>
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-left text-sm leading-tight font-semibold">{user.fullName}</span>
                <span className="block text-xs leading-tight text-muted-foreground">
                  {user.role === 'admin' ? 'Coordinator' : 'Volunteer'}
                </span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
              // Above the messages (Sonner uses 999999999), which sit over the same corner.
              className="z-[1000000000] w-[var(--radix-dropdown-menu-trigger-width)]"
              // The page it opened already has the focus; don't pull it back to the menu.
              onCloseAutoFocus={(e) => {
                if (main.current?.contains(document.activeElement)) e.preventDefault()
              }}
            >
              <DropdownMenuLabel className="font-normal">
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
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  {theme === 'dark' ? <Moon aria-hidden /> : <Sun aria-hidden />} Theme
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="z-[1000000000]">
                  <DropdownMenuRadioGroup value={themePref} onValueChange={(v) => setThemePref(v as ThemePref)}>
                    <DropdownMenuRadioItem value="light"><Sun aria-hidden /> Light</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="dark"><Moon aria-hidden /> Dark</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system"><Monitor aria-hidden /> Match this computer</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem aria-busy={leaving || undefined} onSelect={(e) => void signOut(e)}>
                {leaving ? <Loader2 aria-hidden className="animate-spin" /> : <LogOut aria-hidden />} Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <main
        ref={main}
        id="main"
        onScroll={() => note()}
        onClickCapture={(e) => note((e.target as HTMLElement).closest('a')?.getAttribute('href'))}
        className="relative min-w-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable]"
      >
        <div key={pathname} className={calm ? undefined : 'animate-page'}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
