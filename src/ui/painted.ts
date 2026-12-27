import { createContext, use, useEffect, useReducer } from 'react'
import { decode } from '@/stage/studio'
import { large, mapsOf, small, tileOf } from './photos'
import { COLOURS, type Colour } from './rooms'

/* The pictures of the lists in the colour of the room. All of them were photographed in the brown one; for the others the wall and the floor are painted over here,
   by the same rule as on the stage (painted() in stage/light.ts), so that a picture can grow out of the list without changing. Each only once, the first ones first. */

export const Paint = createContext<Colour>(COLOURS[0])

const made = new Map<string, string>(), asked = new Map<string, Promise<void>>()
const waits: (() => void)[] = []
let busy = 0
/** Three at a time: the list has to stay smooth. */
async function inTurn(work: () => Promise<void>) {
  if (busy >= 3) await new Promise<void>((r) => waits.push(r))
  busy++
  try { await work() } finally { busy--; waits.shift()?.() }
}

/** how much of a point is the room, for every grey of her outline */
const ROOM = Float32Array.from({ length: 256 }, (_, i) => { const x = Math.min(Math.max((i / 255 - 0.18) / 0.6, 0), 1); return 1 - x * x * (3 - 2 * x) })

/** `rows`: the whole photograph, but only this part of it is seen, from and to as shares of its height. */
async function paint(id: string, tone: number[], rows?: [number, number]): Promise<string> {
  const maps = mapsOf(id), [photo, outline] = await Promise.all([decode(rows ? large(id) : small(id)), maps ? decode(maps) : undefined])
  const w = photo.width, h = photo.height, [l, t, tw, th] = rows ? [0, 0, 1, 1] : tileOf(id), from = rows ? Math.floor(rows[0] * h) : 0, high = (rows ? Math.ceil(rows[1] * h) : h) - from
  const sheet = () => { const c = document.createElement('canvas'); [c.width, c.height] = [w, h]; return c.getContext('2d', { willReadFrequently: true })! }
  const pen = sheet(), mask = sheet()
  pen.drawImage(photo, 0, 0)
  if (outline) mask.drawImage(outline, 0, 0, outline.width / 2, outline.height, (-l / tw) * w, (-t / th) * h, w / tw, h / th)
  // a bed goes on beyond the edge of the photograph: her outline there, too
  if (outline && l < 0) mask.drawImage(outline, 1, 0, 1, outline.height, 0, (-t / th) * h, Math.ceil((-l / tw) * w) + 1, h / th)
  const her = mask.getImageData(0, from, w, high).data, all = pen.getImageData(0, from, w, high), p = all.data
  for (let i = 0; i < p.length; i += 4) {
    const k = ROOM[her[i]]
    if (!k) continue
    const lum = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11
    for (let c = 0; c < 3; c++) p[i + c] += (lum * tone[c] - p[i + c]) * k
  }
  pen.putImageData(all, 0, from)
  const blob = await new Promise<Blob | null>((r) => pen.canvas.toBlob(r, 'image/jpeg', 0.92))
  return blob ? URL.createObjectURL(blob) : rows ? large(id) : small(id)
}

/** The address of a picture in the colour of the room; nothing as long as it is being painted. */
export function usePainted(id: string, rows?: [number, number]): string | undefined {
  const { id: room, tone } = use(Paint), plain = rows ? large(id) : small(id), key = `${room} ${plain}`, [, look] = useReducer((x: number) => x + 1, 0), [from, to] = rows ?? []
  useEffect(() => {
    if (!tone || made.has(key)) return
    let here = true
    if (!asked.has(key)) asked.set(key, inTurn(async () => { made.set(key, await paint(id, tone, from === undefined ? undefined : [from, to!]).catch(() => plain)) }))
    void asked.get(key)!.then(() => { if (here) look() })
    return () => { here = false }
  }, [key, tone, id, plain, from, to])
  return tone ? made.get(key) : plain
}
