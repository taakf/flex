import { addDays, daysBetween } from '@/lib/day'
import { TRACKS } from './program'
import type { Goal, PlayItem, State } from './types'

/* Photos of oneself, then and now: when one is due, in which hold it is taken, and what can be measured on it. The pictures themselves stay on the
   phone (lib/album.ts). There is no day for them: a split is photographed in the last hold of a normal session, and that costs no second of it. */

export type Pose = 'frontleft' | 'frontright' | 'middle' | 'round' | 'point' | 'flex' | 'arch'
export type Foot = 'left' | 'right'
/** three places on a picture, as shares of its width and height */
export type Marks = [[number, number], [number, number], [number, number]]

export interface PoseInfo {
  goal: Goal
  name: string
  /** where the phone stands, and what to do for the picture */
  where: string
  far: string
  act: string
  /** what the three dots lie on, and where they lie before somebody has moved them */
  dots?: string
  marks?: Marks
  /** what the number means */
  means?: string
}

const SIDE = 'Your side to the phone', STEPS = 'Two big steps away. All of you in the picture.', FLAT = 'Flat is about 180°. Past it is more.', HIP = 'Slide the dots onto both ankles and the lowest point of your pelvis.'
export const POSES: Record<Pose, PoseInfo> = {
  frontleft: { goal: 'front', name: 'Left leg in front', where: SIDE, far: STEPS, act: 'Chest up, sink', dots: HIP, marks: [[0.14, 0.72], [0.5, 0.58], [0.86, 0.72]], means: FLAT },
  frontright: { goal: 'front', name: 'Right leg in front', where: SIDE, far: STEPS, act: 'Chest up, sink', dots: HIP, marks: [[0.14, 0.72], [0.5, 0.58], [0.86, 0.72]], means: FLAT },
  middle: { goal: 'middle', name: 'Middle split', where: 'Your face to the phone', far: STEPS, act: 'Butt back, slowly wider', dots: HIP, marks: [[0.14, 0.76], [0.5, 0.58], [0.86, 0.76]], means: FLAT },
  round: { goal: 'knot', name: 'Round back', where: SIDE, far: 'One big step away. Sit with your soles together.', act: 'Round your whole back, face down' },
  point: { goal: 'feet', name: 'Point', where: 'Sit with long legs', far: 'The phone stands beside your foot, an arm’s length away.', act: 'Point as far as you can', dots: 'Slide the dots onto your shin, your ankle and the tip of your big toe.', marks: [[0.12, 0.76], [0.5, 0.77], [0.95, 0.69]], means: '180° is one straight line.' },
  flex: { goal: 'feet', name: 'Flex', where: 'Sit with long legs', far: 'The phone stands beside your foot, an arm’s length away.', act: 'Pull your toes toward you', dots: 'Slide the dots onto your shin, your ankle and the tip of your big toe.', marks: [[0.12, 0.76], [0.5, 0.77], [0.46, 0.21]], means: 'Less is more here.' },
  arch: { goal: 'feet', name: 'Standing', where: 'Stand up, the inner side of your foot to the phone', far: 'Your other foot goes back, out of the picture.', act: 'Stand normally', dots: 'Slide the dots onto your heel, the highest place under your arch and the ball of your foot.', marks: [[0.22, 0.86], [0.48, 0.76], [0.74, 0.86]], means: 'How high the arch is, in percent of its length.' },
}
/** What belongs to one goal, in the order it is taken: what lies in one part is taken in one go, without walking to the phone. */
export const SERIES: Record<Goal, Pose[][]> = { front: [['frontleft', 'frontright']], middle: [['middle']], knot: [['round']], feet: [['point', 'flex'], ['arch']] }
export const posesOf = (g: string): Pose[] => SERIES[g as Goal]?.flat() ?? []
export const isFoot = (p: Pose) => POSES[p].goal === 'feet'

/** Where the dots lie at first: a left foot, and the inner side of a right one, look the other way. */
export const marksOf = (p: { pose: Pose; foot?: Foot }): Marks | undefined => { const m = POSES[p.pose].marks; return m && p.foot && (p.pose === 'arch') === (p.foot === 'right') ? (m.map(([x, y]) => [1 - x, y]) as Marks) : m }
/** Feet: which of the two, too. */
export const titleOf = (p: { pose: Pose; foot?: Foot }) => (p.foot ? `${POSES[p.pose].name}, ${p.foot} foot` : POSES[p.pose].name)

// ── when ─────────────────────────────────────────────────────────────────────

/** Days between two photos: what changes in less than that cannot be seen. */
export const EVERY = 28
/** So many sessions come first: nobody has a phone to set up on the very first day. */
const FIRST: Record<Goal, number> = { front: 1, middle: 1, feet: 3, knot: 4 }
const kind: Partial<Record<Goal, string>> = { front: 'A', middle: 'B' }

