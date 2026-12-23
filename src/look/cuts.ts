import type { Need, Place } from '@/engine/types'

/* What has to be fetched, cut out of the picture of the exercise that needs it: [left, top, right, bottom] of the cut
   and the place on the thing itself, as shares of the square picture. `turn`: shown mirrored, so that the line does not cross her. */

export interface Cut { area: readonly [number, number, number, number]; at: readonly [number, number]; turn?: boolean }
export const CUTS: Record<string, Cut> = {
  chestpillow: { area: [0.36, 0.42, 0.78, 0.72], at: [0.49, 0.615] },
  pigeon: { area: [0.34, 0.42, 0.8, 0.74], at: [0.56, 0.635], turn: true },
  squathold: { area: [0.1, 0.18, 0.68, 0.62], at: [0.22, 0.5] },
  couch: { area: [0.46, 0.34, 0.98, 0.92], at: [0.9, 0.5], turn: true },
  reachback: { area: [0.4, 0.36, 0.92, 0.88], at: [0.86, 0.5], turn: true },
  standsplit: { area: [0.42, 0.03, 0.84, 0.42], at: [0.74, 0.26], turn: true },
  wallwalk: { area: [0.3, 0.36, 0.78, 0.96], at: [0.69, 0.56], turn: true },
  standscorpion: { area: [0.16, 0.36, 0.66, 0.94], at: [0.27, 0.62] },
  needle: { area: [0.18, 0.36, 0.7, 0.94], at: [0.28, 0.62] },
  forearmstand: { area: [0.06, 0.02, 0.46, 0.46], at: [0.14, 0.3] },
  cheststandwall: { area: [0.54, 0.2, 0.98, 0.72], at: [0.91, 0.5], turn: true },
  forearmscorpion: { area: [0.2, 0.28, 0.68, 0.72], at: [0.3, 0.5] },
  ploughbed: { area: [0.4, 0.26, 1, 0.82], at: [0.92, 0.64], turn: true },
  chestedge: { area: [0.02, 0.28, 0.72, 0.82], at: [0.1, 0.68] },
  bridgeup: { area: [0.34, 0.16, 1, 0.82], at: [0.88, 0.68], turn: true },
  dropback: { area: [0.28, 0.4, 0.9, 0.98], at: [0.8, 0.86], turn: true },
  oversplitback: { area: [0.04, 0.44, 0.58, 0.76], at: [0.17, 0.62] },
  oversplit: { area: [0.46, 0.44, 1, 0.76], at: [0.82, 0.67], turn: true },
  oversplitboth: { area: [0.04, 0.42, 0.58, 0.76], at: [0.18, 0.615] },
  middleoverhalf: { area: [0.48, 0.38, 0.98, 0.68], at: [0.77, 0.575], turn: true },
  middleover1: { area: [0.54, 0.42, 1, 0.72], at: [0.88, 0.61], turn: true },
  middleover: { area: [0.02, 0.38, 0.52, 0.7], at: [0.16, 0.57] },
}

const FETCH: Record<Need, [string, string]> = {
  roll: ['Roll up', 'a towel'],
  hold: ['Find a', 'door frame'],
  wall: ['Find', 'a free wall'],
  bed: ['Start near', 'a bed'],
  lift: ['Fold', 'a blanket'],
}
/** What to do about it, when it is the only thing. */
export const fetch = (n: Need, place: Place, pair = false): string[] => (pair && n === 'lift' ? ['Fold two', 'blankets'] : place === 'bed' ? (n === 'roll' ? ['Take', 'a pillow'] : n === 'hold' ? ['Hold the', 'bed frame'] : FETCH[n]) : FETCH[n])
/** One word for it, when there are several. */
export const THING: Record<Need, string> = { roll: 'Towel', hold: 'Door frame', wall: 'Wall', bed: 'Bed', lift: 'Blanket' }
