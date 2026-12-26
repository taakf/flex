import { describe, expect, it } from 'vitest'
import { measure } from './size'

/** width, height, and what clock, camera and bar take: top, right, bottom, left */
const PHONES: [string, number, number, number[]][] = [
  ['the smallest', 320, 568, [20, 0, 0, 0]], ['SE', 375, 667, [20, 0, 0, 0]], ['mini', 375, 812, [50, 0, 34, 0]], ['15', 393, 852, [59, 0, 34, 0]], ['17 Pro', 402, 874, [62, 0, 34, 0]], ['17 Pro Max', 440, 956, [62, 0, 34, 0]],
]

describe('one floor line for every phone', () => {
  it.each(PHONES)('upright: she stands above the words, and the clock with its keys fits below (%s)', (_, w, h, safe) => {
    const s = measure(w, h, safe), floor = s.fy + 0.735 * s.fw * 1.5
    expect(s.land).toBe(false)
    expect(floor).toBeCloseTo(0.492 * h, 0)
    // the hand she reaches up with stays clear of the clock of the phone
    expect(s.fy + 0.12 * s.fw * 1.5).toBeGreaterThan(s.st * 0.5)
    expect(s.fw).toBeLessThanOrEqual(w)
    expect(floor + 20 + 372 * s.k).toBeLessThanOrEqual(h - s.sb + 1)
  })
  it.each(PHONES)('on its side: she has the right half to herself (%s)', (_, w, h, [t, , b]) => {
    const s = measure(h, w, [0, t, b ? 21 : 0, t]), left = s.fx + 0.05 * s.fw, right = s.fx + 0.95 * s.fw
    expect(s.land).toBe(true)
    expect(left).toBeGreaterThan(h * 0.44)
    expect(right).toBeLessThanOrEqual(h)
    expect(s.fy + 0.735 * s.fw * 1.5).toBeLessThanOrEqual(w)
  })
  it('on a computer she does not leave the window', () => {
    for (const [w, h] of [[1280, 800], [1920, 1080], [1100, 1000]]) {
      const s = measure(w, h, [0, 0, 0, 0])
      expect(s.fx + 0.97 * s.fw).toBeLessThanOrEqual(w)
      expect(s.fy + 0.12 * s.fw * 1.5).toBeGreaterThanOrEqual(0)
    }
  })
})
