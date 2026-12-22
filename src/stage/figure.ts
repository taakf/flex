import versions from './versions.json'

/* The pictures of one exercise: a sheet of frames (start to end), two sharp end pictures (warm and hot muscle) and a small one. */
export interface Figure { sheet: HTMLImageElement; warm: HTMLImageElement; hot: HTMLImageElement }

const COLS = 6
const cache = new Map<string, Promise<Figure>>()

const file = (id: string, kind: '' | '-warm' | '-hot' | '-s') =>
  `${import.meta.env.BASE_URL}ex/${id}${kind}.webp?v=${(versions as Record<string, string>)[id] ?? 0}`

/** Is there a picture of it? */
export const drawn = (id: string) => id in versions

export const small = (id: string) => file(id, '-s')
export const large = (id: string) => file(id, '-hot')
export const files = (id: string) => [file(id, ''), file(id, '-warm'), file(id, '-hot'), file(id, '-s')]

function image(src: string) {
  const im = new Image()
  im.decoding = 'async'
  im.src = src
  return im.decode().then(() => im)
}

export function loadFigure(id: string): Promise<Figure> {
  const hit = cache.get(id)
  if (hit) { cache.delete(id); cache.set(id, hit); return hit }
  const p = Promise.all([image(file(id, '')), image(file(id, '-warm')), image(file(id, '-hot'))])
    .then(([sheet, warm, hot]) => ({ sheet, warm, hot }))
  cache.set(id, p)
  p.catch(() => cache.delete(id))
  // keep only a few in memory: each one is large once unpacked
  while (cache.size > 3) cache.delete(cache.keys().next().value as string)
  return p
}

/** Draw the pose at t (0 = start, 1 = end), blending the two nearest frames so slow motion stays smooth. */
export function drawFrame(g: CanvasRenderingContext2D, sheet: HTMLImageElement, t: number, size: number) {
  const w = sheet.naturalWidth / COLS
  const frames = Math.round(sheet.naturalHeight / w) * COLS
  const x = Math.min(Math.max(t, 0), 1) * (frames - 1)
  const i = Math.floor(x)
  const mix = x - i
  g.clearRect(0, 0, size, size)
  const put = (n: number, alpha: number) => {
    g.globalAlpha = alpha
    g.drawImage(sheet, (n % COLS) * w, Math.floor(n / COLS) * w, w, w, 0, 0, size, size)
  }
  put(i, 1)
  if (mix > 0.02 && i + 1 < frames) put(i + 1, mix)
  g.globalAlpha = 1
}