import type { Muscle, Part, Spot } from './types'

/* Something hurts: what pulls or presses there stays out for a while, everything else goes on. */

/** In the order of the list on the screen. */
export const SPOTS: { id: Spot; name: string }[] = [
  { id: 'sitbone', name: 'High up under the butt' },
  { id: 'hip', name: 'Front of the hip' },
  { id: 'groin', name: 'Inner thigh' },
  { id: 'knee', name: 'Knee' },
  { id: 'back', name: 'Low back' },
  { id: 'neck', name: 'Neck' },
  { id: 'shoulder', name: 'Shoulder' },
  { id: 'wrist', name: 'Wrist' },
  { id: 'foot', name: 'Foot' },
]

const SPLITS = ['halfsplit', 'splitfloor', 'splitblocks', 'splitmid', 'splithalf', 'splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth', 'standsplit']
const MIDDLES = ['middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'middle', 'middleoverhalf', 'middleover1', 'middleover']
const WIDE = ['widestand', 'straddle', 'straddleblocks', 'machine', 'pancake', 'pancakeflat']
const FOLDS = ['jackknife', 'roundfold', 'pikefold', 'foldthrough', 'lyingpike', 'ploughbed', 'plough', 'kneesears', 'frontbend']
const BEHIND = ['lbhlying', 'lbh', 'lbh2', 'lbback', 'knottowel', 'knot']
const LIZARDS = ['lizard', 'lizardlow', 'lizardunder']
const TORTOISES = ['tortoisebent', 'tortoise', 'tortoiseclasp']
const BRIDGES = ['bridgeup', 'bridge', 'bridgelong', 'elbowbridge', 'bridgeclose', 'wallwalk', 'dropback', 'standup']
const DEEPBACK = ['scorpion', 'standscorpion', 'needle', 'forearmscorpion']
const STANDS = ['cheststandwall', 'cheststand', 'cheststandfloor']
const FOOTHELD = ['heelpull', 'reachback', 'lungehead']

/** What stays out. */
export const OUT: Record<Spot, string[]> = {
  sitbone: [...FOLDS, ...SPLITS, ...WIDE, ...BEHIND, ...LIZARDS, ...TORTOISES, 'foottoface', 'legtoshoulder', 'needle'],
  // a pinch there comes from bending the hip deeply, a pull from stretching it: both kinds rest
  hip: ['lungereach', 'sidequad', ...FOOTHELD, ...SPLITS.slice(1), ...LIZARDS, ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND, 'standscorpion', 'needle'],
  // a leg behind the head opens the hip as far as it goes, too
  groin: ['frog', 'halffrog', ...MIDDLES, ...WIDE, ...LIZARDS, ...TORTOISES, ...BEHIND],
  knee: [...FOOTHELD, 'sidequad', 'halffrog', 'cradlelying', 'cradle', 'foottoface', 'legtoshoulder', 'lizardunder', ...BEHIND, 'insteplift'],
  back: [...FOLDS, 'widestand', ...BRIDGES, ...DEEPBACK, ...STANDS, 'chestpillow', 'chestedge', 'reachback', 'lungehead', ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND],
  neck: [...BRIDGES, ...DEEPBACK, ...STANDS, ...BEHIND, 'lyingpike', 'ploughbed', 'plough', 'kneesears', 'frontbend', 'headpress', 'chinlift', 'chestpillow', 'chestedge', 'puppychin', 'forearmstand'],
  shoulder: [...BRIDGES, ...DEEPBACK, ...STANDS, 'puppy', 'puppychin', 'chestedge', 'reachback', 'lungehead', 'forearmstand', 'wrists', 'tortoiseclasp', 'lbback', 'knottowel', 'knot'],
  wrist: [...BRIDGES, 'wrists', 'insteplift'],
  foot: ['heelsit', 'insteplift', 'kneelpoint'],
}

/** What comes in its place; without an entry nothing does. */
export const INSTEAD: Partial<Record<Spot, Record<string, string>>> = {
  back: { jackknife: 'halfsplit', pikefold: 'halfsplit', foldthrough: 'halfsplit', roundfold: 'halfsplit', foottoface: 'cradlelying', legtoshoulder: 'cradlelying', lbhlying: 'cradlelying', lbh: 'cradlelying', lbback: 'cradlelying' },
  hip: { splitfloor: 'halfsplit', splitblocks: 'halfsplit', splitmid: 'halfsplit', splithalf: 'halfsplit', splitlow: 'halfsplit', split: 'halfsplit', oversplitback: 'halfsplit', oversplit: 'halfsplit', oversplitboth: 'halfsplit', foottoface: 'cradlelying', legtoshoulder: 'cradlelying', lbhlying: 'cradlelying', lbh: 'cradlelying', lbback: 'cradlelying' },
  groin: { lbhlying: 'cradlelying', lbh: 'cradlelying', lbback: 'cradlelying' },
  knee: { cradlelying: 'figure4', cradle: 'figure4', foottoface: 'figure4', legtoshoulder: 'figure4', lbhlying: 'figure4', lbh: 'figure4', lbback: 'figure4', lbh2: 'tortoise', knottowel: 'tortoise', knot: 'tortoise', lizardunder: 'lizardlow', halffrog: 'frog', heelpull: 'lungereach', reachback: 'lungereach', lungehead: 'lungereach', kneelpoint: 'heelsit', insteplift: 'heelsit' },
  neck: { puppychin: 'puppy', lbhlying: 'legtoshoulder', lbh: 'legtoshoulder', lbback: 'legtoshoulder', lbh2: 'tortoise', knottowel: 'tortoise', knot: 'tortoise' },
  shoulder: { reachback: 'heelpull', lungehead: 'heelpull', tortoiseclasp: 'tortoise', knottowel: 'tortoise', knot: 'tortoise' },
  wrist: { insteplift: 'heelsit' },
}

/** Goes on one picture higher while it hurts there. */
export const HIGHER: Partial<Record<Spot, string[]>> = { sitbone: ['middle'], knee: ['middle'], hip: ['middle'] }

/** Stays, but without the press: that one pushes with what hurts. */
export const NOPUSH: Partial<Record<Spot, string[]>> = { foot: ['heelpull', 'reachback'] }

/** Other words while it hurts there: "butt back" pulls at the sit bone. */
export const SAY: Partial<Record<Spot, Record<string, { how: string; hold: string }>>> = {
  sitbone: {
    middlefloor: { how: 'Hands steady you, slide your feet wider', hold: 'Slide a little wider' },
    middlemid: { how: 'Down on your forearms, slide your feet wider', hold: 'Slide a little wider' },
    middlehalf: { how: 'On your forearms, slide your feet wider', hold: 'Slide a little wider' },
    middlelow: { how: 'Hips low, legs in one line', hold: 'Hips down, sink' },
  },
}

/** Sore, and where: only what pulls there at least half of its time is made softer. */
export const PARTS: { id: Part; name: string; pulls: Muscle[] }[] = [
  { id: 'behind', name: 'Back of the legs', pulls: ['ham', 'hip', 'calf'] },
  { id: 'inner', name: 'Inner thighs', pulls: ['add'] },
  { id: 'front', name: 'Front of the legs', pulls: ['hipflex', 'quad'] },
  { id: 'upper', name: 'Upper body', pulls: ['shoulder', 'chest', 'upback', 'back', 'twist', 'neck', 'strong', 'wrist'] },
]

/** Days without what pulls there, longer after something sudden or a pop. */
export const REST = 7
export const LONGREST = 28
/** The same place once more so soon after it was quiet: a longer rest than the first time. */
export const TWICE = { within: 56, rest: 14 }
