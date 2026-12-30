import { EX } from '@/engine/exercises'
import { levelOf, plan, trains } from '@/engine/plan'
import { INSTEAD } from '@/engine/hurt'
import { SESSIONS, TRACKS } from '@/engine/program'
import type { Kit, State } from '@/engine/types'
import { cutFile, cutSmall, drawn, everything, feetOf, files, offered, pictureOf, portraitOf } from '@/ui/photos'
import { as, her, type Woman } from '@/stage/women'
import { GOALS } from '@/engine/program'
import { clipsFor, everyClip } from './clips'
import { comes } from './update'

/* There may be no signal: fetch the pictures of the coming sessions ahead of time.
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
        if (level) for (const id of [level.ex, level.first, level.also?.ex, level.easy, level.later, level.open, level.quiet?.ex, level.prep, level.rest]) if (id) ids.add(id)
      }
    }
    for (const b of x.bed) ids.add(pictureOf(b.ex ?? TRACKS[b.track].levels[Math.min(levelOf(s, b.track), b.most ?? 99)].ex, true, there))
  }
  // and what may come in their place: not here, early in the morning, at home, when something hurts
  for (const id of [...ids]) for (const x of !EX[id] ? [] : [EX[id].without, EX[id].am, ...Object.entries(EX[id].home ?? {}).filter(([k]) => s.kit.includes(k as Kit)).map(([, v]) => v)]) if (x && EX[x]) ids.add(x)
  for (const id of [...ids]) for (const x of Object.values(INSTEAD)) if (x[id]) ids.add(x[id])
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
  return [...new Set([...ids.filter((id) => now.has(id)).flatMap(files), ...heard([...now]), ...faces(), ...everything().map(cutSmall), ...GOALS.map((g) => g.picture).filter((id) => there(id)).map(cutFile), ...ids.flatMap(files), ...heard(ids)])]
}

/** Everybody one can choose: also without a network one sees between whom. */
const faces = () => { const all = offered(); return all.length > 1 ? all.map(portraitOf) : [] }

const full = (url: string) => new URL(url, location.href).href
/** Can she be shown now? What the coming days need is on the phone, or it can be fetched: one picture is asked for, because a phone often only believes that it has a network. */
export async function within(w: Woman, s: State): Promise<boolean> {
  const c = await globalThis.caches?.open('flex-pictures').catch(() => undefined), have = new Set((await c?.keys())?.map((r) => r.url)), lacks = as(w, () => wanted({ ...s, voice: undefined })).find((u) => !have.has(full(u)))
  if (!lacks) return true
  if (navigator.onLine === false) return false
  try { return (await fetch(lacks, { signal: AbortSignal.timeout(8000) })).ok } catch { return false }
}

let running: Woman | undefined, then: State | undefined

export function warmUp(s: State) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // somebody else was chosen meanwhile: what runs stops, and then it is her turn
  if (running) { then = running === her() ? undefined : s; return }
  const w = running = her()
  void (async () => {
    await navigator.serviceWorker.ready
    const store = await caches.open('flex-pictures')
    const have = new Set((await store.keys()).map((r) => r.url))
    if (her() !== w) return
    // pictures that were redrawn since: the old ones are not needed any more
    const current = new Set([...everything().flatMap(files), ...faces(), ...everyClip()].map(full))
    // only what is missing: asking for everything again after each session would cost battery
    for (const url of wanted(s)) {
      if (have.has(full(url))) continue
      if (!navigator.onLine || comes() || her() !== w) return
      try {
        const r = await fetch(url, { priority: 'low' } as RequestInit)
        // on the very first visit the service worker may not be in charge yet, so the page stores them itself
        if (r.ok && !navigator.serviceWorker.controller) await store.put(url, r)
        else await r.arrayBuffer()
      } catch { return }
    }
    // what is not needed any more goes only now: also all of somebody else
    for (const url of have) if (her() === w && !current.has(url) && !/\/stage\/[^/]+\.mp4/.test(url)) await store.delete(url)
  })().catch(() => { /* no storage in private mode */ }).finally(() => { running = undefined; const s = then; then = undefined; if (s) warmUp(s) })
}