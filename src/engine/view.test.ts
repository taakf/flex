import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { news } from '@/lib/voice'
import { EX } from './exercises'
import { finish, plan, question, reply, setLevel, type Question } from './plan'
import { TRACKS } from './program'
import { advance, answered, begin, go, type Run } from './run'
import { simulate } from './simulate'
import { fresh } from './store'
import { answerText, asking, clock, NEEDS, timeOf, viewOf, type View } from './view'

const START = '2027-01-04'
const evening = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 20) }
const words = (t: string) => t.split(/\s+/).filter(Boolean).length
const trained = simulate({ count: 60, yes: () => false })
const long = simulate({ count: 700 })

/** Every moment of a session: what is on the screen, and what is said. */
function moments(r: Run, dt = 0.25) {
  const seen: { r: Run; v: View }[] = [], said: string[] = [news(null, r)]
  for (let k = 0; !r.over && k < 1e5; k++) {
    if (r.phase !== 'ask') seen.push({ r, v: viewOf(r) })
    const next = r.phase === 'wait' ? go(r) : r.phase === 'ask' ? answered(r) : advance(r, dt).run
    const x = news(r, next)
    if (x) said.push(x)
    r = next
  }
  return { seen, said }
}
const all = [plan(fresh(), evening(START)), ...[1, 20, 41, 42, 58, 59].map((n) => plan(trained.plans[n].state, evening(addDays(START, n + 1)))), ...[70, 71, 150, 151, 260, 261, 420, 421, 600, 601, 602, 603].map((n) => plan(long.plans[n].state, evening(addDays(START, n + 1))))]

