import type { Exercise } from '@/engine/types'
import type { Joint } from '@/stage/marks'

/* Which part of her the word for a side means, and whether the word stands under her or above her.
   The letter for left or right comes from the side itself. */

interface Hang { part: 'ankle' | 'shin' | 'knee' | 'toes' | 'thigh'; dir: 'down' | 'up' }
const FOOT: Hang = { part: 'ankle', dir: 'down' }
const HANG: Record<string, Hang> = {
  ...Object.fromEntries(['lungereach', 'heelpull', 'reachback', 'lungehead', 'halfsplit', 'splitfloor', 'splitblocks', 'splitmid', 'splithalf', 'splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth', 'standsplit', 'middleoverhalf', 'halffrog', 'lizard', 'lizardlow', 'lizardunder'].map((id) => [id, FOOT])),
  middleover1: { part: 'shin', dir: 'down' },
  figure4: { part: 'ankle', dir: 'up' },
  cradlelying: { part: 'ankle', dir: 'up' },
  cradle: { part: 'ankle', dir: 'up' },
  foottoface: { part: 'toes', dir: 'up' },
  legtoshoulder: { part: 'toes', dir: 'up' },
  lbhlying: { part: 'toes', dir: 'down' },
  lbh: { part: 'toes', dir: 'up' },
  lbback: { part: 'toes', dir: 'up' },
  kneelpoint: { part: 'toes', dir: 'down' },
  standscorpion: { part: 'toes', dir: 'up' },
  needle: { part: 'toes', dir: 'up' },
}

export function hangOf(ex: Exercise, side?: 0 | 1): { joint: Joint; dir: 'down' | 'up' } | undefined {
  const h = side === undefined ? undefined : HANG[ex.id]
  return h && { joint: `${h.part}${side ? 'R' : 'L'}`, dir: h.dir }
}

/** Two pictures in a row that look alike: one of them looks the other way. She has no sides there, so it changes nothing. */
const TURNED = new Set(['jackknife', 'heelsit', 'pikefold', 'insteplift'])
export const facing = (ex: Exercise, mirror: boolean) => (ex.sides ? mirror : TURNED.has(ex.id))
/** The way she is seen first: as in the first set of a session. */
export const asFirst = (ex: Exercise) => facing(ex, !!ex.sides?.flip)

/** The big words of the hold hang on her toes: that is what this one is about. */
export const TOES: Record<string, Joint> = { heelsit: 'toesL' }
