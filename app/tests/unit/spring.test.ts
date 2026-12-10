import { describe, expect, it } from 'vitest'
import { project, rubberband, velocityTracker } from '../../src/renderer/src/lib/spring'

describe('flick physics for the shift deck and sheet', () => {
  it('projects a flick forward in its own direction, and a still pointer nowhere', () => {
    expect(project(0)).toBe(0)
    expect(project(1000)).toBeCloseTo(499, 0) // 1000 px/s travels about half a screen
    expect(project(-1000)).toBeCloseTo(-499, 0)
  })

  it('resists more the further past the edge, and never passes the dimension', () => {
    const a = rubberband(50, 300)
    const b = rubberband(500, 300)
    expect(a).toBeLessThan(50)
    expect(b).toBeGreaterThan(a)
    expect(b).toBeLessThan(300)
    expect(rubberband(-50, 300)).toBeCloseTo(-a)
  })

  it('measures pointer speed, and reads a pause before release as zero', () => {
    let now = 0
    const v = velocityTracker(() => now)
    v.add(0)
    now = 50
    v.add(100)
    expect(v.get()).toBe(2000) // 100px in 50ms
    now = 300 // held still before letting go
    expect(v.get()).toBe(0)
  })
})
