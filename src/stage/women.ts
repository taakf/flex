import type { Who } from '@/engine/types'
import above from './above.json'
import films from './films.json'
import photos from './photos.json'
import skyline from './skyline.json'
import tones from './tones.json'

/* Everybody there are pictures of, and which of them is on the screen. Nobody asks for a picture, a film or a place of her but through here:
   so there is never anything of two of them at once.

   One more: her id in engine/types.ts and engine/store.ts, her files in public/women/ID/{stage,cut,above}/ as they lie for the first one in public/{stage,cut,above}/,
   what was measured in them in src/stage/women/ID/{films,photos,above,skyline,tones}.json, and a line below. She is offered as soon as there is a photograph of her
   for every stretch of the program (lacksOf in ui/photos.ts). */

export interface Woman {
  id: Who
  /** what she is called where one chooses her */
  name: string
  /** where her files lie: '' for the first one, else women/ID/ */
  folder: string
  films: Record<string, unknown>
  photos: Record<string, unknown>
  above: Record<string, unknown>
  /** how high she reaches in each piece of the width of her picture, at any time: made by a script from her films */
  skyline: Record<string, number[]>
  /** what takes the wandering light out of a film again, in thousandths, at places spread evenly over it: made by a script */
  tones: Record<string, { n: number; at: number[] } | undefined>
}

export const WOMEN: Woman[] = [
  { id: 'first', name: 'Nora', folder: '', films, photos, above, skyline, tones },
]

let on = WOMEN[0]
/** Who is on the screen. */
export const her = () => on
/** From now on it is this one; nobody chosen, or nobody there is: the first one. */
export function wear(id: string | undefined) { on = WOMEN.find((w) => w.id === id) ?? WOMEN[0] }
/** Something that is made once for each of them. */
export function each<T>(make: (w: Woman) => T): (w?: Woman) => T {
  const made = new Map<Woman, T>()
  return (w = on) => { if (!made.has(w)) made.set(w, make(w)); return made.get(w)! }
}
/** What this gives while it is another one: only for something that answers at once. */
export function as<T>(w: Woman, ask: () => T): T { const was = on; on = w; try { return ask() } finally { on = was } }
/** Is this address one of hers? */
export const isHers = (url: string, w = on) => { const [, one] = /\/(women\/[^/]+\/)(?:stage|cut|above)\//.exec(url) ?? []; return (one ?? '') === w.folder }
