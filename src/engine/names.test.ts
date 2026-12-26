import { expect, it } from 'vitest'
import { TRACKS } from './program'
import { fresh, MOVED, parse } from './store'

/* What is stored on the phone must mean the same picture after the ladders changed. */
const read = (tracks: object) => parse(JSON.stringify({ ...fresh(), tracks }))!.tracks

it('a ladder is found again by the name of its picture, not by its number', () => {
  const flat = TRACKS.front.levels.findIndex((l) => l.ex === 'split'), last = TRACKS.front.levels.length - 1
  expect(read({ front: { lv: 1, n: 5, at: 'split', best: 2, bestAt: 'oversplitback' } }).front).toMatchObject({ lv: flat, best: flat + 1, n: 5 })
  expect(read({ front: { lv: 3, n: 5, at: 'oversplitboth+2' } }).front.lv).toBe(last + 2)
  // a picture that is gone, or progress saved before there were names: the number counts
  expect(read({ front: { lv: 3, n: 5, at: 'gone' } }).front.lv).toBe(3)
  expect(read({ front: { lv: 3, n: 5 } }).front.lv).toBe(3)
  // a picture that left its ladder: the closest one that is still in it, and it starts from zero there
  expect(read({ hips: { lv: 7, n: 9, at: 'lbh2', best: 7, bestAt: 'lbh2' } }).hips).toMatchObject({ lv: TRACKS.hips.levels.findIndex((l) => l.ex === 'lbback'), n: 0 })
  expect(read({ hips: { lv: 0, n: 4, at: 'figure4' }, back: { lv: 0, n: 12, at: 'chestpillow' } })).toMatchObject({ hips: { lv: 0, n: 0 }, back: { lv: 0, n: 0 } })
  for (const [t, m] of Object.entries(MOVED)) for (const [old, x] of Object.entries(m)) { const has = (id: string) => TRACKS[t].levels.some((l) => l.ex === id); expect([has(old), has(x)], `${t} ${old}`).toEqual([false, true]) }
  // one that is still there keeps what it had, although its number changed
  expect(read({ back: { lv: 3, n: 5, at: 'bridge' } }).back).toMatchObject({ lv: TRACKS.back.levels.findIndex((l) => l.ex === 'bridge'), n: 5 })
  // a ladder that is gone does no harm
  expect(read({ squat: { lv: 1, n: 5, over: true }, middle: { lv: 1, n: 2 } })).toEqual({ middle: { lv: 1, n: 2 } })
})
