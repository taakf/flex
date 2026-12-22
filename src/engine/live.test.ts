import { beforeEach, expect, it, vi } from 'vitest'

/* A session that was left in the middle, with a stand-in for the phone's storage. */
const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
beforeEach(() => { box.clear(); vi.resetModules() })

const HOUR = 3600_000
const start = new Date(2027, 0, 4, 22).getTime()

async function leftAfter(part: number) {
  const [{ plan }, { advance, begin, share }, store, live] = await Promise.all([import('./plan'), import('./run'), import('./store'), import('./live')])
  const p = plan(store.fresh(), new Date(start))
  let r = begin(p.items)
  while (share(r) < part) r = advance(r, 0.5).run
  live.saveLive({ plan: p, run: r, start, at: start + HOUR / 4 })
  return { ...live, log: () => store.getState().log }
}

it('can go on for three hours', async () => {
  const x = await leftAfter(0.7)
  expect(x.readLive(false, start + 2 * HOUR)).not.toBeNull()
  expect(x.countLeft(start + 2 * HOUR)).toBe(false)
})
it('after that it counts for its own day if at least half was done', async () => {
  const x = await leftAfter(0.7)
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toMatchObject([{ d: '2027-01-04', s: 'A' }])
  expect(x.countLeft(start + 11 * HOUR)).toBe(false)
})
it('and is forgotten if hardly anything was done', async () => {
  const x = await leftAfter(0.2)
  expect(x.countLeft(start + 10 * HOUR)).toBe(true)
  expect(x.log()).toEqual([])
  expect(x.readLive(false, start + HOUR)).toBeNull()
})
it('saved data that cannot be read is put aside, not overwritten', async () => {
  box.set('flex.v1', '{"v":1,"log":[{"d":"2027-01-0')
  const { update } = await import('./store')
  update((s) => ({ ...s, voice: true }))
  expect(box.get('flex.v1.unread')).toBe('{"v":1,"log":[{"d":"2027-01-0')
})
