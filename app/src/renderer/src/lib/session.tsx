/**
 * Who is logged in, the organization's name, whether this install still needs first-run setup (and whether it
 * holds the example organization), plus light/dark theme. All are app-wide, so they live in
 * React context. The session itself is owned by the main process; this only
 * mirrors it so screens can render the right navigation.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode
} from 'react'
import { DEFAULT_ORGANIZATION, type SessionUser, type SetupStatus } from '@shared/types'
import { toast } from 'sonner'
import { flushCancels } from './hooks'
import { clearLeaving } from './leaving'
import { api } from './api'

interface SessionValue {
  user: SessionUser | null
  setUser: (u: SessionUser | null) => void
  logout: () => Promise<void>
  org: string
  setOrg: (name: string) => void
  /** No account exists yet: the app opens on first-run setup. */
  needsSetup: boolean
  /** The made-up example organization is loaded, so its demo accounts can be offered. */
  example: boolean
  /** Re-reads the setup status after setup or a demo reset changed it. */
  refreshSetup: () => Promise<void>
  /** The theme on screen. */
  theme: 'light' | 'dark'
  /** What the person picked: a theme, or to follow Windows. */
  themePref: ThemePref
  setThemePref: (pref: ThemePref) => void
}

export type ThemePref = 'light' | 'dark' | 'system'

const SessionContext = createContext<SessionValue | null>(null)

function readTheme(): ThemePref {
  try {
    // Light is the default; dark or system only when someone chose it. A new key, because
    // v2 was auto-saved as 'dark' on every launch back when Graphite was the default.
    const saved = localStorage.getItem('servehub-theme-v3')
    return saved === 'dark' || saved === 'system' ? saved : 'light'
  } catch {
    return 'light'
  }
}

const windowsDark = (): boolean => matchMedia('(prefers-color-scheme: dark)').matches
/** Re-renders the moment Windows switches between light and dark. */
const onWindowsTheme = (cb: () => void): (() => void) => {
  const mq = matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function SessionProvider({ children }: { children: ReactNode }): React.JSX.Element | null {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined)
  const [themePref, setThemePref] = useState<ThemePref>(readTheme)
  const systemDark = useSyncExternalStore(onWindowsTheme, windowsDark)
  const theme = themePref === 'system' ? (systemDark ? 'dark' : 'light') : themePref
  const [org, setOrg] = useState(DEFAULT_ORGANIZATION)
  const [setup, setSetup] = useState<Omit<SetupStatus, 'orgName'>>({
    needed: false,
    example: false
  })

  const applyStatus = useCallback((s: SetupStatus) => {
    setOrg(s.orgName)
    setSetup({ needed: s.needed, example: s.example })
  }, [])
  const refreshSetup = useCallback(() => api('setup.status').then(applyStatus), [applyStatus])

  useEffect(() => {
    // Render only once all are known, so no name or screen flashes before the real one.
    const fallback: SetupStatus = { needed: false, example: false, orgName: DEFAULT_ORGANIZATION }
    Promise.all([api('auth.me').catch(() => null), api('setup.status').catch(() => fallback)]).then(
      ([u, s]) => {
        applyStatus(s)
        setUser(u)
      }
    )
  }, [applyStatus])

  const who = user?.id
  useEffect(() => clearLeaving, [who]) // one person's cancels never mark the next one's shifts

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem('servehub-theme-v3', themePref)
    } catch {
      /* storage can be blocked; the theme just won't be remembered */
    }
  }, [themePref])

  const logout = useCallback(async () => {
    // Its own message says why; staying signed in keeps that message on screen, and logging out again works.
    if (!(await flushCancels())) throw new Error('A cancelled shift was not saved')
    await api('auth.logout')
    // Toasts belong to the session that raised them; one paused under the pointer outlived sign-out.
    toast.dismiss()
    setUser(null)
  }, [])

  if (user === undefined) return null // first instant while the session loads
  return (
    <SessionContext.Provider
      value={{
        user,
        setUser,
        logout,
        theme,
        themePref,
        setThemePref,
        org,
        setOrg,
        needsSetup: setup.needed,
        example: setup.example,
        refreshSetup
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}

/** For screens that only render after login. */
export function useUser(): SessionUser {
  const { user } = useSession()
  if (!user) throw new Error('Expected a logged-in user')
  return user
}
