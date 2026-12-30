import { useSyncExternalStore } from 'react'
import { EX } from './exercises'
import { OUT, PARTS } from './hurt'
import { LOWS, TRACKS } from './program'
import { noted, stepAt as nameOf } from './steps'
import type { Card, Colour, Goal, Hurt, Kit, LogEntry, Look, Part, State, StepOn, TrackState, Wall, Who } from './types'
import { dayKey } from '@/lib/day'

const KEY = 'flex.v1'
/** A new number starts every ladder at its first picture again. The days trained always stay. */
const PROGRAM = 5

/** The split machine counts as there until one says otherwise: without it the same time goes to the floor. */
export const fresh = (): State => ({ v: 1, program: PROGRAM, log: [], tracks: {}, seen: [], told: [], place: 'home', kit: ['machine'], way: {}, sound: 'on' })

const DAY = /^\d{4}-\d\d-\d\d$/
/** what can be chosen, for reading what was saved */
export const LOOKS: { theme: string[]; colour: Colour[]; wall: Wall[]; view: Look[]; card: Card[]; who: Who[] } = { theme: ['light', 'dark'], colour: ['mint', 'glacier', 'lavender', 'citron', 'coral', 'rose', 'sand', 'mono'], wall: ['white', 'graphite', 'sand', 'glacier'], view: ['focus', 'distance'], card: ['minutes', 'steps', 'history', 'none'], who: ['first'] }
const KITS: Kit[] = ['machine']
const GOALS = new Set<Goal>(['front', 'middle', 'knot', 'feet'])

/** Pictures that left their ladder, and the one closest to them that is still in it. None since the ladders began anew. */
export const MOVED: Record<string, Record<string, string>> = {
  front: { split: 'oversplitback' }, middle: { middle: 'middleover' }, hipflex: { lungereach: 'lungelong' }, knot: { knottowel: 'knot' }, hips: { cradlelying: 'pigeon' }, instep: { kneelpoint: 'instephigh', insteptowel: 'instephigh' },
}
/** Where that picture stands in the ladder now. One that is gone: the number counts. */
function rungAt(track: string, name: string | undefined, lv: number) {
  const [ex, more = '0'] = (name ?? '').split('+'), n = TRACKS[track].levels.findIndex((l) => l.ex === (MOVED[track]?.[ex] ?? ex))
  return n < 0 ? lv : n + (Number(more) || 0)
}
/** Every ladder remembers its picture by name, so that a new picture in between moves nobody. */
const named = (s: State): State => ({ ...s, tracks: Object.fromEntries(Object.entries(s.tracks).map(([k, t]): [string, TrackState] => [k, TRACKS[k] ? { ...t, at: nameOf(k, t.lv), ...(t.best === undefined ? {} : { bestAt: nameOf(k, t.best) }) } : t])) })

/** Past the last picture there are only heights where that ladder has some. */
const high = ({ t, ex }: StepOn) => { const [id, more] = ex.split('+'), last = TRACKS[t].levels.at(-1)!; return more === undefined || (/^[1-9]\d?$/.test(more) && last.ex === id && !!last.higher) }