describe('what the screen says', () => {
  const runs = all.map((p) => moments(begin(p.items, p.ask)))
  it('never more than one short line, at any moment', () => {
    for (const { seen } of runs) for (const { v } of seen) {
      expect(v.line, v.name).toBeTruthy()
      expect(words(v.line), v.line).toBeLessThanOrEqual(8)
      expect(v.seconds).toBeGreaterThanOrEqual(0)
      if (v.note) expect(words(v.note)).toBeLessThanOrEqual(12)
    }
  })
  it('during the hold the usual line is at most four words, and every other one goes away again', () => {
    for (const { seen } of runs) {
      const time: Record<string, number> = {}
      for (const { r, v } of seen) if (r.phase === 'work' && !r.items[r.n].ex.tempo) time[`${r.n} ${v.line}`] = (time[`${r.n} ${v.line}`] ?? 0) + 0.25
      for (const [k, s] of Object.entries(time)) {
        const [n, ...rest] = k.split(' '), line = rest.join(' '), item = seen.find((x) => x.r.n === +n)!.r.items[+n]
        if (line === item.ex.hold || line === item.ex.mind) continue
        if (line === item.ex.feel) { expect(item.move, item.ex.id).toBeGreaterThan(0); expect(s).toBeLessThanOrEqual(8.5); continue }
        // the feet move for half a minute, and the words stay as long as they do
        if (item.feet && s > 10.5) { expect(line).toMatch(/^Point\b/); expect(item.set).toBe(0); expect(s).toBeLessThanOrEqual(32.25); continue }
        expect(s, `${item.ex.id}: ${line}`).toBeLessThanOrEqual(line === 'Slowly in and out' ? 20.5 : item.beats.length > 3 || item.seconds >= 90 ? 20.5 : 10.5)
      }
    }
  })
  it('names the side on every one-sided exercise, and says when to switch', () => {
    for (const { seen } of runs) for (const { r, v } of seen) {
      const i = r.items[r.n], b = r.items[r.n - 1]
      if (v.figure === 'out') { expect(v.ex).toBe(b.ex); expect(v.line).toBe(b.ex.out); expect(r.t).toBeLessThan(6); continue }
      expect(v.ex).toBe(i.ex)
      expect(v.mirror).toBe(i.side === undefined ? false : i.ex.sides!.flip ? i.side === 0 : i.side === 1)
      expect(!!v.side, i.ex.id).toBe(!!i.ex.sides)
      const same = b?.ex.id === i.ex.id
      expect(v.again).toBe(!same ? undefined : i.side === 1 && b.side === 0 ? 'Switch sides' : 'Once more')
    }
  })
  it('counts down the press, says to let go, and lets the figure sink', () => {
    const v = moments(begin(all[3].items)).seen
    const press = v.filter((x) => x.v.press === 'press'), release = v.filter((x) => x.v.press === 'release')
    expect(press.length).toBeGreaterThan(0)
    for (const x of press) { expect(x.v.counts).toBe('press'); expect(x.v.seconds).toBeLessThanOrEqual(10); expect(x.v.seconds).toBeGreaterThanOrEqual(1); expect(x.v.line).toMatch(/^(Press|Push|Pull) /) }
    for (const x of release) { expect(x.v.figure).toBe('dip'); expect(x.v.line).toMatch(/^Let go/) }
  })
  it('shows the next exercise in the last ten seconds, not before and not between two sides', () => {
    for (const { seen } of runs) for (const { r, v } of seen) {
      const i = r.items[r.n], b = r.items[r.n + 1]
      const should = r.phase === 'work' && !!b && b.ex.id !== i.ex.id && i.seconds - r.t <= 10 && v.press !== 'press'
      expect(v.next?.id, `${i.ex.id} ${r.t}`).toBe(should ? b.ex.id : undefined)
    }
  })
  it('a warning comes the first time, and every time before what is risky', () => {
    const met = new Set<string>()
    for (const p of [...trained.plans, ...long.plans.slice(0, 500)].map((x) => x.plan)) p.items.forEach((i, n) => {
      const r = { ...begin(p.items), n, phase: 'ready' as const, t: 6 }, v = viewOf(r)
      const b = p.items[n - 1], first = b?.ex.id !== i.ex.id
      if (i.ex.care && first) { expect(v.note, i.ex.id).toBe(i.ex.risk); expect(v.loud).toBe(true) }
      else expect(v.loud).toBeFalsy()
      if (i.fresh && first && (i.ex.risk || i.ex.why)) { expect(v.note, i.ex.id).toBeTruthy(); met.add(i.ex.id) }
      // one thing at a time: what is said before the very first time comes first, the warning on the second go
      if (first && i.fresh && i.ex.first) { expect(v.note).toBe(i.ex.first); expect(viewOf({ ...r, n: n + 1 }).note, i.ex.id).toBe(i.ex.risk) }
      if (!i.fresh && !i.ex.care) expect(!!v.note, i.ex.id).toBe(!!i.ex.first && !first && !!b?.fresh && p.items[n - 2]?.ex.id !== i.ex.id)
    })
    expect(met.size).toBeGreaterThan(50)
  })
  it('how to get out is said after a new exercise and after every risky one', () => {
    let met = 0
    for (const p of all) p.items.forEach((i, n) => {
      const b = p.items[n - 1]
      if (!b) return
      const v = viewOf({ ...begin(p.items), n, phase: 'ready', t: 1 })
      const should = !!b.ex.out && (!!b.ex.care || p.items.some((x) => x.fresh && x.ex.id === b.ex.id))
      expect(v.figure === 'out', b.ex.id).toBe(should)
      expect(viewOf({ ...begin(p.items), n, phase: 'ready', t: 1, clear: true }).figure).toBe('show')
      if (should) met++
      // it never hides the warning of what comes next: there is time for both
      if (should && i.ex.care && b.ex.id !== i.ex.id) expect(i.wait || i.ready >= 15).toBe(true)
    })
    expect(met).toBeGreaterThan(5)
  })
  it('where it should pull is said early in the first hold of every exercise but the first', () => {
    const { seen } = moments(begin(all[0].items))
    const said = new Set(seen.filter((x) => x.v.line.startsWith('Feel it')).map((x) => x.v.ex.id))
    expect([...said].sort()).toEqual(['heelsit', 'lungereach', 'puppy', 'splitfloor', 'toesit'])
  })
  it('the wide sit: first the feet, with a stop at the full point for two months, then stay with loose feet', () => {
    const years = simulate({ count: 63, yes: () => false, start: setLevel(fresh(), 'straddle', 1) }).plans
    for (const [n, line, feet] of [[20, 'Point, hold three seconds, flex', { tempo: 8, stay: 3 }], [60, 'Point and flex, keep moving', { tempo: 4, stay: 0 }]] as const) {
      const p = plan(years[n].state, evening(addDays(START, n + 1))), { seen, said } = moments(begin(p.items, p.ask))
      const mine = seen.filter(({ r }) => r.phase === 'work' && r.items[r.n].ex.id === 'straddle'), first = mine.filter(({ r }) => !r.items[r.n].set)
      expect(first.length).toBeGreaterThan(0)
      for (const { r, v } of first) {
        expect(v.feet, `${r.t}`).toEqual(r.t < 32 ? feet : undefined)
        if (r.t < 32) { expect(v.line).toBe(line); expect(v.figure).toBe('reps') }
        else if (r.t < 36) expect(v.line).toBe('Now stay, toes long')
        else expect(v.line).not.toMatch(/feet|flex/i)
      }
      for (const { v } of mine.filter(({ r }) => r.items[r.n].set)) { expect(v.feet).toBeUndefined(); expect(v.line).not.toMatch(/feet|flex/i) }
      // both are said, once
      for (const x of [`${line}.`, 'Now stay, toes long.']) expect(said.filter((s) => s === x), x).toHaveLength(1)
      // also for somebody who taps to start sooner
      const at = p.items.findIndex((i) => i.ex.id === 'straddle'), r = { ...begin(p.items), n: at, phase: 'ready' as const, t: 9 }
      expect(news(r, go(r))).toBe(`${line}.`)
      expect(news({ ...r, n: 0 }, go({ ...r, n: 0 }))).toBe('')
    }
  })
  it('how strong it should pull is said once, gently in the first weeks', () => {
    const line = (sessions: number) => { const r: Run = { ...begin(all[0].items), phase: 'work', t: 22 }; return viewOf(r, sessions).line }
    for (const n of [0, 13]) expect(line(n)).toBe('Medium strong, no pain')
    for (const n of [14, 400]) expect(line(n)).toBe('Strong, but you could smile')
    expect(viewOf({ ...begin(all[0].items), phase: 'work', t: 40 }, 0).line).not.toBe(line(0))
  })
  it('times read like speech', () => {
    expect([30, 60, 90, 120].map(clock)).toEqual(['30 seconds', '1 minute', '90 seconds', '2 minutes'])
    const p = all[0]
    expect(timeOf(p.items[0])).toBe('1 minute')
    expect(timeOf(p.items[1])).toBe('1 minute each side')
    const bridge = long.plans.flatMap((x) => x.plan.items).find((i) => i.ex.tempo === 15)!
    expect(timeOf(bridge)).toMatch(/^\d+ slow ones$/)
  })
})

