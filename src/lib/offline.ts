import { EX } from '@/engine/exercises'
import { levelOf, plan, trains } from '@/engine/plan'
import { SESSIONS, TRACKS } from '@/engine/program'
import type { State } from '@/engine/types'
import { drawn, files } from '@/stage/figure'

/* The gym may have no signal: fetch the pictures of the coming sessions ahead of time.
   The service worker also keeps every picture that was shown once. */

function needed(s: State): string[] {
  const ids = new Set<string>()
  const now = plan(s)
  for (const i of now.items) ids.add(i.ex.id)
  for (const x of SESSIONS) for (const slot of x.slots) for (const t of slot.tracks) {
    const lv = levelOf(s, t)
    // of a ladder that joins later only its first picture
    for (const l of trains(s, t) ? [lv, lv - 1, lv + 1, Math.min(lv, TRACKS[t].cold ?? lv)] : [0]) {
      const level = TRACKS[t].levels[l]
      if (!level) continue
      // "-" means: left out in bed
      for (const id of [level.ex, level.first, level.prep, level.rest, EX[level.ex].bed, EX[level.ex].am]) if (id && EX[id]) ids.add(id)
    }
  }
  ids.add('rest')
  return [...ids].filter(drawn)
}

let running = false

export function warmUp(s: State) {
  if (running || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
  running = true
  void (async () => {
    await navigator.serviceWorker.ready
    const store = await caches.open('flex-pictures')
    const full = (url: string) => new URL(url, location.href).href
    const have = new Set((await store.keys()).map((r) => r.url))
    // pictures that were redrawn since: the old ones are not needed any more
    const current = new Set([...Object.keys(EX), 'rest'].flatMap(files).map(full))
    // only what is missing: asking for everything again after each session would cost battery
    for (const id of needed(s)) for (const url of files(id)) {
      if (have.has(full(url))) continue
      if (!navigator.onLine) return
      try {
        const r = await fetch(url, { priority: 'low' } as RequestInit)
        // on the very first visit the service worker may not be in charge yet, so the page stores them itself
        if (r.ok && !navigator.serviceWorker.controller) await store.put(url, r)
        else await r.arrayBuffer()
      } catch { return }
    }
    for (const url of have) if (!current.has(url)) await store.delete(url)
  })().catch(() => { /* no storage in private mode */ }).finally(() => { running = false })
}