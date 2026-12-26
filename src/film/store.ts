import type { Parts } from './order'
import { readTape, type Tape } from './tape'

/* The files of a film, on the phone. They are kept here, not by the service worker, so the player works offline wherever it is used. */

export interface Film extends Parts {
  id: string
  /** fingerprint: a new film gets a new address */
  v: string
  /** width and height of the picture, and of the strip with her shadow and the working muscle */
  size: number[]
  strip: number[]
  /** the working muscle is in the film */
  glow: boolean
  /** where she is: left, top, width, height as shares of the picture. In the position, and on the whole way */
  body: number[]
  go: number[]
}

const STORE = 'flex-films'
const address = (f: Film, end: string) => `${import.meta.env.BASE_URL}film/${f.id}${end}?v=${f.v}`
const files = (f: Film) => ['-mat.webp', '-start.webp', '-still.webp', ...(f.glow ? ['-lit.webp'] : []), '.mp4'].map((e) => address(f, e))
/** one small picture for lists: she without the mat */
export const small = (f: Film) => address(f, '-small.webp')

const store = () => (typeof caches === 'undefined' ? Promise.resolve(undefined) : caches.open(STORE).catch(() => undefined))

async function get(url: string): Promise<Response> {
  const s = await store(), full = new URL(url, location.href).href, hit = await s?.match(full)
  if (hit) return hit
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  // the whole file first: half an answer is never stored
  const body = await r.blob(), type = { 'content-type': r.headers.get('content-type') ?? '' }
  await s?.put(full, new Response(body, { headers: type })).catch(() => { /* storage full: play it anyway */ })
  return new Response(body, { headers: type })
}

/** Fetch these films ahead, the first one first. Then older versions of them go, and of all other films only the `keep` newest ones stay.
    Resolves when all are there. */
export async function keepFilms(films: Film[], keep = 12) {
  for (const f of films) for (const url of files(f)) await get(url)
  const s = await store(), want = new Set(films.flatMap(files).map((u) => new URL(u, location.href).href))
  const others = ((await s?.keys()) ?? []).map((r) => r.url).filter((u) => !want.has(u)), film = (u: string) => u.replace(/(-mat|-start|-still|-lit)?\.\w+\?/, '?'), names = [...new Set(others.map(film))]
  const old = names.filter((n) => films.some((f) => n.includes(`/film/${f.id}?`))), rest = names.filter((n) => !old.includes(n)), gone = new Set([...old, ...rest.slice(0, Math.max(0, rest.length - keep))])
  for (const u of others) if (gone.has(film(u))) await s?.delete(u)
}

export interface Reels { mat: string; start: string; still: string; lit?: string }
/** Two at most stay unpacked: the one on the page and the next. */
const pictures = new Map<string, Promise<Reels>>(), tapes = new Map<string, Promise<Tape>>()
function once<T>(all: Map<string, Promise<T>>, f: Film, make: () => Promise<T>, leave?: (x: T) => void): Promise<T> {
  const key = f.id + f.v, hit = all.get(key)
  if (hit) { all.delete(key); all.set(key, hit); return hit }
  const p = make()
  all.set(key, p)
  p.catch(() => all.delete(key))
  while (all.size > 3) { const [k, old] = all.entries().next().value!; all.delete(k); if (leave) void old.then(leave, () => {}) }
  return p
}
const blob = async (url: string) => URL.createObjectURL(await (await get(url)).blob())
export const loadPictures = (f: Film) => once(pictures, f, async () => {
  const [mat, start, still, lit] = await Promise.all([blob(address(f, '-mat.webp')), blob(address(f, '-start.webp')), blob(address(f, '-still.webp')), f.glow ? blob(address(f, '-lit.webp')) : undefined])
  return { mat, start, still, lit }
}, (r) => { for (const u of [r.mat, r.start, r.still, r.lit]) if (u) setTimeout(() => URL.revokeObjectURL(u), 5000) })
export const loadTape = (f: Film) => once(tapes, f, async () => readTape(await (await get(address(f, '.mp4'))).arrayBuffer()))
