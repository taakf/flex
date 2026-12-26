import { comesOut, leaving, OUT, pressLeft, secondsOf, toGo, type Run } from '@/engine/run'
import type { PlayItem } from '@/engine/types'
import { mirrored } from '@/engine/view'
import { feetOf, pictureOf } from '@/ui/photos'
import { filmOf } from './film'
import { eased, flips, leave, ready, reps, rock, tour, type Act } from './score'
import type { Moment } from './studio'

/* What the room shows at every moment of a session: only the clock decides, so a paused clock is a still picture. */

/** seconds for one slow in and out before the hold, and how far out she goes */
const ROCK = 7.5, FAR = 0.42
/** "up a little, sink deeper": seconds, and how far */
const DIP = 6, LITTLE = 0.2

/** From … to in seconds: something is pressed there, or one stays up. */
export const pressesOf = (i: PlayItem): [number, number][] => i.ex.back ? i.beats.flatMap((b): [number, number][] => (b.sound === 'release' ? [[b.at - i.ex.stay!, b.at]] : [])) : i.beats.flatMap((b, k): [number, number][] => { const end = i.beats[k + 1]; return b.sound === 'press' && end ? [[b.at, end.at]] : [] })

/** where halfway is not the easier one: both hands stay on the knee */
const LESS: Record<string, number> = { lungereach: 0 }

/** the least glow there is once it has begun */
const EMBER = 0.12

export function momentOf(r: Run, bed: boolean, paused: boolean, film = filmOf): Moment {
  const { items, n } = r, item = items[n], m = pictureNow(r, bed, paused, film), all = secondsOf(items, 0)
  // the half circle is there all along: before the hold it is empty, and it stands still with the clock
  // and while one gets out of the old position that of the old one winds back
  const { old, ...shown } = m, was = old !== undefined && !r.clear ? items[n - 1] : undefined
  const ring = m.hold ? undefined : was ? { t: was.seconds * (1 - old!), all: was.seconds, parts: pressesOf(was), press: false } : { t: r.phase === 'work' ? r.t : 0, all: item.seconds, parts: pressesOf(item), press: false }
  return { ...shown, ring, sun: EMBER + (1 - EMBER) * Math.min(Math.max(1 - toGo(r) / Math.max(all, 1), 0), 1) }
}

/** The page of one stretch: how one gets there. Its clock begins when the page is there. */
export function tourOf(id: string, now = () => performance.now(), film = filmOf): () => Moment {
  let from: number | undefined
  return () => { const t = now(); from ??= t; return { id, mirror: false, film: tour(film(id), (t - from) / 1000).at } }
}

/** `old`: she still gets out of the position before this one, and how much of that is over. */
function pictureNow(r: Run, bed: boolean, paused: boolean, film: typeof filmOf): Moment & { old?: number } {
  const item = r.items[r.n], prior = r.items[r.n - 1], { ex } = item, id = pictureOf(ex.id, bed), f = film(id), mirror = mirrored(item)
  const far = (i: PlayItem, g: typeof f, a: Act): Act => (i.soft && !i.ex.tempo ? eased(g, a, LESS[i.ex.id]) : a)
  if (r.phase === 'ready') {
    if (leaving(r)) { const was = pictureOf(prior.ex.id, bed); return { id: was, mirror: mirrored(prior), old: (r.t + OUT) / OUT, film: far(prior, film(was), leave(film(was), r.t + OUT)).at } }
    const again = prior?.ex.id === ex.id && !r.clear && !comesOut(r.items, r.n), a = far(item, f, ready(f, r.t, item.ready, again, !!ex.tempo))
    return { id, mirror: a.old ? mirrored(prior) : mirror, film: a.at, soon: 0, hint: !a.old, ...(a.old ? { old: r.t / flips(f, item.ready) } : {}) }
  }
  const { t } = r, stands = paused || r.phase === 'ask' || r.lead > 0
  const hint = stands && r.phase !== 'ask' ? true : undefined, hold = stands ? undefined : { t, all: item.seconds, parts: pressesOf(item), press: !ex.back && pressLeft(r) !== undefined }
  if (ex.tempo) return { id, mirror, hold, hint, film: (ex.stay ? reps(f, t, ex.tempo, ex.stay) : rock(f, t, ex.tempo)).at }
  if (t < item.move) return item.feet ? { id: feetOf(ex, bed) ?? id, mirror, hold, hint } : { id, mirror, hold, hint, film: far(item, f, rock(f, t, item.move / Math.max(Math.round(item.move / ROCK), 1), FAR)).at }
  const deeper = item.beats.findLast((b) => b.at <= t)
  if (deeper?.sound === 'deeper' && !ex.still && t < deeper.at + DIP) return { id, mirror, hold, hint, film: far(item, f, rock(f, t - deeper.at, DIP, LITTLE)).at }
  return { id, mirror, hold, hint, ...(item.soft && f ? { film: far(item, f, {}).at } : {}) }
}
