/** Two steps of one stretch that look the same share a photograph and a film. */
export const SAME: Record<string, string> = { instephigh: 'insteplift' }

/** Puts the second step next to the first in such a list. */
export function shared<T>(list: Record<string, T>): Record<string, T> {
  const more = Object.entries(SAME).filter(([, like]) => list[like])
  return { ...list, ...Object.fromEntries(more.map(([id, like]) => [id, list[like]])) }
}