describe('what is said out loud', () => {
  it('a few short sentences: what comes, which side, press, let go, done', () => {
    const { said } = moments(begin(all[0].items))
    expect(said[0]).toBe('Jackknife. Hold your ankles, chest on thighs, hips up.')
    expect(said).toContain('Lunge and reach. Butt tight, hips forward, reach up, lean over. Left foot in front.')
    expect(said).toContain('Switch sides. Right foot in front.')
    // out of the jackknife first, then what comes next
    expect(said).toContain('Hands on your thighs, come up slowly.')
    expect(said.indexOf('Hands on your thighs, come up slowly.')).toBeLessThan(said.findIndex((x) => x.startsWith('Lunge and reach')))
    expect(said).toContain('Once more. Left foot in front.')
    expect(said).toContain('Now stay.')
    expect(said.at(-1)).toBe('Done.')
    expect(moments(begin(all[3].items)).said.filter((x) => /^Let go/.test(x)).length).toBeGreaterThan(0)
    for (const x of said) expect(words(x), x).toBeLessThanOrEqual(24)
  })
  it('the warning of a risky one is said every time', () => {
    for (const p of all) {
      const { said } = moments(begin(p.items, p.ask))
      for (const id of new Set(p.items.filter((i) => i.ex.care).map((i) => i.ex.id))) expect(said.some((x) => x.includes(EX[id].risk!)), id).toBe(true)
    }
  })
})

describe('the question', () => {
  it('every kind has a picture, a title, something to look for and two buttons', () => {
    const met = new Set<string>()
    let s = fresh()
    for (const p of [...trained.plans, ...long.plans]) if (p.asked) { s = p.state; met.add(p.asked.kind); const a = asking(s, p.asked); expect(a.ex.name).toBeTruthy(); expect(words(a.head), a.head).toBeLessThanOrEqual(5); expect(a.head).toMatch(/[?]$/); expect(words(a.title), a.title).toBeLessThanOrEqual(5); expect(words(a.text), a.text).toBeLessThanOrEqual(12); expect(a.text).toMatch(/[.?]$/); expect(a.yes).not.toBe(a.no) }
    for (const k of ['next', 'choice', 'higher', 'enough']) expect(met, k).toContain(k)
    expect(asking(s, { kind: 'back', track: 'front', now: 'splitmid', next: 'splitfloor', ready: 'You made it easier three times in a row.' }).head).toBe('Back to this one?')
    // a step of the split is called by its own words
    expect(asking(fresh(), question(setLevel(fresh(), 'front', 0), 'front')!).title).toBe('Chest rising')
  })
  it('says what the answer changed', () => {
    const s = { ...fresh(), tracks: { front: { lv: 0, n: 3 }, hipflex: { lv: 0, n: 4 } } }
    const front = question(s, 'front')!, hip = question(s, 'hipflex')!
    const once = reply(s, front, true, START), twice = reply(once, front, true, START)
    expect(answerText(s, once, front, true)).toBe('Yes again next time, and you move on.')
    expect(answerText(once, twice, front, true)).toBe('From next time on.')
    expect(answerText(s, reply(s, hip, true, START), hip, true)).toBe('From next time on.')
    expect(answerText(s, reply(s, hip, false, START), hip, false)).toBe('It asks again soon.')
    const squat: Question = { kind: 'enough', track: 'squat', now: 'squat', ready: '' }
    const q = { ...fresh(), tracks: { squat: { lv: 1, n: 2 } } }
    const a = reply(q, squat, true, START)
    expect(answerText(q, a, squat, true)).toBe('Yes again next time, and it is done.')
    expect(answerText(a, reply(a, squat, true, START), squat, true)).toBe('It leaves the session.')
  })
  it('everything that can be missing has a name of at most four words', () => {
    for (const x of Object.values(NEEDS)) expect(words(x)).toBeLessThanOrEqual(4)
    for (const e of Object.values(EX)) if (e.need) expect(NEEDS[e.need]).toBeTruthy()
  })
  it('a finished session is saved with its answer', () => {
    const p = plan(trained.plans[3].state, evening(addDays(START, 4)))
    const s = finish(trained.plans[3].state, p, new Set(['front']), evening(addDays(START, 4)), { answers: [{ q: p.ask!, yes: true }] })
    expect(s.tracks.front.yes).toBe(1)
    expect(TRACKS.front.levels[0].twice).toBe(true)
  })
})
