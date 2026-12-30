import { describe, expect, it } from 'vitest'
import { ALL, EX } from '@/engine/exercises'
import { hurts, plan, setLevel } from '@/engine/plan'
import { TRACKS } from '@/engine/program'
import { SAY, SPOTS } from '@/engine/hurt'
import { advance, begin, type Run } from '@/engine/run'
import { makeEasier, start } from '@/engine/session'
import { simulate } from '@/engine/simulate'
import type { State } from '@/engine/types'
import { addDays } from './day'
import { ACTS, clipOf, clipsFor, COMMON, LAYERS, recorded, sentences, silent, standsIn, wordsOf } from './clips'
import list from './clips.json'
import { news } from './voice'

const START = '2027-01-04'
const at = (key: string, hour = 20) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, hour) }

/** Every sentence of every exercise, and of every session. */
const known = new Set([...COMMON, ...LAYERS, ...ACTS, ...ALL.flatMap(wordsOf), ...Object.values(SAY).flatMap((x) => Object.values(x!).flatMap((y) => [y.how, y.hold]))].flatMap(sentences).map((x) => x.replace(/[.!]+$/, '')))

/** All that is said in a session. */
function heard(r: Run) {
  const said = [news(null, r)]
  for (let k = 0; !r.over && k < 1e4; k++) {
    const next = advance(r, 0.9).run
    said.push(news(r, next))
    r = next
  }
  return said.filter(Boolean).flatMap(sentences).map((x) => x.replace(/[.!]+$/, ''))
}

describe('the recorded voice', () => {
  it('knows every sentence that is ever said', () => {
    const missing = new Set<string>()
    const hear = (s: State, key: string, hour = 20, short = false) => { const p = plan(s, at(key, hour), short); for (const x of heard(begin(p.items))) if (!known.has(x)) missing.add(x) }
    const long = simulate({ count: 700 }).plans, slow = simulate({ count: 60, yes: () => false }).plans
    for (const plans of [long, slow]) for (let n = 0; n < plans.length; n += plans === long ? 23 : 7) for (const add of [0, 1]) {
      const { state } = plans[n], key = addDays(START, n + 1), s = add ? { ...state, log: state.log.slice(0, -1) } : state
      hear(s, key); hear(s, key, 6); hear(s, key, 20, true)
      hear({ ...s, bed: key }, key)
      hear({ ...s, kit: ['machine'], place: 'home' }, key)
      for (const { id } of SPOTS) if ((n + add) % 3 === 0) hear(hurts(s, id, key), key)
      let x = start(s, at(key), false)
      for (let k = 0; k < 6; k++) x = makeEasier(x)
      for (const y of heard(x.live.run)) if (!known.has(y)) missing.add(y)
    }
    // every picture there is, also the far end of the ladders
    for (const [id, t] of Object.entries(TRACKS)) t.levels.forEach((_, lv) => { const s = setLevel(slow[40].state, id, lv); hear(s, addDays(START, 41)); hear({ ...s, log: s.log.slice(0, -1) }, addDays(START, 41)) })
    expect([...missing]).toEqual([])
  }, 60_000)
  it('one file name for each sentence, and never the same for two that sound different', () => {
    const names = new Map<string, string>()
    for (const x of known) { const c = clipOf(x); expect(c).toMatch(/^[a-z0-9-]{2,90}$/); expect(names.get(c) ?? x, c).toBe(x); names.set(c, x) }
    // the list for the program that speaks (scripts/voice.py): npx vitest run src/lib/clips.test.ts --silent=false --disable-console-intercept
    if (import.meta.env.VITE_SAYINGS) console.log(`SAYINGS${JSON.stringify(Object.fromEntries([...names].sort()))}SAYINGS`)
  })
  it('everything is recorded, and nothing that is not said', () => {
    if (!list.have.length) return
    expect([...known].filter((x) => !recorded(x) && !silent(x))).toEqual([])
    const names = new Set([...known].map(clipOf)), older = new Set(standsIn.map(([, x]) => x))
    expect(list.have.filter((c) => !names.has(c) && !older.has(c))).toEqual([])
    // what stands in is for a sentence that exists, and is there itself
    for (const [c, x] of standsIn) { expect(names, c).toContain(c); if (x) expect(list.have, x).toContain(x) }
    expect(clipsFor([EX.frog]).length).toBeGreaterThan(COMMON.length)
  })
  it('with fewer words nothing new is said, and nothing one needs is left out', () => {
    for (const n of [1, 6, 40, 200]) for (const add of [0, 1]) {
      const { state } = simulate({ count: n }), r = begin(plan(state, at(addDays(START, n + add))).items), hear = (few: boolean) => { let x = r; const said = [news(null, x, n, few)]; for (let k = 0; !x.over && k < 1e4; k++) { const next = advance(x, 0.9).run; said.push(news(x, next, n, few)); x = next } return said.filter(Boolean).flatMap(sentences) }
      const all = hear(false), few = hear(true), left = [...all]
      for (const x of few) { const i = left.indexOf(x); expect(i, `${n}: ${x}`).toBeGreaterThanOrEqual(0); left.splice(i, 1) }
      expect(few.length).toBeLessThan(all.length)
      // the name of every stretch, the change of sides, and every press
      for (const i of r.items) expect(few.some((x) => x.startsWith(i.ex.name) || all.every((y) => !y.startsWith(i.ex.name))), i.ex.id).toBe(true)
      const same = (w: RegExp) => expect(few.filter((x) => w.test(x)).length, `${w}`).toBe(all.filter((x) => w.test(x)).length)
      same(/^Switch/); same(/^Relax/); same(/^Come out/)
      for (const i of r.items) for (const b of i.beats) if (b.sound === 'press') expect(few.join(' ')).toContain(sentences(b.text)[0].replace(/[.!]+$/, ''))
    }
  }, 60_000)
  it('a line is cut into its sentences', () => {
    expect(sentences('Front split. Hips face forward, slide your heel out. Left leg forward.')).toEqual(['Front split.', 'Hips face forward, slide your heel out.', 'Left leg forward.'])
    expect(sentences('Knee hurts? Pull less.')).toEqual(['Knee hurts?', 'Pull less.'])
    expect(clipOf('Knee hurts?')).not.toBe(clipOf('Knee hurts.'))
    expect(clipOf('Don’t twist, sink')).toBe('dont-twist-sink')
  })
})
