import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { news } from '@/lib/voice'
import { EX } from './exercises'
import { finish, plan, question, setLevel } from './plan'
import { TRACKS } from './program'
import { advance, begin, comesOut, go, helped, left, OUT, waiting, type Run } from './run'
import { simulate } from './simulate'
import { fresh } from './store'
import { BEHIND, SOMEBODY, answerText, asking, NEEDS, PULLS, ROCK, STILL, STRENGTH, timesOf, tipOf, viewOf, type View } from './view'

const START = '2027-01-04'
const evening = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 20) }
const words = (t: string) => t.split(/\s+/).filter(Boolean).length
const trained = simulate({ count: 60, yes: () => false })
const long = simulate({ count: 700 })
/** somebody who added the backbends */
const added = simulate({ count: 400, start: Object.values(TRACKS).filter((t) => t.extra).reduce((s, t) => setLevel(s, t.id, 0, START), fresh()) })

/** Every moment of a session: what is on the screen, and what is said. */
function moments(r: Run, dt = 0.25, sessions = 99) {
  const seen: { r: Run; v: View }[] = [], said: string[] = [news(null, r, sessions)]
  for (let k = 0; !r.over && k < 1e5; k++) {
    seen.push({ r, v: viewOf(r) })
    const next = advance(waiting(r) ? helped(r) : r, dt).run, x = news(r, next, sessions)
    if (x) said.push(x)
    r = next
  }
  return { seen, said }
}
const all = [plan(fresh(), evening(START)), ...[1, 20, 41, 42, 58, 59].map((n) => plan(trained.plans[n].state, evening(addDays(START, n + 1)))), ...[70, 71, 150, 151, 260, 261, 420, 421, 600, 601, 602, 603].map((n) => plan(long.plans[n].state, evening(addDays(START, n + 1))))]

