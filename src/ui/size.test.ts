import { describe, expect, it } from 'vitest'
import { measure } from './size'

/** width, height, and what clock, camera and bar take: top, right, bottom, left */
const PHONES: [string, number, number, number[]][] = [
  ['the smallest', 320, 568, [20, 0, 0, 0]], ['SE', 375, 667, [20, 0, 0, 0]], ['mini', 375, 812, [50, 0, 34, 0]], ['15', 393, 852, [59, 0, 34, 0]], ['17 Pro', 402, 874, [62, 0, 34, 0]], ['17 Pro Max', 440, 956, [62, 0, 34, 0]],
]

describe('the sizes of a session', () => {
  it.each(PHONES)('upright: under her fit the name, three lines, the clock and its keys, and a third of the page is hers (%s)', (_, w, h, safe) => {
    const s = measure(w, h, safe), below = 6 + (22 * 1.24 + 94 + 15 + 124) * s.k + 48 + Math.max(s.sb, 12), above = s.st + 50 + Math.max(62 * s.k, 52)
    expect(s.land).toBe(false)
    expect(h - below - above).toBeGreaterThan(h * 0.29)
    // "2:30" beside the key that stops the clock
    expect(104 * 2.12 * s.k + (18 + 92) * s.k).toBeLessThanOrEqual(w - 2 * s.gut)
    expect(s.gut).toBe(w <= 360 ? 16 : 20)
  })
  it.each(PHONES)('on its side: the words fit into the height (%s)', (_, w, h, [t, , b]) => {
    const s = measure(h, w, [0, t, b ? 21 : 0, t])
    expect(s.land).toBe(true)
    expect(s.st + 50 + 6 + (22 * 1.24 + 80 + 15 + 124) * s.k + 44 + Math.max(s.sb - 8, 6)).toBeLessThanOrEqual(w + 1)
  })
  it('in Safari the page begins below the clock of the phone', () => { expect(measure(393, 700, [0, 0, 0, 0]).bar).toBe(true); expect(measure(393, 852, [59, 0, 34, 0]).bar).toBe(false) })
})
