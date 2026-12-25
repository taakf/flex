import { expect, it } from 'vitest'
import { TRACKS } from './program'
import { fresh, parse } from './store'

/* What is stored on the phone must mean the same picture after the ladders changed. */
const read = (tracks: object) => parse(JSON.stringify({ ...fresh(), tracks }))!.tracks

it('a ladder is found again by the name of its picture, not by its number', () => {
  const flat = TRACKS.front.levels.findIndex((l) => l.ex === 'split'), last = TRACKS.front.levels.length - 1
  expect(read({ front: { lv: 1, n: 5, at: 'split', best: 2, bestAt: 'oversplitback' } }).front).toMatchObject({ lv: flat, best: flat + 1, n: 5 })
  expect(read({ front: { lv: 3, n: 5, at: 'oversplitboth+2' } }).front.lv).toBe(last + 2)
  // a picture that is gone, or progress saved before there were names: the number counts
  expect(read({ front: { lv: 3, n: 5, at: 'gone' } }).front.lv).toBe(3)
  expect(read({ front: { lv: 3, n: 5 } }).front.lv).toBe(3)
  // a ladder that is gone does no harm
  expect(read({ squat: { lv: 1, n: 5, over: true }, middle: { lv: 1, n: 2 } })).toEqual({ middle: { lv: 1, n: 2 } })
})