/** Accept only what looks like our own data; anything else becomes a fresh start instead of a crash. */
export function parse(text: string | null): State | null {
  if (!text) return null
  try {
    const x = JSON.parse(text) as Partial<State>
    if ((x.v ?? 1) !== 1 || (!Array.isArray(x.log) && !x.tracks)) return null
    const log = (Array.isArray(x.log) ? x.log : []).filter((e) => e && DAY.test(e.d) && typeof e.s === 'string')
      // how low a split got, as far as it can be read; what an earlier version asked instead is gone
      .map(({ low, up, turned, reach, eased, felt: _, ...e }: LogEntry & { felt?: unknown }): LogEntry => ({ ...e, m: Math.max(0, Math.round(Number(e.m) || 0)), ...(eased === undefined ? {} : { eased: (Array.isArray(eased) ? eased : []).filter((k) => typeof k === 'string') }), ...(low && LOWS.includes(low) ? { low, ...(typeof up === 'number' && up > 0 && up < 100 ? { up } : {}), ...(turned === true ? { turned } : {}) } : {}), ...(reach && LOWS.includes(reach) ? { reach } : {}) }))
    const whole = (n: unknown) => Math.max(0, Math.floor(Number(n) || 0))
    const texts = (l: unknown) => (Array.isArray(l) ? l.filter((v): v is string => typeof v === 'string') : [])
    const day = (v: unknown) => (typeof v === 'string' && DAY.test(v) ? v : undefined)
    const same = x.program === PROGRAM
    const tracks = Object.fromEntries(Object.entries((same && x.tracks) || {}).filter(([k, t]) => TRACKS[k] && t && typeof t === 'object').map(([k, t]) => [k, { ...t, since: day(t.since), kept: day(t.kept), lv: rungAt(k, t.at, whole(t.lv)), n: Math.max(0, Number(t.n) || 0), ...(MOVED[k]?.[t.at ?? ''] ? { n: 0, ask: undefined, no: undefined } : {}), ...(t.best === undefined ? {} : { best: rungAt(k, t.bestAt, whole(t.best)) }) }]))
    const s: State = {
      ...fresh(), ...x, v: 1, program: PROGRAM, log, tracks,
      seen: same ? texts(x.seen).filter((id) => EX[id]) : [],
      told: same ? texts(x.told) : [],
      kit: KITS.filter((k) => texts(x.kit).includes(k) || (!same && k === 'machine')),
      way: same && x.way && typeof x.way === 'object' ? x.way : {},
      place: x.place === 'home' || !same ? 'home' : 'anywhere',
      sound: x.sound === 'off' || x.sound === 'music' ? x.sound : 'on',
    }
    // a place whose first day is missing keeps its rest
    const rests = (h: unknown): Hurt[] => { const x = h as Hurt | undefined; return x && typeof x === 'object' && OUT[x.spot] && DAY.test(x.until) ? [{ ...x, from: day(x.from) ?? x.until, ...(x.not === undefined ? {} : { not: texts(x.not) }) }] : [] }
    if (s.hurt) { const [h] = rests(s.hurt); if (h) s.hurt = h; else delete s.hurt }
    for (const h of [s.hurt, ...(Array.isArray(s.others) ? s.others : [])]) if (h?.before && (h.before.spot !== h.spot || !DAY.test(h.before.from) || !DAY.test(h.before.until))) delete h.before
    if (s.sound === 'music') s.music = true
    if (s.music !== true) delete s.music
    // the colours of the rooms there were before are gone
    delete (s as { room?: unknown }).room
    for (const k of Object.keys(LOOKS) as (keyof typeof LOOKS)[]) if (s[k] !== undefined && !(LOOKS[k] as string[]).includes(s[k])) delete s[k]
    if (s.steps) s.steps = (Array.isArray(s.steps) ? s.steps : []).filter((x): x is StepOn => !!x && !!TRACKS[x.t] && typeof x.ex === 'string' && !!EX[x.ex.split('+')[0]] && DAY.test(x.d) && high(x))
    if (s.rested) s.rested = texts(s.rested).filter((x) => DAY.test(x))
    if (s.woke && !day(s.woke)) delete s.woke
    if (s.brief !== true) delete s.brief
    if (s.linen !== true) delete s.linen
    if (s.pace !== 'short' && s.pace !== 'long') delete s.pace
    if (s.photo) s.photo = typeof s.photo === 'object' ? Object.fromEntries(Object.entries(s.photo).filter(([k, d]) => GOALS.has(k as Goal) && (d === 'now' || DAY.test(d)))) : undefined
    if (!s.photo) delete s.photo
    if (s.was && (typeof s.was !== 'object' || !['on', 'off', 'music'].includes(s.was.sound))) delete s.was
    if (s.others) s.others = Array.isArray(s.others) && s.hurt ? s.others.flatMap(rests) : []
    if (!s.others?.length) delete s.others
    if (s.healed) s.healed = (Array.isArray(s.healed) ? s.healed : []).filter((x) => x && OUT[x.spot] && DAY.test(x.d))
    if (!s.healed?.length) delete s.healed
    if (s.soreAt) s.soreAt = texts(s.soreAt).filter((x): x is Part => PARTS.some((p) => p.id === x))
    if (s.missing && (!Array.isArray(s.missing.needs) || !day(s.missing.d))) delete s.missing
    if (s.calm && (!Array.isArray(s.calm.tracks) || !day(s.calm.until))) delete s.calm
    if (s.stall && (!TRACKS[s.stall.track] || !day(s.stall.from))) delete s.stall
    if (s.back && !day(s.back)) delete s.back
    if (s.photoWas) s.photoWas = typeof s.photoWas === 'object' ? Object.fromEntries(Object.entries(s.photoWas).filter(([k, d]) => GOALS.has(k as Goal) && DAY.test(d))) : undefined
    if (!s.photoWas || !Object.keys(s.photoWas).length) delete s.photoWas
    if (s.stiff && (!DAY.test(s.stiff.from) || ![0, 1, undefined].includes(s.stiff.side))) delete s.stiff
    return s
  } catch { return null }
}

const stored = (() => { try { return localStorage.getItem(KEY) } catch { return null } })()
const read = parse(stored)
/** There was something, and it could not be read. */
export const unread = !!stored && !read
// never write over something that could not be read
if (stored && unread) try { localStorage.setItem(`${KEY}.unread`, stored) } catch { /* full */ }
let state: State = read ?? fresh()
const listeners = new Set<() => void>()

export const getState = () => state

let lost = false
/** The last change could not be written: the storage of the phone is full, or blocked. */
export const unsaved = () => lost

/** `plain`: it is another progress altogether, not a step in this one. */
export function update(change: (s: State) => State, plain = false) {
  const next = change(state)
  state = plain ? next : noted(state, next, dayKey())
  // storage full or blocked: keep going in memory
  try { localStorage.setItem(KEY, JSON.stringify(named(state))); lost = false } catch { lost = true }
  listeners.forEach((l) => l())
}

export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getState)
}

// another tab of the app saved something: go on from there
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  const s = e.key === KEY ? parse(e.newValue) : null
  if (s) { state = s; listeners.forEach((l) => l()) }
})

/** Ask the phone not to clear our data. Works best after a tap, on the home screen. */
export function keepData() {
  void navigator.storage?.persist?.().catch(() => false)
}

export const exportText = () => JSON.stringify(named(state))
