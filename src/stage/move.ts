/* Where the body is on its way (0 = start, 1 = end position) at every moment of what it does. */

export type StageMode =
  | 'show'   // goes in and out, to explain the position
  | 'reps'   // moves at the pace of the exercise
  | 'hold'   // goes in and stays; the muscle warms up
  | 'press'  // stays and works
  | 'dip'    // comes up a little, then sinks again
  | 'out'    // gets out of the position, once

const soft = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))
/** The way a body moves from one place to another: it starts and stops without a jerk. */
const ease = (x: number) => { const t = Math.min(Math.max(x, 0), 1); return t * t * t * (t * (t * 6 - 15) + 10) }
/** Into a stretch: nearly there in one go, and the last bit with the breath that goes out. */
const NEAR = 0.955
const into = (s: number, go: number, sink: number) => (s < go ? NEAR * ease(s / go) : NEAR + (1 - NEAR) * soft((s - go) / sink))

/** wait, in, sink, stay, out: 8 seconds */
const SHOW = 8
/** from here on she gets out again */
export const LEAVES = 6
function show(s: number) {
  const x = s % SHOW
  if (x < 0.6) return 0
  if (x < LEAVES) return into(x - 0.6, 2.4, 1.3)
  return 1 - ease((x - LEAVES) / 1.9)
}

function reps(s: number, tempo: number, stay: number) {
  const x = s % tempo
  const way = (tempo - stay) / 2
  if (x < way) return soft(x / way)
  if (x < way + stay) return 1
  return 1 - soft((x - way - stay) / way)
}

/** One slow breath: up while breathing in, deeper while breathing out. */
const DIP = 0.13
function dip(s: number) {
  if (s < 1.3) return 1 - DIP * soft(s / 1.3)
  return 1 - DIP * (1 - soft((s - 1.3) / 3))
}

/** In faster than out, about 11 times a minute; 0 = breathed out, 1 = breathed in. Begins with breathing in. */
export const BREATH = 5.4
export function breath(s: number) {
  const x = Math.max(s, 0) % BREATH, into = BREATH * 0.42
  return x < into ? soft(x / into) : 1 - soft((x - into) / (BREATH - into))
}

const out = (s: number) => (s < 0.8 ? 1 : 1 - ease(Math.min((s - 0.8) / 2.6, 1)))

/** `s` = seconds since this began. */
export function wanted(mode: StageMode, s: number, tempo = 5, stay = 0.6): number {
  switch (mode) {
    case 'show': return show(s)
    case 'reps': return reps(s, tempo, stay)
    case 'dip': return dip(s)
    case 'out': return out(s)
    default: return 1
  }
}

/** Never jump: how far the body may go in one second. Into a hold calmly, otherwise as fast as the movement itself. */
export const pace = (mode: StageMode) => (mode === 'hold' || mode === 'press' ? 0.75 : 1.9)
