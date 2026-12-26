/* How she breathes. In faster than out, about 11 times a minute; 0 = breathed out, 1 = breathed in. Begins with breathing in. */
export const BREATH = 5.4
const soft = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))
export function breath(s: number) {
  const x = Math.max(s, 0) % BREATH, into = BREATH * 0.42
  return x < into ? soft(x / into) : 1 - soft((x - into) / (BREATH - into))
}
