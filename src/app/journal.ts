import { EX } from '@/engine/exercises'
import { lastDay, plan, whereOf } from '@/engine/plan'
import { SESSIONS, TRACKS } from '@/engine/program'
import { stepName } from '@/engine/view'
import { depths } from '@/engine/depth'
import { stepAt } from '@/engine/steps'
import type { LogEntry, State } from '@/engine/types'
import { addDays, daysBetween, week } from '@/lib/day'
import { capital } from './words'

/* What was trained, told out of the log: days in a row, weeks and months, and the days on which something was reached. Nothing here is estimated, and nothing here changes the program. */

// ── days in a row ────────────────────────────────────────────────────────────

const evening = (day: string) => new Date(`${day}T18:00:00`)
const KEEP = 400
/** The days since the last session, today among them, on which there was nothing to train because of pain. */
export function restNoted(s: State, today: string): State {
  const last = lastDay(s, today)
  if (!s.hurt || !last) return s
  const have = new Set(s.rested), more: string[] = []
  // only as far back as the pain goes
  const from = [last, addDays(s.hurt.from, -1), addDays(today, -60)].sort().at(-1)!
  for (let d = addDays(from, 1); d <= today; d = addDays(d, 1)) if (!have.has(d) && !plan(s, evening(d)).items.length) more.push(d)
  return more.length ? { ...s, rested: [...(s.rested ?? []), ...more].sort().slice(-KEEP) } : s
}

/** What was said to hurt was a slip: today is no day of rest any more, if there is something to train after all. */
export const restUndone = (s: State, today: string): State => (s.rested?.includes(today) && plan(s, evening(today)).items.length ? { ...s, rested: s.rested.filter((d) => d !== today) } : s)
/** The first day that was trained. With a wrong date on the phone it need not stand first. */
export const begunOn = (s: State): string | undefined => s.log.reduce<string | undefined>((a, e) => (a && a <= e.d ? a : e.d), undefined)

/** Days in a row with a session, however short. Today counts as soon as it is done, and is not missing before. A day without anything to train is stepped over. */
export function streakOf(s: State, today: string): number {
  const days = new Set(s.log.map((e) => e.d)), rests = new Set(s.rested), first = begunOn(s)
  let n = 0
  for (let d = days.has(today) ? today : addDays(today, -1); first && d >= first; d = addDays(d, -1)) { if (days.has(d)) n++; else if (!rests.has(d)) break }
  return n
}

// ── weeks and months ─────────────────────────────────────────────────────────

export interface Day { d: string; minutes: number; is: 'done' | 'rest' | 'none' | 'today' | 'ahead' }
export function dayOf(s: State, d: string, today: string): Day {
  const all = s.log.filter((e) => e.d === d)
  return { d, minutes: all.reduce((n, e) => n + (e.m || 0), 0), is: all.length ? 'done' : d === today ? 'today' : d > today ? 'ahead' : s.rested?.includes(d) ? 'rest' : 'none' }
}
/** The week a day is in, from Monday on. */
export const weekOf = (s: State, d: string, today: string): Day[] => week(d).map((x) => dayOf(s, x, today))

const pad = (n: number) => String(n).padStart(2, '0')
/** The first and the last day of a month: 2026-12 */
export const monthOf = (d: string) => d.slice(0, 7)
export const firstOf = (month: string) => `${month}-01`
export function lastOf(month: string): string { const [y, m] = month.split('-').map(Number); return `${month}-${pad(new Date(y, m, 0).getDate())}` }
export function monthFrom(month: string, n: number): string { const [y, m] = month.split('-').map(Number), k = y * 12 + (m - 1) + n; return `${Math.floor(k / 12)}-${pad((k % 12) + 1)}` }
/** The weeks of a month as a calendar shows them; nothing where it is another month. */
export function calendarOf(month: string): (string | undefined)[][] {
  const first = firstOf(month), last = lastOf(month), all: (string | undefined)[][] = []
  for (let d = week(first)[0]; d <= last; d = addDays(d, 7)) all.push(week(d).map((x) => (monthOf(x) === month ? x : undefined)))
  return all
}

