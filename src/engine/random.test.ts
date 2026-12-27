import { describe, expect, it } from 'vitest'
import { addDays } from '@/lib/day'
import { news } from '@/lib/voice'
import { EX } from './exercises'
import { OUT, SPOTS } from './hurt'
import { levelOf, notHurt, placeOf, pains, plan, quiet, rungOf, setLevel, stalled, trains } from './plan'
import { SESSIONS, TRACKS } from './program'
import { advance, go, helped, skip, waiting } from './run'
import { answer, asked, canHarder, chooseWay, copied, end, goBack, harder, hasBlocks, itHurts, makeEasier, mayStep, notHere, rate, say, smallQuestion, start, takeBack, type Now } from './session'
import { fresh, parse } from './store'
import type { Kit, Need, State } from './types'
import { asking, viewOf } from './view'

/* Somebody who taps everything there is, in any order, for months. Nothing may break, get stuck or come that should not. */

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const words = (x: string) => x.split(/\s+/).length
const NEEDS: Need[] = ['roll', 'towel', 'towels', 'wall', 'bed', 'lift']
/** lying, sitting or kneeling on the mattress; the last ones only stand in for others */
const BED = new Set([...SESSIONS.flatMap((s) => s.bed.flatMap((b) => (b.ex ? [b.ex] : TRACKS[b.track].levels.slice(0, (b.most ?? 0) + 1).map((l) => l.ex)))), 'halfsplit', 'puppy', 'figure4'])
/** what puts weight on the neck; with the legs over but the head and shoulders down there is none */
const NECK = [['ploughbed', 'plough', 'kneesears', 'frontbend'], ['lbhlying', 'lbh', 'lbback'], ['lbh2', 'knottowel', 'knot']]

function check(x: Now, day: string, place: string) {
  const { run } = x.live
  const rest = run.items.slice(run.n)
  for (const i of rest) {
    if (!(i.seconds > 0 && i.seconds <= 180 && i.ready >= 5 && i.ready <= 45 && EX[i.ex.id])) throw new Error(`odd item ${JSON.stringify(i)}`)
    if (i.beats.some((b) => b.at >= i.seconds)) throw new Error(`a beat after the end: ${i.ex.id}`)
    if (place === 'bed' && !BED.has(i.ex.id)) throw new Error(`${i.ex.id} in bed`)
  }
  for (const { spot } of pains(x.state)) { const bad = rest.find((i) => OUT[spot].includes(i.ex.id)); if (bad) throw new Error(`${bad.ex.id} although the ${spot} hurts`) }
  if (x.state.missing?.d === day) for (const n of x.state.missing.needs) { const bad = rest.find((i) => i.ex.need === n); if (bad) throw new Error(`${bad.ex.id} needs ${n}, which is not here`) }
}

function look(x: Now, sessions: number) {
  const { run } = x.live
  if (run.over) return
  if (run.phase === 'ask') {
    const q = asked(x.live)
    if (!q) throw new Error('a question without a question')
    const a = asking(x.state, q)
    if (!a.text || !a.yes || !a.no || words(a.head) + words(a.text) > 18) throw new Error(`question: ${JSON.stringify(a)}`)
    return
  }
  const v = viewOf(run, sessions)
  if (!v.line || !v.name || !v.head || words(v.name) > 4 || words(v.line) > 9 || !(v.seconds >= 0 && v.seconds < 200)) throw new Error(`screen: ${v.name} | ${v.line} | ${v.seconds}`)
  if (v.note && words(v.note) > 13) throw new Error(`note: ${v.note}`)
}

