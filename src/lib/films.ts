import { plan } from '@/engine/plan'
import type { State } from '@/engine/types'
import { dayKey } from './day'
import { drawn, pictureOf } from '@/ui/photos'
import { filmed, filmFile, filmOf } from '@/stage/film'
import { her, isHers, WOMEN, type Woman } from '@/stage/women'
import { comes } from './update'

/* The films are the largest files of the app. They are fetched ahead like the pictures, but only for the coming session and the one after it, and only of her who was chosen. */

const STORE = 'flex-pictures'
/** films that stay on the phone although they are not next: they will come round again */
const KEEP = 40

/** What the coming session shows, then what the one after it shows. */
export function soon(s: State, now = new Date()): string[] {
  const after: State = { ...s, bed: undefined, log: [...s.log, { d: dayKey(now), s: plan(s, now).session.id, m: 1 }] }
  const items = [...plan(s, now).items.map((i) => pictureOf(i.ex.id, plan(s, now).place === 'bed', drawn)), ...plan(after, new Date(now.getTime() + 864e5)).items.map((i) => i.ex.id)]
  return [...new Set(items)].filter((id) => filmOf(id))
}

let running: Woman | undefined, then: State | undefined
export function fetchFilms(s: State) {
  if ((!filmed().length && WOMEN.length < 2) || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // somebody else was chosen meanwhile: what runs stops, and then it is her turn
  if (running) { then = running === her() ? undefined : s; return }
  const w = running = her()
  void (async () => {
    await navigator.serviceWorker.ready
    const store = await caches.open(STORE), full = (u: string) => new URL(u, location.href).href, films = (await store.keys()).map((r) => r.url).filter((u) => /\/stage\/[^/]+\.mp4/.test(u))
    if (her() !== w) return
    const want = soon(s).map((id) => full(filmFile(id))), current = new Set(filmed().map((id) => full(filmFile(id))))
    // old versions go at once, and the oldest of the others when there are too many. Those of somebody else stay until hers are there
    const old = films.filter((u) => !current.has(u) && isHers(u, w)), rest = films.filter((u) => current.has(u) && !want.includes(u)), others = films.filter((u) => !isHers(u, w))
    for (const u of [...old, ...rest.slice(0, Math.max(0, rest.length - KEEP))]) await store.delete(u)
    for (const u of want) {
      if (films.includes(u)) continue
      if (!navigator.onLine || comes() || her() !== w) return
      const r = await fetch(u, { priority: 'low' } as RequestInit)
      if (r.ok && !navigator.serviceWorker.controller) await store.put(u, r)
      else await r.arrayBuffer()
    }
    for (const u of others) if (her() === w) await store.delete(u)
  })().catch(() => { /* no storage, or no network: the still picture guides */ }).finally(() => { running = undefined; const s = then; then = undefined; if (s) fetchFilms(s) })
}
