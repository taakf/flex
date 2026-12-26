import figures from './figures.json'
import { between } from './between'
import { all as films, loadTape, matFile } from './film'

/* The pictures of one exercise, all see-through: sheets of frames (start to end), a map of where everything goes from one frame to the next,
   the sharp end picture with the working muscle lit (hot), only that muscle unlit to lay over it (warm), and a small picture.
   They are cut to what the whole movement needs; `box` says where that cut lies in the square picture. */

export interface Meta {
  /** fingerprint: a redrawn picture gets a new address */
  v: string
  /** frames, columns of a sheet, frames of a full sheet */
  n: number
  /** how many were drawn: the kept ones are spread evenly over them */
  of?: number
  cols: number
  per: number
  /** the move map: width and height of its cells, columns, and the longest way to the right and down as shares of the cut */
  move?: number[]
  /** how far she goes to the side and up while she breathes in, as shares of the cut; the way of every place is the last cell of the move map */
  air?: number[]
  /** left, top, width, height as shares of the square: the cut, her alone in the end position, and her alone on the whole way */
  box: number[]
  body: number[]
  go?: number[]
  /** the second picture, the position seen from another side: left, top, width, height of its cut */
  b?: number[]
  /** the upper edge of everything in the end picture, in even columns from left to right */
  sky?: number[]
  /** the same over the whole movement */
  skies?: number[]
  /** places on her, from the start to the end: joint → [x, y][] as shares of the square */
  p?: Record<string, number[][]>
}
export interface Figure { meta: Meta; sheets: HTMLImageElement[]; move?: HTMLImageElement; warm: HTMLImageElement; hot: HTMLImageElement }

// a film takes the place of the drawn sheets; the places on her stay, until the film has its own
const drawnOnes = figures as unknown as Record<string, Meta>
const all: Record<string, Meta> = { ...drawnOnes, ...Object.fromEntries(Object.entries(films).map(([id, f]) => [id, { ...f, p: f.p ?? drawnOnes[id]?.p }])) }
const cache = new Map<string, Promise<Figure>>()

const file = (id: string, part = '') => `${import.meta.env.BASE_URL}ex/${id}${part}.webp?v=${all[id]?.v ?? 0}`
const sheets = (id: string) => films[id] ? [] : Array.from({ length: Math.ceil((all[id]?.n ?? 1) / (all[id]?.per ?? 1)) }, (_, i) => file(id, i ? `-${i + 1}` : ''))

/** Is there a picture of it? */
export const drawn = (id: string) => id in all
/** Everything that is drawn. */
export const everything = Object.keys(all)
/** The same exercise on a mattress, for the evenings in bed, where there is such a picture. */
export const pictureOf = (id: string, bed?: boolean, has = drawn) => (bed && has(`${id}_bed`) ? `${id}_bed` : id)
/** Her pictures while only the feet move, if they are drawn. On a mattress only those on a mattress: the bed must not turn into a floor. */
export function feetOf(ex: { id: string; feet?: string }, bed?: boolean, has = drawn): string | undefined {
  if (!ex.feet) return undefined
  const id = bed && has(`${ex.id}_bed`) ? `${ex.feet}_bed` : ex.feet
  return has(id) ? id : undefined
}
export const metaOf = (id: string): Meta | undefined => all[id]

export const small = (id: string) => file(id, '-s')
export const large = (id: string) => file(id, '-hot')
/** The position from another side, where it is drawn. */
export const around = (id: string) => (all[id]?.b ? file(id, '-b') : undefined)
/** The film itself is fetched apart from the pictures: it is large, so only those of the next sessions. */
const mat = (id: string) => (films[id] ? [matFile(id)] : [])
const maps = (id: string) => (all[id]?.move ? [file(id, '-move')] : [])
export const files = (id: string) => [...sheets(id), ...maps(id), ...mat(id), file(id, '-warm'), file(id, '-hot'), file(id, '-s'), ...(all[id]?.b ? [file(id, '-b')] : [])]

/** A place on her at t (0 = start, 1 = end), as shares of the square picture. */
export function placeAt(id: string, joint: string, t: number): [number, number] | undefined {
  const way = all[id]?.p?.[joint]
  if (!way?.length) return
  const x = Math.min(Math.max(t, 0), 1) * (way.length - 1)
  const i = Math.min(Math.floor(x), way.length - 2)
  if (i < 0) return [way[0][0], way[0][1]]
  const k = x - i
  return [way[i][0] + (way[i + 1][0] - way[i][0]) * k, way[i][1] + (way[i + 1][1] - way[i][1]) * k]
}

function image(src: string) {
  const im = new Image()
  im.decoding = 'async'
  im.src = src
  return im.decode().then(() => im)
}

export function loadFigure(id: string): Promise<Figure> {
  const hit = cache.get(id)
  if (hit) { cache.delete(id); cache.set(id, hit); return hit }
  if (films[id]) void loadTape(id).catch(() => {})
  const p = Promise.all([Promise.all(sheets(id).map(image)), image(file(id, '-warm')), image(file(id, '-hot')), ...maps(id).map(image)])
    .then(([s, warm, hot, move]) => ({ meta: all[id], sheets: s, move, warm, hot }))
  cache.set(id, p)
  p.catch(() => cache.delete(id))
  // keep only this one and the next in memory: each is large once unpacked
  while (cache.size > 2) cache.delete(cache.keys().next().value as string)
  return p
}

/** Size of one frame: the canvas gets exactly this, the phone enlarges it. */
export const cell = (f: Figure): [number, number] => {
  const w = f.sheets[0].naturalWidth / f.meta.cols
  return [w, f.sheets[0].naturalHeight / Math.ceil(Math.min(f.meta.n, f.meta.per) / f.meta.cols)]
}

/** Which kept frame comes before t (0 = start, 1 = end), and how far it is from there to the next one. */
export function framesAt({ n, of = n }: Pick<Meta, 'n' | 'of'>, t: number): [number, number] {
  if (n < 2) return [0, 0]
  const x = Math.min(Math.max(t, 0), 1) * (of - 1), at = (k: number) => Math.floor((k * (of - 1)) / (n - 1) + 0.5)
  let i = Math.min(Math.floor((x * (n - 1)) / (of - 1)), n - 2)
  while (i > 0 && at(i) > x) i--
  while (i < n - 2 && at(i + 1) <= x) i++
  return [i, Math.min(Math.max((x - at(i)) / (at(i + 1) - at(i)), 0), 1)]
}

/** Draw the pose at t (0 = start, 1 = end). Says whether a pose between two frames was moved there or only faded. */
export function drawFrame(g: CanvasRenderingContext2D, f: Figure, t: number, w: number, h: number): 'move' | 'fade' | undefined {
  const { cols, per } = f.meta, [i, mix] = framesAt(f.meta, t)
  const put = (p: CanvasRenderingContext2D, k: number) => {
    const c = k % per
    p.drawImage(f.sheets[Math.floor(k / per)], (c % cols) * w, Math.floor(c / cols) * h, w, h, 0, 0, w, h)
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'copy'
  if (mix < 0.02 || mix > 0.98) { put(g, mix < 0.5 ? i : i + 1); return undefined }
  const moved = between(f, i, mix, w, h, put)
  if (moved) { g.drawImage(moved, 0, 0); return 'move' }
  // added, not laid over each other: what is see-through in one of them stays half see-through
  g.globalAlpha = 1 - mix
  put(g, i)
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha = mix
  put(g, i + 1)
  return 'fade'
}
