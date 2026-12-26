import films from './films.json'
import type { Meta } from './figure'
import type { Parts } from './score'
import { readTape, type Tape } from './tape'

/* Exercises that are filmed. Everything else is drawn as sheets of pictures, and stays so until there is a film. */

export interface Film extends Meta, Parts {
  fps: number
  /** width and height of the picture, and of the strip with light and muscle */
  size: number[]
  strip: number[]
  /** the working muscle is in the film */
  glow: boolean
}

export const all = films as unknown as Record<string, Film>
export const filmOf = (id: string): Film | undefined => all[id]
export const filmed = Object.keys(all)
export const filmFile = (id: string) => `${import.meta.env.BASE_URL}film/${id}.mp4?v=${all[id].v}`
export const matFile = (id: string) => `${import.meta.env.BASE_URL}film/${id}-mat.webp?v=${all[id].v}`

const tapes = new Map<string, Promise<Tape>>()
/** The film, unpacked as far as needed. This one and the next stay in memory. */
export function loadTape(id: string): Promise<Tape> {
  const hit = tapes.get(id)
  if (hit) { tapes.delete(id); tapes.set(id, hit); return hit }
  const p = fetch(filmFile(id)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }).then(readTape)
  tapes.set(id, p)
  p.catch(() => tapes.delete(id))
  while (tapes.size > 2) tapes.delete(tapes.keys().next().value as string)
  return p
}
