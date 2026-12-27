import { EX } from '@/engine/exercises'
import { levelOf, plan, trains } from '@/engine/plan'
import { INSTEAD } from '@/engine/hurt'
import { SESSIONS, TRACKS } from '@/engine/program'
import type { Kit, State } from '@/engine/types'
import { drawn, everything, feetOf, files, large, pictureOf, small } from '@/ui/photos'
import { GOALS } from '@/engine/program'
import { clipsFor, everyClip } from './clips'
import { comes } from './update'

/* The gym may have no signal: fetch the pictures of the coming sessions ahead of time.
   The service worker also keeps every picture that was shown once. */

export function needed(s: State, there = drawn): string[] {
  const ids = new Set<string>()
  // today first
  for (const i of plan(s).items) ids.add(i.ex.id)
  for (const x of SESSIONS) {
    for (const slot of x.slots) {
      // what serves no goal only for somebody who has added it
      if (TRACKS[slot.track].extra && !s.tracks[slot.track]) continue
      const lv = levelOf(s, slot.track)
      if (TRACKS[slot.track].more) ids.add(TRACKS[slot.track].more!)
      // of a ladder that joins later only its first picture
      for (const l of trains(s, slot.track) ? [lv, lv - 1, lv + 1, Math.min(lv, TRACKS[slot.track].cold ?? lv)] : [0]) {
        const level = TRACKS[slot.track].levels[l]
        if (level) for (const id of [level.ex, level.first, level.also?.ex, level.open, level.quiet?.ex, level.prep, level.rest]) if (id) ids.add(id)
      }
    }
    for (const b of x.bed) ids.add(pictureOf(b.ex ?? TRACKS[b.track].levels[Math.min(levelOf(s, b.track), b.most ?? 99)].ex, true, there))
  }
  // and what may come in their place: not here, early in the morning, at home, when something hurts
  for (const id of [...ids]) for (const x of !EX[id] ? [] : [EX[id].without, EX[id].am, ...Object.entries(EX[id].home ?? {}).filter(([k]) => s.kit.includes(k as Kit)).map(([, v]) => v)]) if (x && EX[x]) ids.add(x)
  for (const id of [...ids]) for (const x of Object.values(INSTEAD)) if (x[id]) ids.add(x[id])
  // the picture of the question about the blocks, as long as it may still come
  if (!s.told.includes('blocks') && !s.kit.includes('blocks')) ids.add('splitblocks')
  // the same position with moving feet
  for (const id of [...ids]) { const ex = EX[id.replace('_bed', '')], feet = ex && feetOf(ex, id.endsWith('_bed'), there); if (feet) ids.add(feet) }
  return [...ids].filter((id) => there(id))
}

/** The files in the order they are fetched: today, then the small pictures of everything and the large ones of the goals (the lists work without internet, too),
    and last the coming days. */
export function wanted(s: State, there = drawn): string[] {
  const ids = needed(s), now = new Set(plan(s).items.flatMap((i) => [i.ex.id, i.ex.feet ?? '']))
  // the voice only for those who listen to it: today first here, too
  const heard = (xs: string[]) => (s.voice ? clipsFor(xs.flatMap((id) => EX[id.replace('_bed', '')] ?? [])) : [])
  return [...new Set([...ids.filter((id) => now.has(id)).flatMap(files), ...heard([...now]), ...everything.map(small), ...GOALS.map((g) => g.picture).filter((id) => there(id)).map(large), ...ids.flatMap(files), ...heard(ids)])]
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
    const current = new Set([...everything.flatMap(files), ...everyClip()].map(full))
    // only what is missing: asking for everything again after each session would cost battery
    for (const url of wanted(s)) {
      if (have.has(full(url))) continue
      if (!navigator.onLine || comes()) return
      try {
        const r = await fetch(url, { priority: 'low' } as RequestInit)
        // on the very first visit the service worker may not be in charge yet, so the page stores them itself
        if (r.ok && !navigator.serviceWorker.controller) await store.put(url, r)
        else await r.arrayBuffer()
      } catch { return }
    }
    for (const url of have) if (!current.has(url) && !url.includes('/film/')) await store.delete(url)
  })().catch(() => { /* no storage in private mode */ }).finally(() => { running = false })
}