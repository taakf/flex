/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { filmed, filmOf } from './film'
import { begins, total } from './score'
import { keyOf, readTape } from './tape'
import { as, WOMEN } from './women'

const all = WOMEN.flatMap((w) => as(w, () => filmed().map((id) => { const a = readFileSync(`public/${w.folder}stage/${id}.mp4`); return { id: w.folder + id, f: filmOf(id)!, t: readTape(a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) as ArrayBuffer) } })))

describe('the film files', () => {
  it('have every picture, one after the other, inside the file', () => {
    for (const { id, f, t } of all) {
      expect(t.at.length, id).toBe(total(f))
      expect(t.codec, id).toMatch(/^avc1\.64/)
      t.at.forEach((o, i) => { if (!(t.size[i] > 0) || o + t.size[i] > t.data.length) throw new Error(`${id}: picture ${i} is not in the file`) })
      // a picture is made of parts that begin with their length: together they are exactly the picture
      const v = new DataView(t.data.buffer)
      for (const i of [0, 1, 40, t.at.length - 1]) { let o = t.at[i]; while (o < t.at[i] + t.size[i]) o += 4 + v.getUint32(o); expect(o, `${id} ${i}`).toBe(t.at[i] + t.size[i]) }
    }
  })
  it('can begin where the way in and the way out begin, and nearly everywhere', () => {
    for (const { id, f, t } of all) {
      for (const i of [0, begins(f), total(f) - f.out]) expect(t.key[i], `${id} ${i}`).toBe(1)
      expect(Math.max(...t.at.map((_, i) => i - keyOf(t, i))), id).toBeLessThan(24)
    }
  })
})
