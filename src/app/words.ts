import { EX } from '@/engine/exercises'
import { GOALS, TRACKS } from '@/engine/program'
import type { Exercise, Hurt, Muscle, Need, PlayItem, Session, Spot, State } from '@/engine/types'
import { levelOf } from '@/engine/plan'
import { NEEDS } from '@/engine/view'
import { daysBetween } from '@/lib/day'

/* The words of the pages, apart from the sentences of the exercises themselves. */

export const capital = (x: string) => x.replace(/^./, (c) => c.toUpperCase()), small = (x: string) => x.replace(/^./, (c) => c.toLowerCase())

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
/** "2 × 1 min each side" */
export function doseOf({ items, ex }: Row): string {
  const sets = items.filter((i) => i.side !== 1).length
  return `${sets > 1 ? `${sets} × ` : ''}${time(items.at(-1)!.seconds)}${ex.sides ? ' a side' : ''}`
}

/** What stands large on the first page. In bed, or when something hurts, the split itself may be missing: then the title does not promise it. */
export const titleOf = (s: Session, items: PlayItem[]) => (items.some((i) => i.track === s.hero && !i.prep && !i.standIn) ? s.title : `For the ${small(s.title)}`)

/** The picture of a day: the split itself, or what comes in its place. */
export function coverOf(s: Session, items: PlayItem[]): Exercise | undefined {
  const help = GOALS.find((g) => g.way.includes(s.hero))?.help ?? []
  return [s.hero, ...help].map((t) => items.find((i) => i.track === t && !i.prep)?.ex).find(Boolean) ?? items[0]?.ex
}

const ALSO: Record<string, string> = { fold: 'hamstrings', lying: 'hamstrings', hipflex: 'hips', instep: 'feet', shoulders: 'shoulders', back: 'back', stand: 'back', frog: 'hips', straddle: 'inner thighs', lizard: 'hips', hips: 'legs behind you', knot: 'legs behind you', front: 'front split', middle: 'middle split' }
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
/** What else is in it, in a few words: "With hips, feet and back". On the day of the middle split nobody has to be told about the inner thighs. */
export function alsoOf(s: Session, items: PlayItem[]): string {
  const words = [...new Set(items.filter((i) => i.track !== s.hero && !i.prep).map((i) => ALSO[i.track]))].filter((w) => w && !(s.hero === 'middle' && w === 'inner thighs')).slice(0, 3)
  return words.length ? `With ${list(words)}` : ''
}

const MUSCLES: Record<Muscle, string> = {
  ham: 'Back of the thigh', hipflex: 'Front of the hip', quad: 'Front of the thigh', add: 'Inner thigh', hip: 'Outer hip', round: 'Whole back', instep: 'Top of the foot', calf: 'Calf',
  back: 'Low back', upback: 'Upper back', shoulder: 'Shoulders', chest: 'Chest', neck: 'Neck', side: 'Side', twist: 'Back, turning', wrist: 'Wrists', strong: 'Strength',
}
/** Where an exercise works most. */
export const muscleOf = (ex: Exercise) => MUSCLES[(Object.entries(ex.works) as [Muscle, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'ham']

/** What hurts, at the beginning of a sentence. */
export const PLACE: Record<Spot, string> = { sitbone: 'The spot under your butt', hip: 'Your hip', groin: 'Your inner thigh', knee: 'Your knee', back: 'Your low back', neck: 'Your neck', shoulder: 'Your shoulder', wrist: 'Your wrist', foot: 'Your foot' }
/** "Your knee rests for 7 days" on the day it began, then "rests 5 more days". */
export function restOf({ spot, from, until }: Hurt, today: string): string {
  const n = daysBetween(today, until)
  return `${PLACE[spot]} rests ${n <= 1 ? 'until tomorrow' : from === today ? `for ${n} days` : `${n} more days`}`
}
export const QUIET = Object.fromEntries(Object.entries(PLACE).map(([k, x]) => [k, `Is ${small(x)} OK again?`])) as Record<Spot, string>

/** "You need a wall and a folded blanket." */
export const needLine = (needs: Need[]) => `You need ${list(needs.map((n) => NEEDS[n]))}.`

/** The ladder of a goal that one is on: the last one that has begun. */
export const trackOf = (s: State, goal: string) => { const { way } = GOALS.find((x) => x.id === goal)!; return way.findLast((k) => s.tracks[k] && (levelOf(s, k) || s.tracks[k].n)) ?? way[0] }

/** Every exercise for the page with all of them, each once and next to its goal. */
export const CATALOGUE: { goal: string; ids: string[] }[] = (() => {
  const had = new Set<string>()
  return GOALS.map((g) => {
    const ids = [...g.way, ...g.help].flatMap((t) => TRACKS[t].levels.flatMap((l) => [l.ex, l.first, l.rest, l.last, l.prep])).filter((x): x is string => !!x && !!EX[x])
    return { goal: g.id, ids: ids.filter((x) => { if (had.has(x)) return false; had.add(x); return true }) }
  })
})()
