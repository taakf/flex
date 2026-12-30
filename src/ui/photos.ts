import type { Exercise, Spot } from '@/engine/types'
import { SAME, shared } from '@/stage/same'
import { as, each, her, WOMEN, type Woman } from '@/stage/women'

/* One photograph of every exercise, and she cut out of it. On the stage: her colours, and a grey picture that says how much of each point is she, where her shade
   falls, which muscle is stretched and how she moves when she breathes. For the pages with words: she alone, see-through, in two sizes. */

export interface Photo {
  /** fingerprint: a new picture gets a new address */
  v: string
  /** where she is in it: left, top, right, bottom as shares */
  box: number[]
  /** the part of it the picture without a ground shows: left, top, width, height as shares */
  cut: number[]
  /** how large she is in it: points for one metre of her on a page 393 points wide */
  m?: number
  /** she needs a thing that stands in her photograph: a wall beside her, a machine */
  whole?: number
  /** how far a breath moves her at most, in pixels of the photograph */
  reach?: number
  /** the standing body: where one can point at, as shares */
  spots?: Record<Spot, [number, number]>
  /** the mistake most people make: only where a picture says it better than words */
  wrong?: Cut & {
    /** how it should be from the same side, where the mistake shows only from another one than in her photograph. Without it, that photograph is taken */
    like?: Cut
    /** the stretch whose pictures these are, where several make the same mistake */
    of?: string
  }
}
type Cut = Pick<Photo, 'v' | 'cut'>

const all = each((w) => shared(w.photos as Record<string, Photo>))
const file = (folder: string, id: string, part = '') => `${import.meta.env.BASE_URL}${her().folder}${folder}/${SAME[id] ?? id}${part}.webp?v=${all()[id]?.v ?? 0}`

/** the picture that explains the light, before the very first session */
export const LIGHT = 'jackknife'

/** Is there a picture of it? */
export const drawn = (id: string) => id in all()
/** Everything there is a picture of. */
export const everything = () => Object.keys(all())
export const boxOf = (id: string) => all()[id]?.box ?? [0.05, 0.12, 0.95, 0.735]
export const cutOf = (id: string) => all()[id]?.cut ?? [0, 0, 1, 1]
/** width over height of the picture without a ground */
export const shapeOf = (id: string) => { const [, , w, h] = cutOf(id); return w / (h * 1.5) }
export const spotsOf = (id: string) => all()[id]?.spots
export const metreOf = (id: string) => all()[id]?.m ?? 210
export const reachOf = (id: string) => all()[id]?.reach ?? 0
/** On her feet, or with a thing beside her that needs the floor: this one is never shown on a bed. */
const FLOOR = new Set(['body', 'widestand', 'jackknife', 'foldthrough', 'needle', 'standscorpion', 'standup', 'dropback', 'bridgeup', 'chestedge', 'chesthang', 'ploughbed'])
export const lies = (id: string) => !all()[id]?.whole && !FLOOR.has(id)
export const photoOf = (id: string) => file('stage', id)
export const mapsOf = (id: string) => file('stage', id, '-m')
export const cutFile = (id: string) => file('cut', id)
export const cutSmall = (id: string) => file('cut', id, '-s')
/** The mistake and how it should be: she alone in both, seen by the same camera, and where she is in its picture. */
export function wrongOf(id: string) {
  const x = all()[id]?.wrong, at = ({ cut, v }: Cut, part: string) => ({ cut, src: `${import.meta.env.BASE_URL}${her().folder}cut/${x?.of ?? SAME[id] ?? id}-${part}.webp?v=${v}` })
  return x && { ...at(x, 'w'), like: x.like ? at(x.like, 'r') : { cut: cutOf(id), src: cutFile(id) } }
}
/** What there is a photograph of the first one for, and none of her. */
export const lacksOf = (w: Woman) => as(WOMEN[0], everything).filter((id) => !as(w, () => drawn(id)))
/** Whom one can choose: nobody who would leave a page empty. */
export const offered = () => WOMEN.filter((w) => !lacksOf(w).length)
/** Her where one chooses her: standing, seen from the side. */
export const portraitOf = (w: Woman) => as(w, () => cutFile('body'))
/** The same exercise on the bed, where there is such a picture. */
export const pictureOf = (id: string, bed?: boolean, has = drawn) => (bed && has(`${id}_bed`) ? `${id}_bed` : id)
/** The same position with moving feet, where there is such a picture. */
export function feetOf(ex: Exercise, bed?: boolean, has = drawn): string | undefined {
  const id = ex.feet && pictureOf(ex.feet, bed, has)
  return id && has(id) ? id : undefined
}

/** The same position from above, where that shows what one cannot see from the side: cut out, so that she lies on any colour. `h`: its height for a width of one;
    then where her hips, knees and ankles are in it, as shares */
export type Above = { v: string; h: number } & Record<`${'hip' | 'knee' | 'ankle'}${'L' | 'R'}`, number[]>
export const aboveOf = (id: string): (Above & { src: string }) | undefined => {
  const a = (her().above as Record<string, Above>)[id]
  return a && { ...a, src: `${import.meta.env.BASE_URL}${her().folder}above/${id}.webp?v=${a.v}` }
}
/** what the stage needs for it, and what the pages with words show */
export const files = (id: string) => [photoOf(id), mapsOf(id), cutSmall(id), cutFile(id), ...(aboveOf(id) ? [aboveOf(id)!.src] : []), ...(wrongOf(id) ? [wrongOf(id)!.src, wrongOf(id)!.like.src] : [])].filter((u, i, a) => a.indexOf(u) === i)
