import { EX } from '@/engine/exercises'
import { ALSO, GOALS, TRACKS } from '@/engine/program'
import type { Exercise, Hurt, Muscle, Need, PlayItem, Session, Spot, State } from '@/engine/types'
import { depthName, depths, settled } from '@/engine/depth'
import { lastDay, levelOf, piecesOf, regrows, rungOf, settle, wayOf } from '@/engine/plan'
import { homeOf } from '@/engine/single'
import { NEEDS } from '@/engine/view'
import { daysBetween } from '@/lib/day'

/* The words of the pages, apart from the sentences of the exercises themselves. */

export const capital = (x: string) => x.replace(/^./, (c) => c.toUpperCase()), small = (x: string) => (x.startsWith('DeMarlo') ? x : x.replace(/^./, (c) => c.toLowerCase()))

export interface Row { key: string; slot: number; ex: Exercise; track: string; items: PlayItem[] }
/** One row for each exercise of the day, in its order. */
export function rowsOf(items: PlayItem[]): Row[] {
  const rows: Row[] = []
  for (const i of items) {
    const last = rows.at(-1)
    if (last?.slot === i.slot && last.ex.id === i.ex.id) last.items.push(i)
    else rows.push({ key: `${rows.length} ${i.ex.id}`, slot: i.slot, ex: i.ex, track: i.track, items: [i] })
  }
  return rows
}

