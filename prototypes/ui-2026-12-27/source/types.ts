// PROTOTYPE (throwaway): whole-app redesigns, switched by ?variant=c|e|f|g. No ?variant is the current UI.
import type { ComponentType } from 'react'

export interface ProtoVariant {
  key: 'b' | 'c' | 'd' | 'e' | 'f' | 'g'
  name: string
  /** Replaces AppShell (renders its own <Outlet />). Missing: the current shell. */
  Shell?: ComponentType
  /** Keyed by the route path in App.tsx, e.g. '/admin/activities/:id'. Missing: the current page. */
  pages: Record<string, ComponentType>
}
