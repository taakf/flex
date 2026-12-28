import { describe, expect, it } from 'vitest'
import { CATALOGUE } from '@/app/words'
import { begin, go } from './run'
import { EX } from './exercises'
import { homeOf, mayDo, single } from './single'
import { simulate } from './simulate'
import { TRACKS } from './program'
import { trains } from './plan'
import { fresh } from './store'
import { viewOf } from './view'

const all = CATALOGUE.flatMap((c) => c.ids)

describe('one stretch on its own', () => {
  it('every exercise of the list can be played from beginning to end', () => {
    for (const id of all) {
      const items = single(id)
      expect(items.length, id).toBe((EX[id].care || EX[id].tempo ? 1 : 2) * (EX[id].sides ? 2 : 1))
      for (const i of items) expect(i.seconds, id).toBeGreaterThanOrEqual(20)
      const v = viewOf(go(begin(items)))
      expect(v.name, id).toBe(EX[id].name)
      expect(v.line.length, id).toBeGreaterThan(3)
    }
  })
  it('on the first day: the first two steps, but nothing that loads the neck and nothing from further up', () => {
    const s = fresh(), begun = new Set(Object.values(TRACKS).filter((t) => trains(s, t.id)).map((t) => t.levels[0].ex))
    for (const id of ['splitfloor', 'splitmid', 'jackknife', 'lungelong', 'frog', 'middlefloor']) expect(mayDo(s, id), id).toBe(true)
    for (const id of all.filter((x) => EX[x].care && !begun.has(x))) expect(mayDo(s, id), id).toBe(false)
    for (const id of ['split', 'oversplit', 'knot', 'halfknot', 'lbh2', 'cheststandfloor']) expect(mayDo(s, id), id).toBe(false)
  })
  it('what has been reached may always be done', () => {
    const { state } = simulate({ count: 150 })
    for (const [k, t] of Object.entries(state.tracks)) for (let lv = 0; lv <= Math.min(t.lv, TRACKS[k].levels.length - 1); lv++) expect(mayDo(state, TRACKS[k].levels[lv].ex), `${k} ${lv}`).toBe(true)
  })
  it('knows where every exercise belongs', () => {
    for (const id of all) expect(homeOf(id), id).toBeDefined()
    expect(homeOf('split')).toMatchObject({ track: 'front' })
  })
})
