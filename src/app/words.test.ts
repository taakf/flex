import { describe, expect, it } from 'vitest'
import { lastPart, piecesOf, setLevel, settle, wayOf } from '@/engine/plan'
import { simulate } from '@/engine/simulate'
import { GOALS, TRACKS } from '@/engine/program'
import { fresh, parse } from '@/engine/store'
import type { Low } from '@/engine/types'
import { addDays } from '@/lib/day'
import { backOf, standOf } from './words'

describe('the first day after a longer break', () => {
  const { state } = simulate({ count: 60 }), last = state.log.at(-1)!.d
  it('says what has changed by itself, and only then', () => {
    expect(backOf(state, addDays(last, 14))).toBeUndefined()
    expect(backOf(state, addDays(last, 15))).toBe('Welcome back: one easy round, a little lower')
    expect(backOf(state, addDays(last, 29))).toBe('Welcome back: one easy round, a little lower')
    // also when only one stretch on its own was done meanwhile, and no longer once a session is written down
    const on = settle(state, addDays(last, 15))
    expect(backOf(on, addDays(last, 16))).toBe('Welcome back: one easy round, a little lower')
    expect(backOf({ ...on, log: [...on.log, { ...on.log.at(-1)!, d: addDays(last, 15) }] }, addDays(last, 16))).toBeUndefined()
  })
  it('nothing was lowered where one still stood on the first steps', () => {
    const one = simulate({ count: 2, yes: () => false }).state
    expect(backOf(one, addDays(one.log.at(-1)!.d, 20))).toBe('Welcome back: one easy round')
  })
})

describe('own music', () => {
  const read = (x: object) => parse(JSON.stringify({ ...fresh(), ...x }))!
  it('is remembered on its own, also from the time before that', () => {
    expect(read({ sound: 'music' }).music).toBe(true)
    expect(read({ sound: 'off', music: true })).toMatchObject({ sound: 'off', music: true })
    expect(read({ sound: 'on' }).music).toBeUndefined()
  })
})

describe('where one stands', () => {
  const base = simulate({ count: 30, yes: () => false }).state, day = addDays(base.log.at(-1)!.d, 1), top = TRACKS.front.levels.length - 1
  const at = (lv: number, low?: Low, up?: number) => { const s = setLevel(base, 'front', lv, day); return { ...s, log: low ? [{ d: day, s: 'A' as const, m: 30, low, ...(up ? { up } : {}) }] : s.log.map((e) => ({ ...e, low: undefined })) } }
  it('the step, and what is left to the floor as soon as that was said once', () => {
    expect(standOf(at(1), 'front')).toBe(`Step 2 of ${top + 1}`)
    expect(standOf(at(1, 'hand'), 'front')).toBe(`Step 2 of ${top + 1} · a hand to go`)
    expect(standOf(at(1, 'hand'), 'front', true)).toBe(`Step 2 of ${top + 1}`)
  })
  it('past flat it is the height, never "the last step"', () => {
    expect(standOf(at(top + 2, 'flat', 7.5), 'front')).toBe('7.5 cm past flat')
    expect(standOf(at(top + 2, 'flat', 7.5), 'front', true)).toBe('7.5 cm past flat')
    expect(standOf(at(top + 2), 'front')).toBe('8 cm under each leg')
    // progress saved by a version with more heights than there are now stays at the last one
    expect(standOf(at(99), 'front')).toBe(standOf(at(top + 15), 'front'))
    expect(standOf(at(99), 'front')).toMatch(/^40.cm under each leg$/)
  })
  it('several ladders side by side: what is done is counted, and the pieces show the same', () => {
    expect(standOf(fresh(), 'knot')).toBe(`${wayOf(fresh(), 'knot')[1]} steps`)
    for (const { state: s } of simulate({ count: 200, yes: () => true }).plans.filter((_, i) => i % 20 === 5)) for (const g of GOALS) {
      const all = piecesOf(s, g.id), n = (x: string) => all.filter((y) => y === x).length
      expect(all.length, g.id).toBe(wayOf(s, g.id)[1])
      if (g.way.length > 1) { expect(standOf(s, g.id)).toBe(n('ok') ? `${n('ok')} of ${all.length} steps done` : `${all.length} steps`); expect(n('now')).toBeLessThanOrEqual(g.way.length) }
      else expect([n('ok') + 1, n('now')], g.id).toEqual([Math.max(wayOf(s, g.id)[0], 1), 1])
    }
  })
  it('the last piece is only full when the last height is reached', () => {
    const marks = TRACKS.front.levels[top].higher!.marks.length
    expect([top - 1, top, top + 1, top + marks - 1].map((lv) => lastPart(at(lv), 'front'))).toEqual([0, 1 / marks, 2 / marks, 1])
    // without a height there is nothing that fills up
    expect(lastPart(base, 'feet')).toBe(0)
    expect(lastPart(base, 'knot')).toBe(0)
  })
})