export interface Sum { sessions: number; days: number; minutes: number }
export function sumOf(s: State, from: string, to: string): Sum {
  const all = s.log.filter((e) => e.d >= from && e.d <= to)
  return { sessions: all.length, days: new Set(all.map((e) => e.d)).size, minutes: all.reduce((n, e) => n + (e.m || 0), 0) }
}
export const allOf = (s: State) => sumOf(s, '0000', '9999')
/** "45 min", and from an hour on "1 h 8 min" */
export const lengthOf = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`)

/** What was trained on a day, in words. */
export const titleOf = (e: LogEntry) => SESSIONS.find((x) => x.id === e.s)?.title ?? 'Session'
export function tagsOf(e: LogEntry): string[] {
  return [`${e.m} min`, ...(e.short ? ['short'] : []), ...(e.bed ? ['in bed'] : []), ...(e.light ? ['easy round'] : []), ...(e.part && !e.enough ? ['not finished'] : []), ...(e.hurt ? ['something hurt'] : e.sore ? ['sore'] : [])]
}

// ── what was reached ─────────────────────────────────────────────────────────

export interface Mark { id: string; title: string; sub: string; /** the day it was reached; nothing: not yet */ d?: string; ex?: string }

/** The name of a step in the list of steps: "On your forearms", and past the last picture its height. */
export function stepTitle(track: string, at: string): string {
  const [id, more] = at.split('+')
  return more ? capital(whereOf(track, Math.min(Number(more), TRACKS[track].levels.at(-1)!.higher!.marks.length - 1))) : capital(stepName(track, EX[id]))
}
const DAYS = [7, 30, 100, 200, 365]
const FLAT: [string, string][] = [['front', 'First flat front split'], ['middle', 'First flat middle split']]

/** Everything that was reached, the newest first; the first of it is what comes next. */
export function marksOf(s: State): { next?: Mark & { left: number }; all: Mark[] } {
  const days = [...new Set(s.log.map((e) => e.d))].sort(), all: Mark[] = []
  if (days.length) all.push({ id: 'first', title: 'First session', sub: titleOf(s.log.find((e) => e.d === days[0])!), d: days[0] })
  for (const n of DAYS) if (days.length >= n) all.push({ id: `days${n}`, title: `${n} training days`, sub: '', d: days[n - 1] })
  for (const x of s.steps ?? []) if (TRACKS[x.t].levels.some((l) => l.ex === x.ex.split('+')[0])) all.push({ id: `${x.t}${x.ex}`, title: stepTitle(x.t, x.ex), sub: `New step for ${TRACKS[x.t].goal}`, d: x.d, ex: x.ex.split('+')[0] })
  // the same day on which the end of the session says so: with something under the feet the pelvis is as low as they are before it is on the floor
  for (const [track, title] of FLAT) { const hit = depths(s, track).find((x) => !x.turned && x.cm <= 0); if (hit) all.push({ id: `flat${track}`, title, sub: 'Your hips as low as your feet', d: hit.d }) }
  // of one day the ones with the most behind them stand on top
  const order = all.map((x, i) => ({ x, i })).sort((a, b) => (a.x.d === b.x.d ? b.i - a.i : a.x.d! < b.x.d! ? 1 : -1)).map(({ x }) => x)
  const n = DAYS.find((k) => days.length < k)
  return { all: order, ...(n ? { next: { id: `days${n}`, title: `${n} training days`, sub: `${n - days.length} ${n - days.length === 1 ? 'day' : 'days'} to go`, left: n - days.length } } : {}) }
}
/** Steps that were reached in these days. */
export const stepsIn = (s: State, from: string, to: string) => (s.steps ?? []).filter((x) => x.d >= from && x.d <= to)
/** The day a step was reached, where that is known. */
export const reachedOn = (s: State, track: string, at: string) => s.steps?.findLast((x) => x.t === track && x.ex === at)?.d ?? (s.tracks[track] && stepAt(track, s.tracks[track].lv) === at ? s.tracks[track].since : undefined)

/** How long ago, in words: "today", "yesterday", "3 days ago", "5 weeks ago" */
export function agoOf(d: string, today: string): string {
  const n = daysBetween(d, today)
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? `${n} days ago` : `${Math.round(n / 7)} weeks ago`
}