describe('what the screen says', () => {
  const runs = all.map((p) => moments(begin(p.items)))
  it('never more than one short line, at any moment', () => {
    for (const { seen } of runs) for (const { v } of seen) {
      expect(v.line, v.name).toBeTruthy()
      expect(words(v.line), v.line).toBeLessThanOrEqual(8)
      expect(v.head, v.name).toBeTruthy()
      expect(words(v.head), v.head).toBeLessThanOrEqual(5)
      expect(words(v.sub), v.sub).toBeLessThanOrEqual(6)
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
        if (line === ROCK || line === item.ex.rock) { expect(s, item.ex.id).toBeLessThanOrEqual(item.move + 0.5); continue }
        if (line.startsWith(STILL)) { expect(s, item.ex.id).toBeLessThanOrEqual(4.5); continue }
        if (line === item.ex.feel) { expect(item.move, item.ex.id).toBeGreaterThan(0); expect(s).toBeLessThanOrEqual(8.5); continue }
        // the feet move for half a minute, and the words stay as long as they do
        if (item.feet && /^Point\b/.test(line)) { const p = seen[0].r.items; expect(p.slice(0, +n).some((x) => x.ex.id === item.ex.id)).toBe(false); expect(s).toBeLessThanOrEqual(32.25); continue }
        expect(s, `${item.ex.id}: ${line}`).toBeLessThanOrEqual(item.seconds >= 120 ? 24.5 : item.beats.length > 3 || item.seconds >= 90 ? 20.5 : 10.5)
      }
    }
  })
  it('names the side on every one-sided exercise, and at a change what is new stands large', () => {
    for (const { seen } of runs) for (const { r, v } of seen) {
      const i = r.items[r.n], b = r.items[r.n - 1]
      if (v.doing === 'out') { expect(v.ex).toBe(b.ex); expect([v.head, v.line, v.sub]).toEqual(['Come out', b.ex.out, '']); expect(r.t).toBeLessThan(0); continue }
      expect(v.ex).toBe(i.ex)
      expect(v.mirror).toBe(i.side === undefined ? false : i.ex.sides!.flip ? i.side === 0 : i.side === 1)
      expect(!!v.side, i.ex.id).toBe(!!i.ex.sides)
      const same = b?.ex.id === i.ex.id, other = same && i.side !== b.side
      expect(v.turns).toBe(other)
      // the other side for the first time is a change of sides; when both are done, a new round
      let first = r.n; while (r.items[first - 1]?.ex.id === i.ex.id) first--
      const before = r.items.slice(first, r.n).filter((k) => k.side === i.side).length
      expect(v.again).toBe(!same ? undefined : other && (i.side === 1 || !before) ? 'Switch sides' : `Round ${before + 1}`)
      expect(v.head).toBe(other ? v.side : i.ex.name)
      if (!same && !i.ex.sides) expect(v.sub).toMatch(/^$|^[A-Z]/)
    }
  })
  it('counts down the press, then says to stop', () => {
    const v = moments(begin(all[3].items)).seen.filter((x) => !x.v.ex.back), press = v.filter((x) => x.v.doing === 'press')
    expect(press.length).toBeGreaterThan(0)
    for (const x of press) { expect(x.v.press).toBeLessThanOrEqual(10); expect(x.v.press).toBeGreaterThanOrEqual(1); expect(x.v.line).toMatch(/^(Press|Push|Pull|Lift) /) }
    for (const x of v.filter((k) => k.v.doing !== 'press')) expect(x.v.press).toBeUndefined()
    const after = v.filter((x, k) => k && v[k - 1].v.doing === 'press' && x.v.doing !== 'press')
    expect(after.length).toBeGreaterThan(0)
    for (const x of after) expect(x.v.line).toMatch(/^(Relax|Let go), |^Next: /)
  })
  it('says in the last ten seconds what comes next, and not before', () => {
    for (const { seen } of runs) for (const { r, v } of seen) {
      if (r.phase !== 'work' || v.doing === 'press') continue
      // on the way down in between the way up is what comes next
      if (v.more) continue
      const i = r.items[r.n], b = r.items[r.n + 1], soon = left(r) <= Math.min(10, i.seconds / 3)
      expect(/^(Next: |Almost done$)/.test(v.line), `${i.ex.id} ${r.t} ${v.line}`).toBe(soon)
      if (soon) expect(v.line).toBe(!b ? 'Almost done' : b.ex.id !== i.ex.id ? `Next: ${b.ex.name.startsWith('DeMarlo') ? b.ex.name : b.ex.name.replace(/^./, (c) => c.toLowerCase())}` : b.side !== i.side ? 'Next: the other side' : 'Next: once more')
    }
  })
  it('a warning comes the first time, and every time before what is risky', () => {
    const met = new Set<string>()
    for (const p of [...trained.plans, ...long.plans.slice(0, 500), ...added.plans].map((x) => x.plan)) p.items.forEach((i, n) => {
      const r = { ...begin(p.items), n, phase: 'ready' as const, t: i.helper ? 0 : 6, waits: i.helper }, v = viewOf(r)
      const b = p.items[n - 1], first = b?.ex.id !== i.ex.id
      if (i.ex.care && first) { expect(v.note, i.ex.id).toBe(i.ex.risk); expect(v.care).toBe(true) }
      else expect(v.care).toBeFalsy()
      // while it stands still for a helper: the question first, what to do after the yes
      if (i.helper) { expect([v.waits, v.line]).toEqual([true, SOMEBODY]); expect(viewOf(helped(r))).toMatchObject({ line: i.ex.how }); expect(viewOf(helped(r)).note).toBeUndefined() }
      else expect(v.waits).toBeUndefined()
      if (i.fresh && first && (i.ex.risk || i.ex.why)) { expect(v.note, i.ex.id).toBeTruthy(); met.add(i.ex.id) }
      // one thing at a time: what is said before the very first time comes first, the warning on the second go
      if (first && i.fresh && i.ex.first) { expect(v.note).toBe(i.ex.first); expect(p.items[n + 1].ex.id, i.ex.id).toBe(i.ex.id); expect(viewOf({ ...r, n: n + 1 }).note, i.ex.id).toBe(i.ex.risk) }
      if (!i.fresh && !i.ex.care) expect(!!v.note, i.ex.id).toBe(!!i.ex.first && !first && !!b?.fresh && p.items[n - 2]?.ex.id !== i.ex.id)
    })
    expect(met.size).toBeGreaterThan(50)
  })
  it('how to get out is said after a new exercise and after every risky one, and never hides what comes next', () => {
    let met = 0
    for (const p of all) p.items.forEach((_, n) => {
      if (!n) return
      const out = viewOf({ ...begin(p.items), n, phase: 'ready', t: -OUT })
      expect(out.doing).toBe('out')
      const r = advance({ ...begin(p.items), n: n - 1, phase: 'work', t: p.items[n - 1].seconds - 0.01 }, 0.02).run
      expect(viewOf(r).doing === 'out').toBe(comesOut(p.items, n))
      if (comesOut(p.items, n)) { met++; expect(left(r)).toBe(p.items[n].ready) }
    })
    expect(met).toBeGreaterThan(5)
  })
  it('where it should pull is said early in the first hold, and in the very first one how strong', () => {
    const { seen } = moments(begin(all[0].items))
    const said = new Set(seen.filter((x) => x.v.line === x.v.ex.feel).map((x) => x.v.ex.id))
    expect([...said].sort()).toEqual(['halfsplit', 'heelsit', 'lungelong', 'lyingcurl', 'pigeon', 'roundsit'])
    // in the split it is known after three times: from then on it says how strong
    const line = (n: number) => { const i = all[0].items.find((x) => x.track === 'front')!; return viewOf({ ...begin(all[0].items), n: all[0].items.indexOf(i), phase: 'work', t: i.move + 6 }, n).line }
    expect([line(9), line(10)]).toEqual([EX.splitfloor.feel, 'Strong pull, you could still smile'])
  })
  it('the wide sit: first the feet, with a stop at the full point for two months, then hold still with pointed toes', () => {
    const years = simulate({ count: 63, yes: () => false, place: 'anywhere', start: setLevel(fresh(), 'straddle', 1) }).plans
    for (const [n, line] of [[20, 'Point, hold three seconds, let go'], [60, 'Point and let go, keep moving']] as const) {
      const p = plan(years[n].state, evening(addDays(START, n + 1))), { seen, said } = moments(begin(p.items))
      const mine = seen.filter(({ r }) => r.phase === 'work' && r.items[r.n].ex.id === 'straddle'), first = mine.filter(({ r }) => !r.items[r.n].set)
      expect(first.length).toBeGreaterThan(0)
      for (const { r, v } of first) {
        if (r.t < 32) expect([v.line, v.doing]).toEqual([line, 'feet'])
        else if (r.t < 36) expect(v.line).toBe('Now hold still, toes pointed')
        else { expect(v.doing).not.toBe('feet'); expect(v.line).not.toMatch(/feet|flex/i) }
      }
      for (const { v } of mine.filter(({ r }) => r.items[r.n].set)) { expect(v.doing).not.toBe('feet'); expect(v.line).not.toMatch(/feet|flex/i) }
      // both are said, the first one once
      expect(said.filter((s) => s === `${line}.`)).toHaveLength(1)
      expect(said[said.indexOf(`${line}.`) + 1]).toBe('Now hold still, toes pointed.')
      // also for somebody who taps to begin sooner
      const at = p.items.findIndex((i) => i.ex.id === 'straddle'), r = { ...begin(p.items), n: at, phase: 'ready' as const, t: 9 }
      expect(news(r, go(r))).toBe(`${line}.`)
    }
  })
  it('how strong it should pull is said once, gently in the first week', () => {
    // ten sessions in place of fourteen: in the studies the stronger pull was as good or better from the start, but not on the day when the holds get longer
    // the jackknife goes up and down: the first real hold is the lunge
    const n0 = all[0].items.findIndex((i) => !i.ex.tempo)
    expect(all[0].items[n0].ex.id).toBe('lungelong')
    const line = (sessions: number) => { const r: Run = { ...begin(all[0].items), n: n0, phase: 'work', t: 22 }; return viewOf(r, sessions).line }
    for (const n of [0, 9]) expect(line(n)).toBe('Medium pull, no pain')
    for (const n of [10, 400]) expect(line(n)).toBe('Strong pull, no pain')
    expect(viewOf({ ...begin(all[0].items), n: n0, phase: 'work', t: 40 }, 0).line).not.toBe(line(0))
  })
})

