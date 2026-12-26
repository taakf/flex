import { beforeEach, expect, it, vi } from 'vitest'

/* A session that was left in the middle, with a stand-in for the phone's storage. */
const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => { box.clear(); vi.resetModules() })

const HOUR = 3600_000
const start = new Date(2027, 0, 4, 22).getTime()

/** Left right after the last hold of this ladder, or in the middle of the first exercise. */
async function leftAfter(track?: string) {
  const [{ plan, nextSession }, { advance, begin, go }, store, live, session] = await Promise.all([import('./plan'), import('./run'), import('./store'), import('./live'), import('./session')])
  const p = plan(store.fresh(), new Date(start))
  let r = begin(p.items)
  const end = track ? p.items.findLastIndex((i) => i.track === track) + 1 : 0
  while (r.n < end) r = r.phase === 'wait' ? go(r) : advance(r, 0.5).run
  for (let k = 0; k < 40; k++) r = advance(r, 0.5).run
  const l = { plan: p, run: r, start, at: start + HOUR / 4 }
  live.saveLive(l)
  return { ...live, ...session, l, store, log: () => store.getState().log, next: () => nextSession(store.getState()).id }
}

it('can go on for three hours', async () => {
  const x = await leftAfter('front')
  expect(x.readLive(false, start + 2 * HOUR)).not.toBeNull()
  expect(x.countLeft(start + 2 * HOUR)).toBe(false)
})
it('after that it counts for its own day, and the next session is the other one: the split was done', async () => {
  const x = await leftAfter('front')
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A' }])
  expect(x.log()[0].part).toBeUndefined()
  expect(x.next()).toBe('B')
  expect(x.countLeft(start + 11 * HOUR)).toBe(false)
})
it('one finished exercise is enough for the day to count, but the split day comes again', async () => {
  const x = await leftAfter('fold')
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A', part: true }])
  expect(x.next()).toBe('A')
})
it('and it is forgotten when nothing was finished', async () => {
  const x = await leftAfter()
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toEqual([])
  expect(x.readLive(false, start + HOUR)).toBeNull()
})
it('keeps the answer, what was made easier and that something hurt', async () => {
  const x = await leftAfter('front')
  const l = { ...x.l, eased: ['fold'], hurt: true, answers: [{ q: { kind: 'next' as const, track: 'front', now: 'splitfloor', next: 'splitmid', ready: '' }, yes: false }] }
  x.saveLive(l)
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ eased: ['fold'], hurt: true }])
  const { getState } = x.store
  expect(getState().tracks.front).toMatchObject({ n: 1, no: 1 })
  expect(getState().tracks.fold.n).toBe(0)
})
it('one from the version with a single question goes on, with its question', async () => {
  const x = await leftAfter('hipflex')
  const old = JSON.parse(box.get('flex.live')!), q = { kind: 'next', track: 'front', now: 'splitfloor', next: 'splitmid', ready: 'So.' }, at = old.run.items.findLastIndex((i: { track: string }) => i.track === 'front')
  for (const [ask, n, asks, places] of [[q, at, [q], [at]], [undefined, undefined, [], []]]) {
    delete old.plan.asks; delete old.run.asks
    box.set('flex.live', JSON.stringify({ ...old, plan: { ...old.plan, ask }, run: { ...old.run, ask: n } }))
    const l = x.readLive(false, start + HOUR)!
    expect([l.plan.asks, l.run.asks]).toEqual([asks, places])
  }
})
it('one from an older version of the app is not opened', async () => {
  const x = await leftAfter('fold')
  const old = JSON.parse(box.get('flex.live')!)
  old.run.items.forEach((i: { slot?: number; group?: number }) => { i.group = i.slot; delete i.slot })
  box.set('flex.live', JSON.stringify(old))
  expect(x.readLive(false, start + HOUR)).toBeNull()
})
it('saved data that cannot be read is put aside, not overwritten', async () => {
  box.set('flex.v1', '{"v":1,"log":[{"d":"2027-01-0')
  const { update } = await import('./store')
  update((s) => ({ ...s, voice: true }))
  expect(box.get('flex.v1.unread')).toBe('{"v":1,"log":[{"d":"2027-01-0')
})
