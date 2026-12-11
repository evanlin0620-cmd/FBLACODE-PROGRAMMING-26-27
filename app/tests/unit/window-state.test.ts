/** A remembered window must come back fully on today's screen, even if that screen is smaller. */
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({ app: {}, screen: {} }))
const { fitToArea } = await import('../../src/main/window-state')

const area = { x: 0, y: 0, width: 1366, height: 728 }

describe('fitToArea', () => {
  it('keeps a window that already fits where it was', () => {
    expect(fitToArea({ x: 100, y: 50, width: 1000, height: 600 }, area, false)).toEqual({
      x: 100,
      y: 50,
      width: 1000,
      height: 600
    })
  })
  it('shrinks a window saved on a bigger monitor and pulls it on screen', () => {
    expect(fitToArea({ x: 400, y: 300, width: 1920, height: 1040 }, area, false)).toEqual(area)
  })
  it('pulls a half-off-screen window back fully onto the screen', () => {
    expect(fitToArea({ x: 900, y: -20, width: 1000, height: 600 }, area, false)).toEqual({
      x: 366,
      y: 0,
      width: 1000,
      height: 600
    })
  })
  it('centers the first-launch window', () => {
    expect(fitToArea({ x: 0, y: 0, width: 1280, height: 820 }, area, true)).toEqual({
      x: 43,
      y: 0,
      width: 1280,
      height: 728
    })
  })
})
