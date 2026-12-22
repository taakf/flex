import versions from './versions.json'

/* The pictures of one exercise: sheets of frames (start to end), two sharp end pictures (warm and hot muscle) and a small one.
   All but the small one stand on black. */
export interface Figure { sheets: HTMLImageElement[]; warm: HTMLImageElement; hot: HTMLImageElement }

const COLS = 6
const cache = new Map<string, Promise<Figure>>()

/** fingerprint of the pictures and, after a dot, the number of sheets if there is more than one */
const version = (id: string) => (versions as Record<string, string>)[id] ?? '0'
const file = (id: string, part = '') => `${import.meta.env.BASE_URL}ex/${id}${part}.webp?v=${version(id)}`
const sheets = (id: string) => Array.from({ length: Number(version(id).split('.')[1] ?? 1) }, (_, i) => file(id, i ? `-${i + 1}` : ''))

/** Is there a picture of it? */
export const drawn = (id: string) => id in versions

export const small = (id: string) => file(id, '-s')
export const large = (id: string) => file(id, '-hot')
export const files = (id: string) => [...sheets(id), file(id, '-warm'), file(id, '-hot'), file(id, '-s')]

function image(src: string) {
  const im = new Image()
  im.decoding = 'async'
  im.src = src
  return im.decode().then(() => im)
}

export function loadFigure(id: string): Promise<Figure> {
  const hit = cache.get(id)
  if (hit) { cache.delete(id); cache.set(id, hit); return hit }
  const p = Promise.all([Promise.all(sheets(id).map(image)), image(file(id, '-warm')), image(file(id, '-hot'))])
    .then(([s, warm, hot]) => ({ sheets: s, warm, hot }))
  cache.set(id, p)
  p.catch(() => cache.delete(id))
  // keep only this one and the next in memory: each is large once unpacked
  while (cache.size > 2) cache.delete(cache.keys().next().value as string)
  return p
}

/** Draw the pose at t (0 = start, 1 = end), blending the two nearest frames so slow motion stays smooth. */
export function drawFrame(g: CanvasRenderingContext2D, sheet: HTMLImageElement[], t: number, size: number) {
  const w = sheet[0].naturalWidth / COLS
  const count = (s: HTMLImageElement) => Math.round(s.naturalHeight / w) * COLS
  const per = count(sheet[0])
  const frames = sheet.reduce((n, s) => n + count(s), 0)
  const x = Math.min(Math.max(t, 0), 1) * (frames - 1)
  const i = Math.floor(x)
  const mix = x - i
  const put = (n: number, alpha: number) => {
    const k = n % per
    g.globalAlpha = alpha
    g.drawImage(sheet[Math.floor(n / per)], (k % COLS) * w, Math.floor(k / COLS) * w, w, w, 0, 0, size, size)
  }
  g.fillStyle = '#000'
  g.fillRect(0, 0, size, size)
  put(i, 1)
  if (mix > 0.02 && i + 1 < frames) put(i + 1, mix)
  g.globalAlpha = 1
}