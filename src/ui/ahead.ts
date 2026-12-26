import { drawn, heatOf, large } from './photos'

const kept = new Map<string, HTMLImageElement>()
/** Have the next pictures ready before they are called. */
export function ahead(ids: string[]) {
  for (const src of ids.filter(drawn).flatMap((id) => [large(id), heatOf(id) ?? '']).filter(Boolean)) {
    if (kept.has(src)) continue
    const i = new Image()
    i.src = src
    kept.set(src, i)
    if (kept.size > 12) kept.delete(kept.keys().next().value!)
  }
}

/** 75 → 1:15 */
export const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
