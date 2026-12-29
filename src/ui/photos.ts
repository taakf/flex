import above from '@/room/above.json'
import all from '@/room/photos.json'
import type { Exercise, Spot } from '@/engine/types'
import { filmOf } from '@/stage/film'
import { SAME, shared } from '@/stage/same'
import type { Size } from './size'

/* One photograph of every exercise, in the same room and the same light. Three files each: the photograph, a small one around her for the lists,
   and one grey picture that says where she is, which muscle is stretched and how she moves when she breathes. */

export interface Photo {
  /** fingerprint: a new picture gets a new address */
  v: string
  /** where she is in it: left, top, right, bottom as shares */
  box: number[]
  /** the part of it the small picture shows: left, top, width, height as shares */
  tile: number[]
  /** where the wall meets the floor behind her: the camera looks from that high */
  line: number
  /** a tall one is drawn this much smaller, so that nothing lies over her */
  zoom?: number
  /** how large she is in it: points for one metre of her on a page 393 points wide */
  m?: number
  /** she needs a thing that stands in her photograph: a wall beside her, a machine */
  whole?: number
  /** how far a breath moves her at most, in pixels of the photograph */
  reach?: number
  warm?: number[]
  /** the standing body: where one can point at, as shares */
  spots?: Record<Spot, [number, number]>
}

const photos = shared(all as unknown as Record<string, Photo>)
const file = (id: string, part = '') => `${import.meta.env.BASE_URL}room/${SAME[id] ?? id}${part}.webp?v=${photos[id]?.v ?? 0}`

/** the picture that explains the light, before the very first session */
export const LIGHT = 'jackknife'

/** Is there a picture of it? */
export const drawn = (id: string) => id in photos
/** Everything there is a picture of. */
export const everything = Object.keys(photos)
export const boxOf = (id: string) => photos[id]?.box ?? [0.05, 0.12, 0.95, 0.735]
export const tileOf = (id: string) => photos[id]?.tile ?? [0, 0.3, 1, 0.5]
export const spotsOf = (id: string) => photos[id]?.spots
export const lineOf = (id: string) => photos[id]?.line ?? 0.58
export const zoomOf = (id: string) => photos[id]?.zoom ?? 1
/** How high she may reach above her floor, as a share of the picture: above that lie the pieces of the session. */
const REACH = 0.514
/** From here on the camera steps back: she is one woman in one room, not a giant when she sits and small in a split. Not all of the way, or a leg behind the head would be too small to read. */
const METRE = 210, BACK = 0.42
/** The bed she uses runs out of the picture: that stays as wide as it can be, so that the bed goes on to the edge of the screen. */
const OUT = new Set(['bridgeup', 'chestedge', 'chesthang'])
export const goesOn = (id: string) => OUT.has(id)
/** How large she is drawn. In her film she may stand higher than at its end: then the camera stays further away, too, and the room with it. */
export function sizeOf(id: string) {
  const size = Math.min(zoomOf(id), REACH / (0.735 - (filmOf(id)?.top ?? 0.735 - REACH))), m = OUT.has(id) ? 0 : (photos[id]?.m ?? METRE) * size
  return size * Math.min((METRE / m) ** BACK, 1)
}
export const wholeOf = (id: string) => photos[id]?.whole ?? 0
/** On her feet, or with a thing beside her that needs the floor: this one is never shown on a bed. */
const FLOOR = new Set(['body', 'widestand', 'jackknife', 'foldthrough', 'needle', 'standscorpion', 'standup', 'dropback', 'bridgeup', 'chestedge', 'chesthang'])
export const lies = (id: string) => !wholeOf(id) && !FLOOR.has(id)
/** How warm the lamp of the photograph is at its left and at its right, red over blue on what is cream. */
export const warmOf = (id: string) => photos[id]?.warm ?? [1.35, 1.35]
export const reachOf = (id: string) => photos[id]?.reach ?? 0
export const large = (id: string) => file(id)
export const small = (id: string) => file(id, '-t')
export const mapsOf = (id: string) => (photos[id]?.reach ? file(id, '-m') : undefined)
/** The same exercise on the bed, where there is such a picture. */
export const pictureOf = (id: string, bed?: boolean, has = drawn) => (bed && has(`${id}_bed`) ? `${id}_bed` : id)
/** The same position with moving feet, where there is such a picture. */
export function feetOf(ex: Exercise, bed?: boolean, has = drawn): string | undefined {
  const id = ex.feet && pictureOf(ex.feet, bed, has)
  return id && has(id) ? id : undefined
}
/** On a page of words she stands as high as there is empty wall above her: so more of the words is seen at once. `moves`: she is seen in her film there. */
export function liftOf(id: string, s: Size, moves = false) {
  if (s.land) return 0
  const z = sizeOf(id), high = s.fw * 1.5, top = Math.min(boxOf(id)[1], (moves && filmOf(id)?.top) || 1)
  return Math.round(Math.min(Math.max(s.fy + high * (0.735 * (1 - z) + top * z) - s.st - 62, 0), 160 * s.k))
}

/** The same position from above, where that shows what one cannot see from the side: cut out, so that she lies on any colour. `h`: its height for a width of one;
    then where her hips, knees and ankles are in it, as shares */
export type Above = { v: string; h: number } & Record<`${'hip' | 'knee' | 'ankle'}${'L' | 'R'}`, number[]>
export const aboveOf = (id: string): (Above & { src: string }) | undefined => {
  const a = (above as unknown as Record<string, Above>)[id]
  return a && { ...a, src: `${import.meta.env.BASE_URL}room/above/${id}.webp?v=${a.v}` }
}
export const files = (id: string) => [large(id), small(id), ...(mapsOf(id) ? [mapsOf(id)!] : []), ...(aboveOf(id) ? [aboveOf(id)!.src] : [])]
