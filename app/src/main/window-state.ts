/**
 * Remembers the window's size, place and maximized state between launches, in window-state.json
 * in the data folder, and keeps the window on a screen that is connected now.
 */
import { app, screen, type BrowserWindow, type Rectangle } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

interface WindowState {
  bounds: Rectangle
  maximized: boolean
}
const statePath = (): string => join(app.getPath('userData'), 'window-state.json')

function read(): WindowState | null {
  try {
    const s = JSON.parse(readFileSync(statePath(), 'utf8')) as WindowState
    const b = s.bounds
    if (![b.x, b.y, b.width, b.height].every(Number.isFinite)) return null
    // Only if most of it is still on a connected screen; an unplugged monitor would open it out of reach.
    const area = screen.getDisplayMatching(b).workArea
    const seenW = Math.min(b.x + b.width, area.x + area.width) - Math.max(b.x, area.x)
    const seenH = Math.min(b.y + b.height, area.y + area.height) - Math.max(b.y, area.y)
    return seenW >= Math.min(b.width, 200) && seenH >= 50 ? s : null
  } catch {
    return null // first launch, or an unreadable file: use the default size
  }
}

/** Shrinks bounds to fit the work area and pulls them fully onto it; centers them when `center` is set. */
export function fitToArea(b: Rectangle, area: Rectangle, center: boolean): Rectangle {
  const width = Math.min(b.width, area.width)
  const height = Math.min(b.height, area.height)
  const clamp = (v: number, lo: number, span: number): number =>
    Math.min(Math.max(v, lo), lo + span)
  return {
    width,
    height,
    x: center
      ? area.x + Math.round((area.width - width) / 2)
      : clamp(b.x, area.x, area.width - width),
    y: center
      ? area.y + Math.round((area.height - height) / 2)
      : clamp(b.y, area.y, area.height - height)
  }
}

/** Puts a new window where it was last time, or fits it to the screen on first launch. */
export function restoreWindowState(win: BrowserWindow): void {
  const saved = read()
  const bounds = saved?.bounds ?? win.getBounds()
  // A smaller screen since last time (or a 1366x768 laptop on first launch) must not get a window larger than itself.
  const area = screen.getDisplayMatching(bounds).workArea
  win.setBounds(fitToArea(bounds, area, !saved))
  if (saved?.maximized) win.maximize()
}

/** Saves the size whenever the person finishes a resize or move, and on close, so a crash loses little. */
export function rememberWindowState(win: BrowserWindow): void {
  const save = (): void => {
    try {
      // Normal bounds, so un-maximizing next time returns to the size the person dragged it to.
      writeFileSync(
        statePath(),
        JSON.stringify({ bounds: win.getNormalBounds(), maximized: win.isMaximized() })
      )
    } catch {
      /* a read-only data folder only costs the remembered size */
    }
  }
  win.on('resized', save)
  win.on('moved', save)
  win.on('maximize', save)
  win.on('unmaximize', save)
  win.on('close', save)
}