const without = (x: Partial<Record<Goal, string>>, g: Goal): Partial<Record<Goal, string>> => Object.fromEntries(Object.entries(x).filter(([k]) => k !== g))
/** Days until the next one after this day; 0: now. */
export const nextIn = (last: string, day: string) => Math.max(0, EVERY - daysBetween(last, day))
export function photoIn(s: State, g: Goal, day: string): number {
  const d = s.photo?.[g]
  return !d || d === 'now' ? 0 : nextIn(d, day)
}
/** `now` was asked for by hand: then the first days count, too. */
export const photoDue = (s: State, g: Goal, day: string) => photoIn(s, g, day) === 0 && (s.photo?.[g] === 'now' || s.log.filter((e) => !kind[g] || e.s === kind[g]).length >= FIRST[g])
/** Taken, or not wanted this time: in four weeks again. */
export const photoDone = (s: State, g: Goal, day: string): State => ({ ...s, photo: { ...s.photo, [g]: day }, ...(s.photoWas?.[g] ? { photoWas: without(s.photoWas, g) } : {}) })
/** Nobody tapped on it: in a week it is there again. */
export const photoSoon = (s: State, g: Goal, day: string): State => photoDone(s, g, addDays(day, 7 - EVERY))
export const photoNow = (s: State, g: Goal): State => { const was = s.photo?.[g]; return { ...s, photo: { ...s.photo, [g]: 'now' }, ...(was && was !== 'now' ? { photoWas: { ...s.photoWas, [g]: was } } : {}) } }
/** Asked for, and then not wanted: it is due when it was before. */
export const photoOff = (s: State, g: Goal): State => { const was = s.photoWas?.[g], photo = without(s.photo ?? {}, g); return { ...s, photo: was ? { ...photo, [g]: was } : photo, photoWas: without(s.photoWas ?? {}, g) } }

const floor = (g: 'front' | 'middle') => new Set(TRACKS[g].levels.map((l) => l.ex))
const FLOOR = { front: floor('front'), middle: floor('middle') }

/** Is this the hold a photo is taken in? The last one of the split on the floor, on each side: then one is as low as one gets on that day. */
export function photoHold(items: PlayItem[], n: number): Pose | undefined {
  const i = items[n], g = i?.track as 'front' | 'middle'
  if (g !== 'front' && g !== 'middle') return undefined
  const real = (x: PlayItem) => x.track === g && !x.prep && !x.standIn && FLOOR[g].has(x.ex.id)
  if (!real(i) || items.findLastIndex((x) => real(x) && x.side === i.side) !== n) return undefined
  return g === 'middle' ? 'middle' : i.side === 1 ? 'frontright' : 'frontleft'
}
/** Is one still to come? */
export const photoLater = (items: PlayItem[], n: number) => items.some((_, k) => k > n && !!photoHold(items, k))

// ── what can be measured ─────────────────────────────────────────────────────

const deg = (x: number) => (x * 180) / Math.PI
/** Splits and feet: degrees. The arch: percent. A picture is 4 wide and 3 high. */
export function measureOf(pose: Pose, m: Marks): number | undefined {
  const [a, b, c] = m.map(([x, y]) => [x * 4, y * 3])
  if (pose === 'round') return undefined
  if (POSES[pose].goal !== 'feet') {
    // how far each foot lies below the hip; a phone that stands crooked takes from one leg what it gives to the other
    const drop = (p: number[]) => deg(Math.atan2(p[1] - b[1], Math.abs(p[0] - b[0])))
    return Math.round(180 - drop(a) - drop(c))
  }
  if (pose === 'arch') {
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    return long ? Math.round((Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / long ** 2) * 100) : undefined
  }
  // how far the foot turns up from the line of the shin: past that line it is more than 180
  const s = [b[0] - a[0], b[1] - a[1]], f = [c[0] - b[0], c[1] - b[1]], up = deg(Math.atan2(s[0] * f[1] - s[1] * f[0], s[0] * f[0] + s[1] * f[1])) * (s[0] < 0 ? 1 : -1)
  return Math.round(180 - up)
}
export const unitOf = (pose: Pose) => (pose === 'arch' ? ' %' : '°')

/** From one photo to another, in words. A dot set by hand is never exact: small differences are none. */
export function changeOf(pose: Pose, then: number, now: number): string {
  const by = pose === 'flex' ? then - now : now - then, arch = pose === 'arch'
  if (Math.abs(by) < (arch ? 1 : 3)) return 'About the same'
  return `About ${Math.abs(by)}${unitOf(pose)} ${arch ? (by > 0 ? 'higher' : 'lower') : by > 0 ? 'further' : 'less'}`
}

// ── one after the other, as a short film ─────────────────────────────────────

/** So many photos of one position make a film. */
export const ENOUGH = 3
/** How a photo is moved so that all of them lie on each other: so much larger, and so far to the side and down, as shares of the picture. */
export interface Fit { k: number; x: number; y: number }
const NONE: Fit = { k: 1, x: 0, y: 0 }
/** What stays in its place, and what is as long on every photo: the floor between both ankles in a split, the ankle and the shin of a foot, the heel and the sole of an arch. */
function holdOf(pose: Pose, [a, b, c]: Marks): { at: [number, number]; long: number } {
  const far = (p: number[], q: number[]) => Math.hypot((p[0] - q[0]) * 4, (p[1] - q[1]) * 3)
  return pose === 'arch' ? { at: a, long: far(a, c) } : isFoot(pose) ? { at: b, long: far(a, b) } : { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], long: far(a, b) + far(b, c) }
}
/** Only when the dots are set on every one of them: else they are shown as they are. No photo gets smaller, or its edge would be seen. */
export function fits(pose: Pose, all: (Marks | undefined)[]): Fit[] {
  if (pose === 'round' || all.some((m) => !m)) return all.map(() => NONE)
  const holds = all.map((m) => holdOf(pose, m!)), long = Math.max(...holds.map((h) => h.long)) * 1.04, inside = (x: number, k: number) => Math.min(Math.max(x, 1 - k), 0)
  const k = holds.map((h) => (h.long > 0.2 ? Math.min(long / h.long, 1.6) : 1)), [first] = holds, to = first.at.map((p) => p * k[0] + (1 - k[0]) / 2)
  return holds.map((h, i) => ({ k: k[i], x: inside(to[0] - h.at[0] * k[i], k[i]), y: inside(to[1] - h.at[1] * k[i], k[i]) }))
}
