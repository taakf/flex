import { placeAt } from './figure'

/* Places on her for what the screens draw over the picture: L and R at the feet, a line to the working muscle, arrows while she presses.
   The renderer wrote down where every joint is in the picture. Everything here speaks of her as she is seen: when the picture
   is mirrored, her left leg is the right one of the original. */

export type Joint = 'head' | 'chest' | 'pelvis' | 'muscle' | `${'shoulder' | 'elbow' | 'wrist' | 'hip' | 'thigh' | 'knee' | 'shin' | 'ankle' | 'toes'}${'L' | 'R'}`

const other = (joint: string) => joint.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'))

/** Where it is on the way from 0 (start) to 1 (the position), as shares of the square picture. */
export function spot(id: string, joint: Joint, t: number, mirror = false): [number, number] | undefined {
  const p = placeAt(id, mirror ? other(joint) : joint, t)
  return p && [mirror ? 1 - p[0] : p[0], p[1]]
}

/** What pushes in a press, and which way: straight into the floor, level into the wall behind her, away from her chest, or toward another place.
    Joints of the picture as it was made. */
const PUSH: Record<string, { at: Joint[]; to: 'floor' | 'wall' | 'away' | Joint }> = {
  lungereach: { at: ['kneeL'], to: 'ankleR' },
  heelpull: { at: ['ankleL'], to: 'away' },
  reachback: { at: ['ankleL'], to: 'wall' },
  halfsplit: { at: ['ankleL'], to: 'floor' },
  ...Object.fromEntries(['splitfloor', 'splitblocks', 'splitmid', 'splithalf', 'splitlow', 'split'].map((id) => [id, { at: ['ankleL', 'kneeR'], to: 'floor' }])),
  frog: { at: ['kneeL', 'kneeR'], to: 'floor' },
  halffrog: { at: ['ankleL', 'kneeR'], to: 'floor' },
  middlelow: { at: ['ankleL', 'ankleR'], to: 'floor' },
  middle: { at: ['kneeL', 'kneeR'], to: 'floor' },
  pancake: { at: ['ankleL', 'ankleR'], to: 'floor' },
  pancakeflat: { at: ['ankleL', 'ankleR'], to: 'floor' },
  jackknife: { at: ['ankleL'], to: 'floor' },
  pikefold: { at: ['ankleL'], to: 'floor' },
  figure4: { at: ['kneeL'], to: 'away' },
  cradlelying: { at: ['shinL'], to: 'away' },
  cradle: { at: ['shinL'], to: 'away' },
  puppy: { at: ['wristL', 'wristR'], to: 'floor' },
  puppychin: { at: ['wristL', 'wristR'], to: 'floor' },
}

export const pushes = (id: string) => PUSH[id]

/** Where an arrow points at, and its direction (length 1), in the held position. */
export interface Arrow { x: number; y: number; dx: number; dy: number }

export function arrows(id: string, mirror = false): Arrow[] {
  const push = PUSH[id]
  if (!push) return []
  return push.at.flatMap((joint): Arrow[] => {
    const p = placeAt(id, joint, 1)
    // the wall is where her front knee is not
    const o = push.to === 'floor' ? undefined : placeAt(id, push.to === 'away' ? 'chest' : push.to === 'wall' ? 'kneeR' : push.to, 1)
    if (!p || (push.to !== 'floor' && !o)) return []
    const v = !o ? [0, 1] : push.to === 'wall' ? [Math.sign(p[0] - o[0]), 0] : push.to === 'away' ? [p[0] - o[0], p[1] - o[1]] : [o[0] - p[0], o[1] - p[1]]
    const l = Math.hypot(v[0], v[1]) || 1
    return [{ x: mirror ? 1 - p[0] : p[0], y: p[1], dx: (mirror ? -v[0] : v[0]) / l, dy: v[1] / l }]
  })
}
