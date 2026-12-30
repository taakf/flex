import { SAME, shared } from './same'
import type { Parts } from './score'
import { readTape, type Tape } from './tape'
import { each, her } from './women'

/* Exercises that are filmed: into the position, the hold that comes round, and out again, all from the one photograph. A film can begin earlier: with how one gets there.
   Everything else is that photograph, and stays so until there is a film. */

export interface Film extends Parts {
  /** fingerprint: a new film gets a new address */
  v: string
  fps: number
  /** width and height of the picture */
  size: number[]
  /** where she is in it while she moves: left, top, right, bottom as shares */
  box?: number[]
  /** where she is in it before that, while she gets there */
  preBox?: number[]
}

const all = each((w) => shared(w.films as Record<string, Film>))
export const filmOf = (id: string): Film | undefined => all()[id]
export const filmed = () => Object.keys(all())
export const filmFile = (id: string) => `${import.meta.env.BASE_URL}${her().folder}stage/${SAME[id] ?? id}.mp4?v=${all()[id].v}`

const tapes = new Map<string, Promise<Tape>>()
/** The film, unpacked as far as needed. This one and the next stay in memory. */
export function loadTape(id: string): Promise<Tape> {
  // by its address: the same stretch of somebody else is another film
  const file = filmFile(id), hit = tapes.get(file)
  if (hit) { tapes.delete(file); tapes.set(file, hit); return hit }
  const p = fetch(file).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }).then(readTape)
  tapes.set(file, p)
  p.catch(() => tapes.delete(file))
  while (tapes.size > 2) tapes.delete(tapes.keys().next().value as string)
  return p
}