describe('what is said out loud', () => {
  it('a few short sentences: what comes, which side, rock, hold still, press, stop, done', () => {
    const { said } = moments(begin(all[0].items))
    // the warning comes with the first time of a stretch, after what to do: nobody can read it from the mat
    expect(said[0]).toBe('Jackknife. Squat, hold your ankles, chest on thighs. Hurts under your butt, or foot tingles? Bend your knees.')
    expect(said.some((x) => x.startsWith('Low lunge. Left foot in front. Kneel, squeeze your butt, hips sink forward. Kneel on something soft'))).toBe(true)
    expect(said).toContain('Switch sides. Right foot in front.')
    // out of the jackknife first, then what comes next
    expect(said).toContain('Hands on your thighs, come up slowly.')
    expect(said.indexOf('Hands on your thighs, come up slowly.')).toBeLessThan(said.findIndex((x) => x.startsWith('Low lunge')))
    // the second round of a split begins on the first side again: a new round, not the third "Switch sides"
    expect(said).toContain('Round 2. Left foot in front.')
    expect(said).not.toContain('Switch sides. Left foot in front.')
    expect(said).toContain('Rock slowly in and out.')
    expect(said).toContain('Now hold still.')
    expect(said.at(-1)).toBe('Done.')
    expect(moments(begin(all[3].items)).said.filter((x) => /^Relax, /.test(x)).length).toBeGreaterThan(0)
    for (const x of said) expect(words(x), x).toBeLessThanOrEqual(x.includes('?') ? 34 : 24)
  })
  it('what most people get wrong is said once for each side while it is new, later once, and never into another word', () => {
    let met = 0
    for (const p of all) for (const sessions of [3, 60]) {
      const r = begin(p.items), { said } = moments(r, 0.25, sessions), tips = p.items.map((_, n) => tipOf(p.items, n, sessions))
      for (const id of new Set(p.items.map((i) => i.ex.id))) {
        const mine = p.items.flatMap((i, n) => (i.ex.id === id && tips[n] ? [n] : []))
        expect(mine.length, id).toBeLessThanOrEqual(sessions < 10 && EX[id].sides ? 2 : 1)
        expect(new Set(mine.map((n) => p.items[n].side)).size, id).toBe(mine.length)
      }
      p.items.forEach((i, n) => {
        const tip = tips[n]
        if (!tip) return
        met++
        expect(viewOf({ ...r, n, phase: 'work', t: tip.at }, sessions)).toMatchObject({ line: tip.text })
        for (const b of [...i.beats, ...timesOf(i)]) expect(b.at <= tip.at - 5 || b.at >= tip.at + 6, `${i.ex.id} ${tip.at} ${b.at} ${b.text}`).toBe(true)
        expect(viewOf({ ...r, n, phase: 'work', t: tip.at }).press).toBeUndefined()
      })
      for (const text of new Set(tips.flatMap((x) => (x ? [x.text] : [])))) expect(said.filter((x) => x === `${text}.`).length, text).toBe(tips.filter((x) => x?.text === text).length)
    }
    expect(met).toBeGreaterThan(200)
  })
  it('how hard to press is said once in a session, with the first press against the floor', () => {
    let met = 0
    for (const p of all) { const { said } = moments(begin(p.items)), n = said.filter((x) => x.includes(STRENGTH)); expect(n.length).toBe(p.items.some((i) => i.ex.press && i.beats.some((b) => b.text === i.ex.press![0])) ? 1 : 0); for (const x of n) { met++; expect(x).toMatch(/^(Press|Push|Pull) .*[.] Build up slowly, half strength[.]$/) } }
    expect(met).toBeGreaterThan(5)
  })
  it('says "Switch sides" inside a round and the round when a new one begins, whichever side comes first', () => {
    for (const side of [0, 1] as const) {
      const d = addDays(START, 20), items = plan({ ...fresh(), log: Array.from({ length: 20 }, (_, i) => ({ d: addDays(START, i), s: i % 2 ? 'B' : 'A', m: 25 })), stiff: { side, from: d } }, evening(d)).items
      const said = items.flatMap((i, n) => (i.track === 'front' ? [viewOf({ ...begin(items), n, phase: 'ready' })] : []))
      expect(said.map((v) => v.again)).toEqual([undefined, 'Switch sides', 'Round 2', 'Switch sides', 'Round 3', 'Switch sides', BEHIND])
      expect(said.at(-1)!.head).toBe(['Left foot in front', 'Right foot in front'][side])
    }
  })
  it('every hold begins with a word: nobody looks at the phone then', () => {
    for (const p of all) for (let n = 0; n < p.items.length; n++) {
      const r = { ...begin(p.items), n, phase: 'ready' as const, t: 9 }
      expect(news(r, go(r)), p.items[n].ex.id).not.toBe('')
    }
  })
  it('how strong it should pull is said once in a session, and where it pulls in the first ten', () => {
    const early = moments(begin(all[0].items), 0.25, 0).said, later = moments(begin(all[0].items.map((i) => ({ ...i, fresh: undefined }))), 0.25, 60).said
    expect(early.filter((x) => x === `${PULLS[0]}.`)).toHaveLength(1)
    expect(early).not.toContain(`${PULLS[1]}.`)
    expect(later.filter((x) => x === `${PULLS[1]}.`)).toHaveLength(1)
    // never on both sides: one knows it by then
    const where = early.filter((x) => x.startsWith('Feel '))
    expect(where.length).toBeGreaterThan(3)
    for (const x of where) expect(where.filter((y) => y === x).length, x).toBeLessThanOrEqual(new Set(all[0].items.filter((i) => `${i.ex.feel}.` === x).map((i) => i.ex.id)).size)
    expect(later.filter((x) => x.startsWith('Feel '))).toEqual([])
  })
  it('the other leg on top is said while one can still choose', () => {
    const i = { ex: EX.knot, track: 'knot', slot: 0, side: undefined, seconds: 30, move: 0, ready: 30, beats: [] }, r = begin([{ ...i, set: 0 }, { ...i, set: 1 }]), second = { ...r, n: 1, phase: 'ready' as const, t: 0 }
    expect(viewOf(r).line).toBe(EX.knot.how)
    expect(viewOf(second).line).toBe('Other leg on top this time')
    expect(news({ ...r, phase: 'work', t: 30 }, second)).toBe('Round 2. Other leg on top this time.')
    expect(viewOf({ ...second, phase: 'work', t: 5 }).line).toBe(EX.knot.hold)
  })
  it('the warning of a risky one is said every time', () => {
    for (const p of all) {
      const { said } = moments(begin(p.items))
      for (const id of new Set(p.items.filter((i) => i.ex.care).map((i) => i.ex.id))) expect(said.some((x) => x.includes(EX[id].risk!)), id).toBe(true)
    }
  })
})

