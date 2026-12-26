import all from '@/room/photos.json'
import type { Exercise, Spot } from '@/engine/types'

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
  /** she needs a thing that stands in her photograph: a wall beside her, a machine */
  whole?: number
  /** how far a breath moves her at most, in pixels of the photograph */
  reach?: number
  /** the standing body: where one can point at, as shares */
  spots?: Record<Spot, [number, number]>
}

const photos = all as unknown as Record<string, Photo>
const file = (id: string, part = '') => `${import.meta.env.BASE_URL}room/${id}${part}.webp?v=${photos[id]?.v ?? 0}`

/** Is there a picture of it? */
export const drawn = (id: string) => id in photos
/** Everything there is a picture of. */
export const everything = Object.keys(photos)
export const boxOf = (id: string) => photos[id]?.box ?? [0.05, 0.12, 0.95, 0.735]
export const tileOf = (id: string) => photos[id]?.tile ?? [0, 0.3, 1, 0.5]
export const spotsOf = (id: string) => photos[id]?.spots
export const lineOf = (id: string) => photos[id]?.line ?? 0.58
export const zoomOf = (id: string) => photos[id]?.zoom ?? 1
export const wholeOf = (id: string) => photos[id]?.whole ?? 0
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
export const files = (id: string) => [large(id), small(id), ...(mapsOf(id) ? [mapsOf(id)!] : [])]
