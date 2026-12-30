import { describe, expect, it, vi } from 'vitest'
import { plan } from '@/engine/plan'
import { fresh } from '@/engine/store'

vi.mock('@/stage/films.json', () => ({ default: Object.fromEntries(['splitfloor', 'jackknife', 'frog', 'middlefloor', 'needle'].map((id) => [id, { v: 'x', n: 2, cols: 1, per: 1, box: [0, 0, 1, 1], body: [0, 0, 1, 1] }])) }))
const { soon } = await import('./films'), { filmed } = await import('@/stage/film')

describe('films fetched ahead', () => {
  const now = new Date(2027, 0, 4, 20)
  it('the coming session first, then the one after it, and nothing that is far away', () => {
    expect(filmed().length).toBe(5)
    const ids = soon(fresh(), now), today = plan(fresh(), now).items.map((i) => i.ex.id)
    expect(ids).toContain('splitfloor')
    expect(ids).not.toContain('needle')
    const first = ids.findIndex((id) => !today.includes(id))
    expect(first).toBeGreaterThan(0)
    expect(ids.slice(first).every((id) => !today.includes(id))).toBe(true)
  })
})
