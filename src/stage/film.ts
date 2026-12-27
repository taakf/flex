import films from './films.json'
import { SAME, shared } from './same'
import type { Parts } from './score'
import { readTape, type Tape } from './tape'

/* Exercises that are filmed: into the position, the hold that comes round, and out again, all from the one photograph.
   Everything else is that photograph, and stays so until there is a film. */

export interface Film extends Parts {
  /** fingerprint: a new film gets a new address */
  v: string
  fps: number
  /** width and height of the picture */
  size: number[]
  /** how high she reaches while she moves, as a share of the picture */
  top?: number
  /** it knows where the muscle is in every picture: the light goes along with her */
  glow?: number
}

export const all = shared(films as unknown as Record<string, Film>)
export const filmOf = (id: string): Film | undefined => all[id]
export const filmed = Object.keys(all)
export const filmFile = (id: string) => `${import.meta.env.BASE_URL}film/${SAME[id] ?? id}.mp4?v=${all[id].v}`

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
