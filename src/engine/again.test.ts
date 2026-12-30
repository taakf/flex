import { expect, it } from 'vitest'
import { addDays, dayKey } from '@/lib/day'
import { news } from '@/lib/voice'
import { hurts, plan } from './plan'
import { advance, again, back, begin, LEAD, pressLeft, skip, type Run } from './run'
import { makeEasier, start } from './session'
import { simulate } from './simulate'
import { viewOf } from './view'

/* What is said and shown when a hold comes once more, goes on after a pause, is short, or was too hard. */

const all = simulate({ count: 60, yes: (q) => q.kind === 'next' && ['front', 'middle'].includes(q.track) ? false : false })
const at = (n: number) => { const [y, m, d] = addDays(all.plans[n].state.log.at(-1)?.d ?? '2027-01-03', 1).split('-').map(Number); return new Date(y, m - 1, d, 20) }
const inHold = (r: Run, n: number, t: number, lead = 0): Run => ({ ...r, n, phase: 'work', t, lead })

it('in every short session somebody says when to hold still', () => {
  let met = 0
  for (let n = 1; n < 40; n++) {
    const p = plan(all.plans[n].state, at(n), true), r = begin(p.items)
    p.items.forEach((i, k) => {
      if (!i.move || i.ex.tempo || i.seconds <= i.move + 1) return
      met++
      expect(viewOf(inHold(r, k, i.move + 0.1)).line, `${n} ${i.ex.id}`).toMatch(/^Now hold still/)
      expect(news(inHold(r, k, i.move - 0.1), inHold(r, k, i.move + 0.1)), `${n} ${i.ex.id}`).toMatch(/^Now hold still/)
    })
  }
  expect(met).toBeGreaterThan(20)
})

it('too hard: no later round asks for more', () => {
  let met = 0
  for (let n = 0; n < 8; n++) {
    const x = start(all.plans[n].state, at(n), false), k = x.live.run.items.findIndex((i) => i.ex.id === 'splitfloor' && !i.prep)
    if (k < 0) continue
    const y = makeEasier({ ...x, live: { ...x.live, run: inHold(x.live.run, k, 10) } })
    y.live.run.items.forEach((i, m) => { if (!i.soft || i.ex.tempo || i.seconds < 30) return; met++; expect(viewOf(inHold(y.live.run, m, 25)).line, i.ex.id).not.toBe(i.ex.mind) })
  }
  expect(met).toBeGreaterThan(0)
})

it('the same side once more is no "Switch sides"', () => {
  let met = 0
  for (const n of [1, 12, 40]) {
    const r = begin(plan(all.plans[n].state, at(n)).items)
    r.items.forEach((i, k) => {
      if (viewOf({ ...r, n: k, phase: 'ready', t: 0 }).again !== 'Switch sides') return
      met++
      expect(news(null, { ...r, n: k, phase: 'ready', t: 0 })).toMatch(/^Switch sides/)
      const once = news(null, again(inHold(r, k, 12)))
      expect(once).not.toMatch(/Switch sides/)
      expect(once.startsWith(i.ex.sides!.say[i.side!])).toBe(true)
      if (k + 1 < r.items.length) expect(news(null, back({ ...skip(inHold(r, k, 12)), left: undefined }))).not.toMatch(/Switch sides/)
    })
  }
  expect(met).toBeGreaterThan(5)
})

it('going on in the middle of a press says what to press, as long as there is time for it', () => {
  let met = 0
  for (let n = 20; n < 60; n += 3) {
    const r = begin(plan(all.plans[n].state, at(n)).items)
    r.items.forEach((i, k) => {
      const b = i.beats.find((x) => x.sound === 'press')
      if (!b || i.ex.back) return
      met++
      const t = b.at + 2, before = inHold(r, k, t, 0.1), now = inHold(r, k, t)
      expect(pressLeft(now)).toBeGreaterThanOrEqual(4)
      expect(news(before, now)).toContain(b.text)
      expect(news(inHold(r, k, b.at + 7.5, 0.1), inHold(r, k, b.at + 7.5))).toBe('')
    })
  }
  expect(LEAD).toBeGreaterThan(0)
  expect(met).toBeGreaterThan(0)
})

it('"Half way" never cuts off how strong it should pull', () => {
  let met = 0
  for (const spot of ['hip', 'knee'] as const) for (const n of [9, 10, 11, 12]) {
    const s = hurts(all.plans[n].state, spot, dayKey(at(n)), false), sessions = s.log.length
    let r = begin(plan(s, at(n)).items), said = -9, what = ''
    for (let t = 0; t < 2400 && !r.over; t += 0.1) {
      const now = advance(r, 0.1).run, text = news(r, now, sessions)
      if (text && /pull, no pain/.test(what)) { met++; expect(t - said, `${spot} ${n} ${what} ${text}`).toBeGreaterThan(2.5) }
      if (text) { said = t; what = text }
      r = now
    }
  }
  expect(met).toBeGreaterThan(0)
})