describe('the question', () => {
  it('every kind has a picture, says what it is for, asks one thing and has two answers', () => {
    const met = new Set<string>()
    let s = fresh()
    for (const p of [...trained.plans, ...long.plans, ...added.plans]) for (const { q } of p.answers) { s = p.state; met.add(q.kind); const a = asking(s, q); expect(a.ex.name).toBeTruthy(); expect(words(a.head), a.head).toBeLessThanOrEqual(9); expect(words(a.head) + words(a.text), a.text).toBeLessThanOrEqual(18); expect(a.text).toMatch(/[?]$/); expect(a.yes).not.toBe(a.no) }
    for (const k of ['next', 'choice', 'higher']) expect(met, k).toContain(k)
    expect(asking(s, { kind: 'back', track: 'front', now: 'splitmid', next: 'splitfloor', ready: 'You made it easier three times in a row.' })).toMatchObject({ head: 'You made it easier three times in a row.', text: 'Back to hands on the floor?' })
    // one leg after the other: the button names both, so that the stiffer one decides
    const sides = asking(fresh(), question(setLevel(fresh(), 'front', 0), 'front')!), both = asking(fresh(), question(setLevel(fresh(), 'middle', 0), 'middle')!)
    expect([sides.yes, both.yes, sides.no]).toEqual(['Yes, both sides', 'Yes', 'Not yet'])
    // it is about the picture that is there, and a step of the split is called by its own words
    expect(asking(fresh(), question(setLevel(fresh(), 'front', 0), 'front')!).text).toMatch(/^Hands on the floor: [a-z]/)
  })
  it('says what the answer changed', () => {
    const s = { ...fresh(), tracks: { front: { lv: 0, n: 3 } } }, front = question(s, 'front')!
    expect(answerText(front, true)).toBe('From next time on.')
    expect(answerText(front, false)).toBe('It asks again soon.')
    expect(answerText({ ...front, kind: 'choice' }, false)).toBe('Left out. You find it under Stretches.')
    expect(answerText({ ...front, kind: 'back' }, false)).toBe('It stays.')
  })
  it('everything that can be missing has a name of at most four words', () => {
    for (const x of Object.values(NEEDS)) expect(words(x)).toBeLessThanOrEqual(4)
    for (const e of Object.values(EX)) if (e.need) expect(NEEDS[e.need]).toBeTruthy()
  })
  it('a finished session is saved with its answer', () => {
    const p = plan(trained.plans[3].state, evening(addDays(START, 4)))
    const s = finish(trained.plans[3].state, p, new Set(['front']), evening(addDays(START, 4)), { answers: [{ q: p.asks.find((q) => q.track === 'front')!, yes: true }] })
    expect(s.tracks.front).toMatchObject({ lv: 1, n: 0 })
  })
})
