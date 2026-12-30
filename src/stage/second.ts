import type { Who } from '@/engine/types'
import { WOMEN, type Woman } from './women'

/* Somebody else, only for the tests: the same pictures under another name, and what no real film has yet. */

export function second(): Woman {
  const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T, first = WOMEN[0], w: Woman = { ...copy(first), id: 'other' as Who, name: 'Other', folder: 'women/other/' }
  const films = w.films as Record<string, Record<string, unknown>>, photos = w.photos as Record<string, Record<string, unknown>>
  for (const f of Object.values(films)) f.v = 'b'
  Object.assign(films.frog, { pre: 90, preBox: [0.3, 0.1, 0.7, 0.73], steps: undefined })
  for (const p of Object.values(photos)) delete p.wrong
  photos.frog.wrong = { v: 'c', cut: [0.1, 0.4, 0.8, 0.3] }
  photos.split.wrong = { v: 'd', cut: [0.2, 0.2, 0.5, 0.4], like: { v: 'e', cut: [0.2, 0.25, 0.5, 0.35] }, of: 'splitmid' }
  return w
}
/** Every address once, and none that is empty. */
export const fetchable = (urls: string[]) => new Set(urls).size === urls.length && urls.every((u) => /\.(webp|mp3|mp4|m4a)(\?|$)/.test(u))
