import all from '@/room/photos.json'
import type { Exercise, Spot } from '@/engine/types'

/* One photograph of every exercise, in the same room and the same light. Four files each: the large one, one for a card, a small one,
   and a soft map of the muscle that is stretched. */

export interface Photo {
  /** fingerprint: a new picture gets a new address */
  v: string
  /** where she is in it: left, top, right, bottom as shares */
  box: number[]
  /** there is a map of the muscle */
  heat?: boolean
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
export const spotsOf = (id: string) => photos[id]?.spots
export const large = (id: string) => file(id)
export const card = (id: string) => file(id, '-c')
export const small = (id: string) => file(id, '-s')
export const heatOf = (id: string) => (photos[id]?.heat ? file(id, '-m') : undefined)
/** The same exercise on the bed, where there is such a picture. */
export const pictureOf = (id: string, bed?: boolean, has = drawn) => (bed && has(`${id}_bed`) ? `${id}_bed` : id)
/** The same position with moving feet, where there is such a picture. */
export function feetOf(ex: Exercise, bed?: boolean, has = drawn): string | undefined {
  const id = ex.feet && pictureOf(ex.feet, bed, has)
  return id && has(id) ? id : undefined
}
export const files = (id: string) => [large(id), small(id), ...(photos[id]?.heat ? [heatOf(id)!] : [])]
