import { describe, expect, it } from 'vitest'
import { ALL, EX } from './exercises'
import { PROOF, SOURCES } from './proof'

describe('every exercise has something behind it', () => {
  it('nothing without an entry, no entry without an exercise', () => {
    expect(ALL.map((e) => e.id).filter((id) => !PROOF[id])).toEqual([])
    expect(Object.keys(PROOF).filter((id) => !EX[id])).toEqual([])
  })
  it('a study, or at least two coaches who work independently of each other', () => {
    for (const [id, p] of Object.entries(PROOF)) {
      for (const f of p.from) expect(SOURCES[f], `${id}: ${f}`).toBeDefined()
      if (p.by === 'coaches') expect(new Set(p.from.filter((f) => !SOURCES[f][2]).map((f) => SOURCES[f][0])).size, id).toBeGreaterThanOrEqual(2)
      else if (p.by !== 'own') expect(p.from.some((f) => SOURCES[f][2]), id).toBe(true)
    }
  })
  it('only the split machine stands there without proof, says so, and is never part of the program itself', () => {
    expect(Object.entries(PROOF).filter(([, p]) => p.by === 'own').map(([id]) => id)).toEqual(['machine'])
    // a note stands there too where people show it and nobody has written down how it is learned: the last two pictures of the way behind the back
    expect(Object.entries(PROOF).filter(([, p]) => p.note).map(([id]) => id).sort()).toEqual(['knot', 'knottowel', 'lyingcurl', 'machine'])
  })
  it('no source is listed for nothing, none twice, all are links', () => {
    const cited = new Set(Object.values(PROOF).flatMap((p) => p.from))
    expect(Object.keys(SOURCES).filter((k) => !cited.has(k))).toEqual([])
    const links = Object.values(SOURCES).map((s) => s[1])
    expect(links.filter((l, i) => links.indexOf(l) !== i)).toEqual([])
    for (const l of links) expect(l).toMatch(/^https?:\/\/\S+$/)
  })
})
