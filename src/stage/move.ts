/* What she does, and how she breathes. */

export type StageMode =
  | 'show'   // goes in and out, to explain the position
  | 'reps'   // moves at the pace of the exercise
  | 'hold'   // goes in and stays; the muscle warms up
  | 'press'  // stays and works
  | 'dip'    // comes up a little, then sinks again
  | 'out'    // gets out of the position, once

const soft = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))

/** In faster than out, about 11 times a minute; 0 = breathed out, 1 = breathed in. Begins with breathing in. */
export const BREATH = 5.4
export function breath(s: number) {
  const x = Math.max(s, 0) % BREATH, into = BREATH * 0.42
  return x < into ? soft(x / into) : 1 - soft((x - into) / (BREATH - into))
}
