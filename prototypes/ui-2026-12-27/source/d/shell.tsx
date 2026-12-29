// PROTOTYPE variant D: the frame. A slim rail on the room's own colour, and the page.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Award, Bell, CalendarDays, CircleHelp, ClipboardCheck, Clock, FileText, History, KeyRound, ListTodo, LogOut, Mail, Monitor, Moon, Search, Settings, Sun, User, Users, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BrandMark } from '@/components/brand-mark'
import { api } from '@/lib/api'
import { initials } from '@/lib/format'
import { useSession, useUser, type ThemePref } from '@/lib/session'
import { LEAVE, unsaved } from '@/lib/unsaved'

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean }

const RAIL: Record<'volunteer' | 'admin', Item[]> = {
  volunteer: [
    { to: '/dashboard', label: 'Next', icon: ListTodo },
    { to: '/activities', label: 'Find', icon: Search },
    { to: '/shifts', label: 'Shifts', icon: CalendarDays },
    { to: '/hours', label: 'Hours', icon: Clock }
  ],
  admin: [
    { to: '/admin', label: 'Next', icon: ListTodo, end: true },
    { to: '/admin/activities', label: 'Shifts', icon: CalendarDays },
    { to: '/admin/approvals', label: 'Hours', icon: ClipboardCheck },
    { to: '/admin/volunteers', label: 'People', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: FileText }
  ]
}
const MENU: Record<'volunteer' | 'admin', Item[]> = {
  volunteer: [
    { to: '/profile', label: 'My profile', icon: User },
    { to: '/certificate', label: 'My certificate', icon: Award },
    { to: '/account', label: 'My account', icon: KeyRound }
  ],
  admin: [
    { to: '/admin/outbox', label: 'Email outbox', icon: Mail },
    { to: '/admin/audit', label: 'Audit log', icon: History },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    { to: '/account', label: 'My account', icon: KeyRound }
  ]
}

const spot =
  'relative flex h-[3.4rem] w-full flex-col items-center justify-center gap-1 rounded-2xl text-xs text-text-2 hover:bg-secondary hover:text-foreground aria-[current=page]:bg-foreground/12 aria-[current=page]:font-semibold aria-[current=page]:text-foreground'

function Spot({ item, count = 0, of = '' }: { item: Item; count?: number; of?: string }): React.JSX.Element {
  return (
    <li>
      <NavLink to={item.to} end={item.end} className={spot}>
        <item.icon className="size-[1.35rem]" strokeWidth={1.75} aria-hidden />
        {item.label}
        {count > 0 && (
          <span className="absolute top-1 right-2.5 grid h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-primary px-1 text-2xs leading-none font-medium text-primary-foreground tabular-nums">
            {count > 99 ? '99+' : count}
            <span className="sr-only"> {of}</span>
          </span>
        )}
      </NavLink>
    </li>
  )
}

export function Shell(): React.JSX.Element {
  const user = useUser()
  const { logout, theme, themePref, setThemePref, org } = useSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [count, setCount] = useState(0)
  const [tick, setTick] = useState(0)
  const main = useRef<HTMLElement>(null)
  const admin = user.role === 'admin'

  useEffect(() => {
    const bump = (): void => setTick((t) => t + 1)
    window.addEventListener('servehub:counts', bump)
    return () => window.removeEventListener('servehub:counts', bump)
  }, [])
  useEffect(() => {
    let alive = true
    const load = admin
      ? api('hours.forReview', 'pending').then((h) => h.length)
      : api('notifications.mine').then((n) => n.filter((x) => !x.readAt).length)
    load.then((n) => alive && setCount(n)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [admin, pathname, tick])

  const arrived = useRef(false)
  useEffect(() => {
    if (arrived.current) toast.dismiss()
    arrived.current = true
  }, [pathname])
  useLayoutEffect(() => {
    main.current!.scrollTop = 0
    if (!main.current!.contains(document.activeElement)) main.current!.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname, search])
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.target as HTMLElement).closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"], [role="alertdialog"]')) return
      const search = document.querySelector<HTMLInputElement>('[data-page-search]')
      if (e.key === '/' && search) {
        e.preventDefault()
        search.focus()
      } else if (e.key === '?') {
        e.preventDefault()
        navigate('/help')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="flex h-svh" data-app-frame>
      <aside className="flex w-[5.5rem] shrink-0 flex-col items-center px-2.5 pt-5 pb-3" data-print-hide>
        <div title={`Turnout, ${org}`} className="mb-5 [@media(max-height:700px)]:mb-3">
          <BrandMark size={38} />
          <span className="sr-only">Turnout, {org}</span>
        </div>
        <nav aria-label="Main menu" className="flex w-full flex-1 flex-col justify-between">
          <ul className="space-y-1">
            {RAIL[user.role].map((i) => (
              <Spot key={i.to} item={i} count={i.to === '/admin/approvals' ? count : 0} of="waiting" />
            ))}
          </ul>
          <ul className="space-y-1">
            {!admin && <Spot item={{ to: '/notifications', label: 'Inbox', icon: Bell }} count={count} of="unread" />}
            <Spot item={{ to: '/help', label: 'Help', icon: CircleHelp }} />
            <li>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger className={spot}>
                  <span className="grid size-[1.6rem] place-items-center rounded-full bg-foreground text-2xs font-medium text-background" aria-hidden>
                    {initials(user.fullName)}
                  </span>
                  You
                  <span className="sr-only">, account menu</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="right"
                  align="end"
                  className="min-w-60"
                  onCloseAutoFocus={(e) => {
                    if (main.current?.contains(document.activeElement)) e.preventDefault()
                  }}
                >
                  <DropdownMenuLabel>
                    {user.fullName}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {admin ? 'Coordinator' : 'Volunteer'}, {org}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {MENU[user.role].map((i) => (
                    <DropdownMenuItem key={i.to} onSelect={() => navigate(i.to)}>
                      <i.icon aria-hidden /> {i.label}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>{theme === 'dark' ? <Moon aria-hidden /> : <Sun aria-hidden />} Theme</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup value={themePref} onValueChange={(v) => setThemePref(v as ThemePref)}>
                        <DropdownMenuRadioItem value="light"><Sun aria-hidden /> Light</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="dark"><Moon aria-hidden /> Dark</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="system"><Monitor aria-hidden /> Match Windows</DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={async () => {
                      if (unsaved.ask && !(await unsaved.ask())) return
                      try {
                        await logout()
                        navigate('/login', { state: LEAVE })
                      } catch {
                        toast.error('Could not log out. Try again.')
                      }
                    }}
                  >
                    <LogOut aria-hidden /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          </ul>
        </nav>
      </aside>
      <main ref={main} id="main" className="relative min-w-0 flex-1 overflow-y-auto">
        {/* Changing view within a route must also reload its data after a decision. */}
        <Outlet key={admin ? search : undefined} />
      </main>
    </div>
  )
}
