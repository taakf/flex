import { TRACKS } from './program'
import type { State, StepOn } from './types'

/* The day on which each step was reached: noted the moment it changes, so that the way to a goal can be told later. It decides nothing. */

const KEEP = 400
/** The name of a step: its picture, and past the last picture how many layers more. */
export const stepAt = (track: string, lv: number) => { const { levels } = TRACKS[track], last = levels.length - 1; return lv > last ? `${levels[last].ex}+${lv - last}` : levels[Math.max(lv, 0)].ex }

/** What a change of the ladders means for the list: a new step comes in with its day, which is that of the session, also when it is answered after four in the morning. One that is taken back goes out again:
    then the ladder is as old as it was before. What was reached once stays. */
export function noted(before: State, after: State, day: string): State {
  if (before.tracks === after.tracks) return after
  let steps: StepOn[] = after.steps ?? []
  for (const [t, now] of Object.entries(after.tracks)) {
    if (!TRACKS[t]) continue
    const was = before.tracks[t]?.lv ?? 0
    if (now.lv > was) { const ex = stepAt(t, now.lv); if (!steps.some((x) => x.t === t && x.ex === ex)) steps = [...steps, { t, ex, d: now.since ?? day }] }
    else if (now.lv < was) { const ex = stepAt(t, was); steps = steps.filter((x) => !(x.t === t && x.ex === ex && (x.d === day || (!!now.since && now.since < x.d)))) }
  }
  return steps === after.steps || (!steps.length && !after.steps) ? after : { ...after, steps: steps.slice(-KEEP) }
}