const time = (s: number) => (s >= 60 && s % 60 === 0 ? `${s / 60} min` : s > 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s} s`)
/** "2 × 1 min a side": each round, or all of it together when they are not the same; "+ 45 s": once more for the stiffer side */
export function doseOf({ items, ex }: Pick<Row, 'items' | 'ex'>): string {
  const one = items.filter((i) => i.side !== 1 && !i.stiff).map((i) => i.seconds), same = one.length > 1 && one.every((s) => s === one[0]), more = items.find((i) => i.stiff)
  return `${same ? `${one.length} × ${time(one[0])}` : time(one.reduce((t, s) => t + s, 0))}${ex.sides ? ' a side' : ''}${more ? ` + ${time(more.seconds)}` : ''}`
}

/** The picture of a day: the split itself, or what comes in its place. */
export function coverOf(s: Session, items: PlayItem[]): Exercise | undefined {
  const help = GOALS.find((g) => g.way.includes(s.hero))?.help ?? []
  return [s.hero, ...help].map((t) => items.find((i) => i.track === t && !i.prep)?.ex).find(Boolean) ?? items[0]?.ex
}

/** What a session is called: after its split, as long as anything of it is left in there. */
export function nameOf(s: Session, items: PlayItem[]): string {
  const g = GOALS.find((x) => x.way.includes(s.hero)), mine = g ? [...g.way, ...g.help] : [s.hero]
  return !items.length || items.some((i) => mine.includes(i.track)) ? s.title : 'Gentle day'
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const MUSCLES: Record<Muscle, string> = {
  ham: 'Back of the thigh', hipflex: 'Front of the hip', quad: 'Front of the thigh', add: 'Inner thigh', hip: 'Outer hip', round: 'Whole back', instep: 'Top of the foot', calf: 'Calf',
  back: 'Low back', upback: 'Upper back', shoulder: 'Shoulders', chest: 'Chest', neck: 'Neck', side: 'Side', twist: 'Back, turning', wrist: 'Wrists', strong: 'Strength',
}
/** Where an exercise works most. */
export const muscleOf = (ex: Exercise) => MUSCLES[(Object.entries(ex.works) as [Muscle, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'ham']

/** What hurts, at the beginning of a sentence. */
export const PLACE: Record<Spot, string> = { sitbone: 'The spot under your butt', hip: 'Your hip', groin: 'Your inner thigh', knee: 'Your knee', back: 'Your back', neck: 'Your neck', shoulder: 'Your shoulder', wrist: 'Your wrist', foot: 'Your foot', thigh: 'The back of your thigh', quad: 'The front of your thigh', calf: 'Your calf' }
/** "Your knee rests for 7 days" on the day it began, then "rests 5 more days". */
export function restOf({ spot, from, until }: Hurt, today: string): string {
  const n = daysBetween(today, until)
  return `${PLACE[spot]} rests ${n <= 1 ? 'until tomorrow' : from === today ? `for ${n} days` : `${n} more days`}`
}
/** The sit bone needs two quiet weeks. */
export const SURE = 'One more quiet week, to be sure.'
export const QUIET = Object.fromEntries(Object.entries(PLACE).map(([k, x]) => [k, `Is ${small(x)} OK again?`])) as Record<Spot, string>

/** Where one stands on the way to a goal: the step, and how much of a split is left to the floor. Past flat there is only one step left, on which the height grows: then it is the height that is said. */
export function standOf(s: State, goal: string, brief = false): string {
  const [n, all] = wayOf(s, goal), now = settled(depths(s, goal)).at(-1), step = `Step ${Math.max(n, 1)} of ${all}`, high = TRACKS[goal]?.levels.at(-1)?.higher
  // several ladders side by side have no one step one is on
  if (GOALS.find((g) => g.id === goal)!.way.length > 1) { const done = piecesOf(s, goal).filter((x) => x === 'ok').length; return done ? `${done} of ${all} steps done` : `${all} steps` }
  if (n < all || !high) return now && !brief ? `${step} · ${depthName(now.cm)}` : step
  return now ? capital(depthName(now.cm)) : `${high.marks[rungOf(s, goal) - TRACKS[goal].levels.length + 1]} under each leg`
}

/** After a longer break: does it begin lower? Nothing when it was not that long. */
function lowerNow(then: State, today: string): boolean | undefined {
  // it is lowered when a session begins: this is how it will be then
  const s = settle(then, today), last = lastDay(s, today)
  return !s.back || !last || s.back <= last ? undefined : Object.values(s.tracks).some((t) => t.since === s.back && (t.best ?? 0) > t.lv)
}
/** The first day after a longer break: what has changed by itself. */
export function backOf(then: State, today: string): string | undefined {
  const lower = lowerNow(then, today)
  return lower === undefined ? undefined : `Welcome back: one easy round${lower ? ', a little lower' : ''}`
}
/** And how it goes on from there. */
export function backWhy(s: State, today: string, now: Date): string {
  const lower = lowerNow(s, today), short = regrows(s, now), one = 'After a longer break one round of everything is enough for the first day.'
  return `${one} ${lower && short ? 'You begin a little lower and with shorter holds, and get back up faster than the first time.' : lower ? 'You begin a little lower, and get back up faster than the first time.' : short ? 'The holds are shorter for a while, and grow again.' : 'From the next session on it goes on as before.'}`
}

const OWN = { machine: 'your split machine' }
/** "9 stretches, with a bed and towels", "8 stretches, with your split machine", "6 stretches in bed": what has to be fetched before one begins, each thing once */
export const countOf = (rows: Row[], needs: Need[] = [], bed = false) => {
  const things = [...new Set([...needs.map((n) => NEEDS[n].replace(/^(two )?folded |rolled /, '')), ...(bed ? [] : rows.flatMap((r) => (r.ex.kit ? [OWN[r.ex.kit]] : [])))])].filter((x, _, all) => !(x.startsWith('a towel') && all.includes('towels')))
  return `${rows.length} ${rows.length > 1 ? 'stretches' : 'stretch'}${bed ? ' in bed' : ''}${things.length ? `, with ${list(things)}` : ''}`
}

/** The ladder of a goal that one is on: the last one that has begun. */
export const trackOf = (s: State, goal: string) => { const { way } = GOALS.find((x) => x.id === goal)!; return way.findLast((k) => s.tracks[k] && (levelOf(s, k) || s.tracks[k].n)) ?? way[0] }

const EVERY = [...GOALS, ALSO]
/** Every exercise for the page with all of them, each once and next to its goal; at the end what serves none of them. */
export const CATALOGUE: { goal: string; ids: string[] }[] = (() => {
  const had = new Set<string>()
  return EVERY.map((g) => {
    const ids = [...g.way, ...g.help].flatMap((t) => [...TRACKS[t].levels.flatMap((l) => [l.ex, l.later, l.first, l.also?.ex, l.easy, l.rest, l.open, l.quiet?.ex, l.prep]), TRACKS[t].more]).filter((x): x is string => !!x && !!EX[x])
    return { goal: g.id, ids: ids.filter((x) => { if (had.has(x)) return false; had.add(x); return true }) }
  }).map((c, _, all) => {
    // and what only stands in for one of them: on the blocks, on the machine, without the wall
    const g = EVERY.find((x) => x.id === c.goal)!, mine = Object.keys(EX).filter((x) => { const t = homeOf(x)?.track; return !had.has(x) && !!t && [...g.way, ...g.help].includes(t) && all.find((y) => { const z = EVERY.find((k) => k.id === y.goal)!; return [...z.way, ...z.help].includes(t) }) === c })
    return { ...c, ids: [...c.ids, ...mine] }
  })
})()
