import { expect, it } from 'vitest'
import { ALL, EX } from './exercises'
import { ABOVE, GUIDE, SQUARE } from './guide'

const words = (x: string) => x.split(/\s+/).filter(Boolean).length

it('every stretch says how it is done right, in few and whole sentences', () => {
  expect(Object.keys(GUIDE).sort()).toEqual(ALL.map((e) => e.id).sort())
  for (const [id, g] of Object.entries(GUIDE)) {
    expect(g.steps.length, id).toBeGreaterThanOrEqual(3)
    expect(g.steps.length, id).toBeLessThanOrEqual(5)
    for (const s of g.steps) expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(13)
    for (const s of [g.toes, g.feel]) expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(16)
    for (const s of [g.wrong, g.fix]) expect(words(s), `${id}: ${s}`).toBeLessThanOrEqual(12)
    for (const s of [...g.steps, g.toes, g.feel, g.wrong, g.fix]) expect(s, id).toMatch(/^[A-Z].*[.?]$/)
  }
})
it('the feet: what is said while one gets into it is what stands in the guide, and never against the hold', () => {
  for (const [id, g] of Object.entries(GUIDE)) if (g.cue) {
    expect(g.cue).toMatch(/^(Point your toes|Flex your feet)$/)
    expect(g.toes, id).toMatch(g.cue.startsWith('Point') ? /point/i : /flex/i)
    expect(EX[id].hold, id).not.toMatch(g.cue.startsWith('Point') ? /flex/i : /point/i)
  }
  // a middle split is flexed on the way down, and pointed once it is flat; a front split is always pointed
  for (const id of ['middlefloor', 'middlemid', 'middlehalf', 'middlelow']) expect(GUIDE[id].cue, id).toBe('Flex your feet')
  for (const id of ['middle', 'middleover']) expect(EX[id].hold, id).toMatch(/toes pointed/i)
  for (const id of ['splitfloor', 'splitmid', 'splithalf', 'splitlow', 'split', 'oversplitboth']) { expect(GUIDE[id].cue, id).toBe('Point your toes'); expect(GUIDE[id].square, id).toBe(true) }
})
it('the picture from above says one thing in a few words, and nothing against the steps', () => {
  for (const [id, x] of Object.entries(ABOVE)) {
    expect(EX[id], id).toBeDefined()
    expect(words(x.say), id).toBeLessThanOrEqual(9)
    expect(x.say, id).toMatch(/^[A-Z].*[.]$/)
    if (GUIDE[id].square) expect(x.say, id).toMatch(/hips/i)
  }
  for (const id of ['splitfloor', 'split', 'oversplitboth', 'frog', 'middlefloor', 'middlelow', 'middle', 'middleover']) expect(ABOVE[id], id).toBeDefined()
})
it('square hips fit on a few lines', () => { for (const x of [SQUARE.what, SQUARE.check, SQUARE.fix]) expect(words(x)).toBeLessThanOrEqual(22) })
