import { nextSession, plan } from '@/engine/plan'
import type { State } from '@/engine/types'
import { dayKey } from './day'
import { drawn, pictureOf } from '@/stage/figure'
import { filmed, filmFile, filmOf } from '@/stage/film'
import { comes } from './update'

/* The films are the largest files of the app. They are fetched ahead like the pictures, but only for the coming session and the one after it. */

const STORE = 'flex-pictures'
/** films that stay on the phone although they are not next: they will come round again */
const KEEP = 40

/** What the coming session shows, then what the one after it shows. */
export function soon(s: State, now = new Date()): string[] {
  const after: State = { ...s, bed: undefined, log: [...s.log, { d: dayKey(now), s: nextSession(s).id, m: 1 }] }
  const items = [...plan(s, now).items.map((i) => pictureOf(i.ex.id, plan(s, now).place === 'bed', drawn)), ...plan(after, new Date(now.getTime() + 864e5)).items.map((i) => i.ex.id)]
  return [...new Set(items)].filter((id) => filmOf(id))
}

let running = false
export function fetchFilms(s: State) {
  if (running || !filmed.length || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
  running = true
  void (async () => {
    await navigator.serviceWorker.ready
    const store = await caches.open(STORE), full = (u: string) => new URL(u, location.href).href, films = (await store.keys()).map((r) => r.url).filter((u) => /\/film\/[^/]+\.mp4/.test(u))
    const want = soon(s).map((id) => full(filmFile(id))), current = new Set(filmed.map((id) => full(filmFile(id))))
    // old versions go at once, and the oldest of the others when there are too many
    const old = films.filter((u) => !current.has(u)), rest = films.filter((u) => current.has(u) && !want.includes(u))
    for (const u of [...old, ...rest.slice(0, Math.max(0, rest.length - KEEP))]) await store.delete(u)
    for (const u of want) {
      if (films.includes(u)) continue
      if (!navigator.onLine || comes()) return
      const r = await fetch(u, { priority: 'low' } as RequestInit)
      if (r.ok && !navigator.serviceWorker.controller) await store.put(u, r)
      else await r.arrayBuffer()
    }
  })().catch(() => { /* no storage, or no network: the still picture guides */ }).finally(() => { running = false })
}