function live(seed: number, days: number) {
  const r = dice(seed)
  const one = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const steady = 0.6 + r() * 0.39
  const agree = r()
  let s: State = { ...fresh(), kit: one<Kit[]>([[], ['blocks'], ['machine'], ['blocks', 'machine']]) }
  const count = { sessions: 0, taps: 0, asked: 0, longest: 0, top: 0, easy: 0 }
  for (let i = 0; i < days; i++) {
    const day = addDays('2027-01-04', i)
    if (r() > steady) continue
    if (r() < 0.004) i += Math.floor(r() * 45)
    const [y, m, d] = day.split('-').map(Number)
    const now = new Date(y, m - 1, d, one([6, 9, 13, 20, 23]))
    // before the start
    if (r() < 0.1) s = { ...s, bed: day }
    if (r() < 0.2) s = { ...s, place: one<'home' | 'anywhere'>(['home', 'anywhere']) }
    if (r() < 0.06) s = { ...s, sore: day }
    if (r() < 0.02) s = setLevel(s, one(Object.keys(TRACKS).filter((k) => trains(s, k))), Math.floor(r() * 9), day)
    const small = smallQuestion(s, day)
    if (small?.kind === 'quiet') s = r() < 0.1 ? notHurt(s) : quiet(s, r() < 0.7, day)
    if (small?.kind === 'stall') s = stalled(s, small.track, one(['front', 'back', 'inner', 'pinch', 'unsure'] as const), day)
    if (small?.kind === 'copy') s = copied(s, day)
    if (small?.kind === 'blocks') s = hasBlocks(s, r() < 0.5)
    if (r() < 0.08) s = { ...s, missing: { d: day, needs: [one(NEEDS)] } }

    const short = r() < 0.12
    let x = start(s, now, short)
    const place = placeOf(s, day)
    if (x.live.plan.minutes > 26) throw new Error(`${x.live.plan.minutes} minutes`)
    if (NECK.filter((f) => x.live.plan.items.some((k) => !k.prep && f.includes(k.ex.id))).length > 1) throw new Error('two things on the neck in one session')
    check(x, day, place)
    count.longest = Math.max(count.longest, x.live.plan.minutes)
    const patience = r() < 0.1 ? r() : 1
    let steps = 0
    let before = x.live.run
    while (!x.live.run.over && x.live.run.n / x.live.run.items.length < patience) {
      if (++steps > 9000) throw new Error('it never ends')
      const { run } = x.live
      if (run.phase === 'ask') { count.asked++; x = answer(x, r() < agree) }
      else {
        const tap = r()
        const put = (q: typeof run) => { x = { ...x, live: { ...x.live, run: q } } }
        if (tap < 0.0012) put(skip(run))
        else if (tap < 0.0019) x = goBack(x)
        else if (tap < 0.0024) x = goBack({ ...x, live: { ...x.live, run: skip(run) } })
        else if (tap < 0.0036) put(go(run))
        else if (tap < 0.0044) x = makeEasier(x)
        else if (tap < 0.0048) x = notHere(x, one(NEEDS))
        else if (tap < 0.0050) x = itHurts(x, one(SPOTS).id, r() < 0.2)
        else if (tap < 0.0056 && place === 'home') x = chooseWay(x, run.items[run.n].ex.id, one<Kit | 'none'>(['blocks', 'machine', 'none']))
        else if (tap < 0.0064 && canHarder(x)) { count.easy++; x = harder(x) }
        else put(advance(waiting(run) ? helped(run) : run, 0.4 + r() * 1.2).run)
        if (tap < 0.0056) { count.taps++; if (!x.live.run.over) check(x, day, place) }
      }
      if (NECK.filter((f) => x.live.run.items.some((k) => !k.prep && f.includes(k.ex.id))).length > 1) throw new Error('two things on the neck after a change')
      look(x, s.log.length)
      news(before, x.live.run)
      before = x.live.run
    }
    // closed and opened again in between: what is stored is enough to go on
    x = JSON.parse(JSON.stringify(x)) as Now
    let e = end(x)
    if (e.saved && e.state.log.length !== x.state.log.length + 1) throw new Error('not counted once')
    if (!e.saved && e.state !== x.state) throw new Error('counted although nothing was done')
    // the questions at the end: most are answered, some are left, some are taken back
    for (const q of e.asks) if (r() < 0.9) { count.asked++; const a = asking(e.state, q); if (!a.text.endsWith('?')) throw new Error(a.text); e = say(e, q, r() < agree, day) }
    if (e.hero && r() < 0.7) { e = rate(e, one(['easy', 'right', 'hard'] as const), day); const q = mayStep(e); if (q && r() < agree) e = say(e, q, true, day, true) }
    s = e.answers.length && r() < 0.1 ? takeBack(e, one(e.answers).q.track, day).state : e.state
    for (const k of Object.keys(s.tracks)) if (!(rungOf(s, k) >= 0 && levelOf(s, k) < TRACKS[k].levels.length && Number.isFinite(s.tracks[k].n))) throw new Error(`ladder ${k}: ${JSON.stringify(s.tracks[k])}`)
    // saved and read again it is the same
    const read = parse(JSON.stringify(s))
    expect(read).toEqual(JSON.parse(JSON.stringify(s)))
    s = read!
    count.sessions++
    // the plan of tomorrow can always be made
    plan(s, new Date(y, m - 1, d + 1, 8))
  }
  count.top = Object.keys(s.tracks).reduce((n, k) => n + levelOf(s, k), 0)
  return count
}

describe('somebody taps everything', () => {
  for (let k = 0; k < 6; k++)
    it(`${k + 1}: months of random days`, () => {
      const all = Array.from({ length: 6 }, (_, j) => live(1000 * k + j, 200))
      const sum = (f: 'sessions' | 'taps' | 'asked' | 'easy') => all.reduce((n, c) => n + c[f], 0)
      expect(sum('sessions')).toBeGreaterThan(400)
      expect(sum('taps')).toBeGreaterThan(400)
      expect(sum('asked')).toBeGreaterThan(40)
      expect(sum('easy')).toBeGreaterThan(20)
      expect(Math.max(...all.map((c) => c.longest))).toBeLessThanOrEqual(26)
    }, 120_000)
})
