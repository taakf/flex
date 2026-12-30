import { comesOut, leaving, OUT, pressLeft, type Run } from '@/engine/run'
import type { PlayItem } from '@/engine/types'
import { mirrored } from '@/engine/view'
import { feetOf, pictureOf } from '@/ui/photos'
import { filmOf } from './film'
import { eased, leave, LOOKED, onFrom, onlyStep, ready, reps, rock, tour, type Act } from './score'
import type { Moment } from './stage'

/* What the stage shows at every moment of a session: only the clock decides, so a paused clock is a still picture. */

/** seconds for one slow in and out before the hold, and how far out she goes */
const ROCK = 7.5, FAR = 0.42
/** "up a little, sink deeper": seconds, and how far */
const DIP = 6, LITTLE = 0.2

/** From … to in seconds: something is pressed there, or one stays up. */
export const pressesOf = (i: PlayItem): [number, number][] => i.ex.back ? i.beats.flatMap((b): [number, number][] => (b.sound === 'release' ? [[b.at - i.ex.stay!, b.at]] : [])) : i.beats.flatMap((b, k): [number, number][] => { const end = i.beats[k + 1]; return b.sound === 'press' && end ? [[b.at, end.at]] : [] })

/** where halfway is not the easier one: both hands stay on the knee */
const LESS: Record<string, number> = { lungelong: 0 }

/** The page of one stretch: how one gets there. Its clock begins when the page is there. */
export function tourOf(id: string, now = () => performance.now(), film = filmOf): () => Moment {
  let from: number | undefined
  return () => { const t = now(); from ??= t; const a = tour(film(id), (t - from) / 1000); return { id, mirror: false, film: a.at, soon: a.next } }
}

/** How it is done, step by step: all of the way, over and over. A tap on a step shows only that one, and there she stays; one more tap on it, and she goes on from there.
    `says`: which step is seen now, and whether she stays at it. */
export function walkOf(id: string, mirror: boolean, says: (step: number | undefined, stays: boolean) => void, now = () => performance.now(), film = filmOf) {
  let from: number | undefined, is: { k: number; on: boolean } | undefined, leap = 0, said = ''
  return {
    run(): Moment {
      const t = now(), f = film(id)
      from ??= t
      if (!f) return { id, mirror }
      let a: Act & { over?: boolean } = !is ? tour(f, (t - from) / 1000) : is.on ? onFrom(f, is.k, (t - from) / 1000) : onlyStep(f, is.k, (t - from) / 1000)
      // back to the beginning: the position has just been looked at
      if (a.over) { is = undefined; from = t - LOOKED * 1000; a = tour(f, LOOKED) }
      const step = a.goal ? undefined : a.step, stays = !!is && !is.on, news = `${step} ${stays}`
      if (news !== said) { said = news; says(step, stays) }
      return { id, mirror, film: a.at, soon: a.next, leap }
    },
    tap(k: number) { is = { k, on: !!is && !is.on && is.k === k }; leap++; from = now() },
  }
}

export function momentOf(r: Run, bed: boolean, paused: boolean, film = filmOf): Moment {
  const item = r.items[r.n], prior = r.items[r.n - 1], { ex } = item, id = pictureOf(ex.id, bed), f = film(id), mirror = mirrored(item)
  const far = (i: PlayItem, g: typeof f, a: Act): Act => (i.soft && !i.ex.tempo ? eased(g, a, LESS[i.ex.id]) : a)
  if (r.phase === 'ready') {
    if (leaving(r)) { const was = pictureOf(prior.ex.id, bed); return { id: was, mirror: mirrored(prior), n: r.n - 1, film: far(prior, film(was), leave(film(was), r.t + OUT)).at } }
    const same = prior?.ex.id === ex.id, again = same && !r.clear && !comesOut(r.items, r.n), a = far(item, f, ready(f, r.t, item.ready, again, !!ex.tempo, !same))
    return { id, mirror: a.old ? mirrored(prior) : mirror, n: r.n, film: a.at, soon: a.next ?? 0 }
  }
  const { t } = r, hold = !paused && r.phase !== 'ask' && r.lead <= 0 || undefined, press = hold && !ex.back && pressLeft(r) !== undefined || undefined
  if (ex.tempo) { const a = ex.stay ? reps(f, t, ex.tempo, ex.stay) : rock(f, t, ex.tempo); return { id, mirror, n: r.n, hold, film: a.at, soon: a.next } }
  if (t < item.move) return item.feet ? { id: feetOf(ex, bed) ?? id, mirror, n: r.n, hold } : { id, mirror, n: r.n, hold, film: far(item, f, rock(f, t, item.move / Math.max(Math.round(item.move / ROCK), 1), FAR)).at }
  const deeper = item.beats.findLast((b) => b.at <= t)
  if (deeper?.sound === 'deeper' && !ex.still && t < deeper.at + DIP) return { id, mirror, n: r.n, hold, film: far(item, f, rock(f, t - deeper.at, DIP, LITTLE)).at }
  return { id, mirror, n: r.n, hold, press, ...(item.soft && f ? { film: far(item, f, {}).at } : {}) }
}
