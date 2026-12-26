import { describe, expect, it } from 'vitest'
import { EX } from '@/engine/exercises'
import { MISSING } from '@/engine/missing'
import type { Need } from '@/engine/types'
import { CUTS, fetch, SHOWS, THING } from './cuts'

const needs = [...new Set(Object.values(EX).flatMap((e) => e.need ?? []))] as Need[]

describe('what has to be fetched', () => {
  it('each thing has a picture that shows it, and words', () => {
    for (const n of needs) {
      expect(EX[SHOWS[n]]?.need, n).toBe(n)
      // a thing whose picture is not made yet has only words
      expect(!!CUTS[SHOWS[n]], n).toBe(!MISSING.includes(SHOWS[n]))
      expect(THING[n], n).toBeTruthy()
      expect(fetch(n, 'anywhere').join(' '), n).toBeTruthy()
    }
  })
  it('no cut belongs to an exercise that is gone or needs nothing', () => {
    for (const id of Object.keys(CUTS)) expect(EX[id]?.need, id).toBeTruthy()
  })
  it('the place on the thing lies inside its cut', () => {
    for (const [id, { area: [l, t, r, b], at: [x, y] }] of Object.entries(CUTS)) expect(x > l && x < r && y > t && y < b, id).toBe(true)
  })
})
