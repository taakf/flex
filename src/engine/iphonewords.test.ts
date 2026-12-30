import { describe, expect, it } from 'vitest'
import swift from '../../test/iphone/Tests/FlexOnIPhone.swift?raw'
import { ALL } from './exercises'

/* The iPhone test finds a stretch by the words on the screen. When those words change, it would press past the stretch and fail twenty minutes later. */
describe('the words the iPhone test looks for', () => {
  it('are still words of a stretch', () => {
    const looks = [...swift.matchAll(/label CONTAINS '([^']+)'/g)].map((m) => m[1])
    expect(looks.length).toBeGreaterThan(0)
    const words = ALL.flatMap((e) => [e.name, e.how, e.hold, e.ease, e.tip, e.feel]).join('\n')
    for (const w of looks) expect(words, w).toContain(w)
  })
})
