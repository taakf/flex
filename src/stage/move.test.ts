import { describe, expect, it } from 'vitest'
import { BREATH, breath } from './move'

describe('how she breathes', () => {
  it('breathes in, then out more slowly, and never jumps', () => {
    const w = Array.from({ length: BREATH * 120 }, (_, i) => breath(i / 60)), top = w.slice(0, BREATH * 60).indexOf(Math.max(...w.slice(0, BREATH * 60))) / 60
    expect([breath(-1), w[0]]).toEqual([0, 0])
    expect(Math.min(...w)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...w)).toBeCloseTo(1, 2)
    expect(top).toBeGreaterThan(1.8)
    expect(top).toBeLessThan(BREATH / 2)
    w.slice(1).forEach((x, i) => expect(Math.abs(x - w[i])).toBeLessThan(0.02))
  })
})
