import { comesOut, leaving, OUT, pressLeft, secondsOf, toGo, type Run } from '@/engine/run'
import type { PlayItem } from '@/engine/types'
import { mirrored } from '@/engine/view'
import { feetOf, pictureOf } from '@/ui/photos'
import { filmOf } from './film'
import { leave, ready, reps, rock, tour } from './score'
import type { Moment } from './studio'

/* What the room shows at every moment of a session: only the clock decides, so a paused clock is a still picture. */

/** seconds for one slow in and out before the hold, and how far out she goes */
const ROCK = 7.5, FAR = 0.42
/** "up a little, sink deeper": seconds, and how far */
const DIP = 6, LITTLE = 0.2

/** From … to in seconds: something is pressed there, or one stays up. */
export const pressesOf = (i: PlayItem): [number, number][] => i.ex.back ? i.beats.flatMap((b): [number, number][] => (b.sound === 'release' ? [[b.at - i.ex.stay!, b.at]] : [])) : i.beats.flatMap((b, k): [number, number][] => { const end = i.beats[k + 1]; return b.sound === 'press' && end ? [[b.at, end.at]] : [] })

/** the least glow there is once it has begun */
const EMBER = 0.12

export function momentOf(r: Run, bed: boolean, paused: boolean, film = filmOf): Moment {
  const { items, n } = r, item = items[n], m = pictureNow(r, bed, paused, film), all = secondsOf(items, 0)
  // the half circle is there all along: before the hold it is empty, and it stands still with the clock
  const ring = m.hold ? undefined : { t: r.phase === 'work' ? r.t : 0, all: item.seconds, parts: pressesOf(item), press: false }
  return { ...m, ring, sun: EMBER + (1 - EMBER) * Math.min(Math.max(1 - toGo(r) / Math.max(all, 1), 0), 1) }
}

/** The page of one stretch: how one gets there. Its clock begins when the page is there. */
export function tourOf(id: string, now = () => performance.now(), film = filmOf): () => Moment {
  let from: number | undefined
  return () => { const t = now(); from ??= t; return { id, mirror: false, film: tour(film(id), (t - from) / 1000).at } }
}

function pictureNow(r: Run, bed: boolean, paused: boolean, film: typeof filmOf): Moment {
  const item = r.items[r.n], prior = r.items[r.n - 1], { ex } = item, id = pictureOf(ex.id, bed), f = film(id), mirror = mirrored(item)
  if (r.phase === 'ready') {
    if (leaving(r)) { const was = pictureOf(prior.ex.id, bed); return { id: was, mirror: mirrored(prior), film: leave(film(was), r.t + OUT).at } }
    const again = prior?.ex.id === ex.id && !r.clear && !comesOut(r.items, r.n), a = ready(f, r.t, item.ready, again, !!ex.tempo)
    return { id, mirror: a.old ? mirrored(prior) : mirror, film: a.at, soon: 0, hint: !a.old }
  }
  const { t } = r, stands = paused || r.phase === 'ask' || r.lead > 0
  const hint = stands && r.phase !== 'ask' ? true : undefined, hold = stands ? undefined : { t, all: item.seconds, parts: pressesOf(item), press: !ex.back && pressLeft(r) !== undefined }
  if (ex.tempo) return { id, mirror, hold, hint, film: (ex.stay ? reps(f, t, ex.tempo, ex.stay) : rock(f, t, ex.tempo)).at }
  if (t < item.move) return item.feet ? { id: feetOf(ex, bed) ?? id, mirror, hold, hint } : { id, mirror, hold, hint, film: rock(f, t, item.move / Math.max(Math.round(item.move / ROCK), 1), FAR).at }
  const deeper = item.beats.findLast((b) => b.at <= t)
  if (deeper?.sound === 'deeper' && !ex.still && t < deeper.at + DIP) return { id, mirror, hold, hint, film: rock(f, t - deeper.at, DIP, LITTLE).at }
  return { id, mirror, hold, hint }
}
