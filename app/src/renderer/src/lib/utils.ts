import type { CSSProperties } from 'react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { motionMs } from './motion'

// Last element focused outside any dialog: the one to return to when a dialog closes.
// (Reading activeElement at open time fails: an autoFocus field inside the dialog wins the race,
// and Radix then skips its open-focus hook entirely.)
let lastFocusOutsideDialog: HTMLElement | null = null
document.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement
  if (!el.closest('[role="dialog"],[role="alertdialog"]')) lastFocusOutsideDialog = el
})

/**
 * Radix only restores focus to a <*Trigger>. Dialogs opened from React state have none,
 * so without this, closing one drops keyboard users on the page body.
 */
export function returnFocusOnClose(onCloseAutoFocus?: (e: Event) => void): (e: Event) => void {
  return (e) => {
    onCloseAutoFocus?.(e)
    const el = lastFocusOutsideDialog
    if (e.defaultPrevented || !el || el === document.body || !el.isConnected) return
    e.preventDefault()
    el.focus()
  }
}

/**
 * Runs a list refresh inside a browser view transition: rows that leave fade out, the rest
 * slide into the gap, new rows drop in. Only elements given a `viewTransitionName` move;
 * everything else crossfades. Skipped entirely under reduced motion.
 */
export function withViewTransition(update: () => Promise<unknown>): void {
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void update()
    return
  }
  // The timeout stops a slow or abandoned refresh from freezing the screen on the old snapshot.
  const t = document.startViewTransition({
    update: () => Promise.race([update(), new Promise((r) => setTimeout(r, motionMs('view-transition-cap')))]),
    types: ['refresh'] // main.css lets only refresh groups travel; card-to-page bands crossfade in place
  })
  void t.ready.then(flipGroups, () => {})
}

/**
 * Chromium animates a moving group's width and height. A row that changed size instead holds its final size and
 * travels by transform alone (translate plus a scale from its old size), so no layout runs per frame.
 */
function flipGroups(): void {
  for (const a of document.getAnimations()) {
    const fx = a.effect as KeyframeEffect | null
    if (!fx?.pseudoElement?.startsWith('::view-transition-group')) continue
    const [from, to] = fx.getKeyframes()
    if (!from || !to || (from.width === to.width && from.height === to.height)) continue
    const sx = parseFloat(String(from.width)) / parseFloat(String(to.width)) || 1
    const sy = parseFloat(String(from.height)) / parseFloat(String(to.height)) || 1
    const { duration, delay, fill } = fx.getTiming()
    a.cancel()
    document.documentElement.animate(
      { transform: [`${String(from.transform)} scale(${sx}, ${sy})`, String(to.transform)] },
      { duration, delay, fill, easing: String(from.easing ?? 'ease'), pseudoElement: fx.pseudoElement }
    )
  }
}

/**
 * Props for one container in the once-per-login dashboard entrance. The caller sets each container's delay
 * (the home uses an even 45ms, capped at the ninth) and how far it rises.
 */
export function entrance(on: boolean, delay: number, rise: number): { className?: string; style?: CSSProperties } {
  if (!on) return {}
  return { className: 'animate-enter', style: { animationDelay: `${delay}ms`, '--rise': `${rise}px` } as CSSProperties }
}

/** Merges Tailwind class names, letting later classes override earlier ones. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
