import type { Hurt, Muscle, Part, Spot } from './types'

/* Something hurts: what pulls or presses there stays out for a while, everything else goes on. */

/** In the order of the list on the screen. */
export const SPOTS: { id: Spot; name: string }[] = [
  { id: 'sitbone', name: 'Under the butt' },
  { id: 'hip', name: 'Hip or groin' },
  { id: 'groin', name: 'Inner thigh' },
  { id: 'knee', name: 'Knee' },
  { id: 'back', name: 'Back' },
  { id: 'neck', name: 'Neck' },
  { id: 'shoulder', name: 'Shoulder' },
  { id: 'wrist', name: 'Wrist' },
  { id: 'foot', name: 'Foot, ankle' },
  { id: 'thigh', name: 'Back of thigh' },
  { id: 'quad', name: 'Front of thigh' },
  { id: 'calf', name: 'Calf' },
]

const SPLITS = ['halfsplit', 'splitfloor', 'splitblocks', 'splitmid', 'splithalf', 'splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth', 'standsplit']
const MIDDLES = ['middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'middle', 'middleover']
const WIDE = ['widestand', 'straddle', 'straddleblocks', 'machine', 'pancake', 'pancakeflat']
const FOLDS = ['jackknife', 'pikefold', 'lyingpike', 'ploughbed', 'kneesears']
/** The back rounds with bent knees: nothing for the backs of the legs to do. */
const ROUND = ['roundsit', 'lyingcurl']
const BEHIND = ['lbhlying', 'lbh2', 'lbback', 'knottowel', 'knot']
const TORTOISES = ['tortoisebent', 'tortoiseclasp']
const BRIDGES = ['bridgeup', 'bridge', 'bridgelong', 'bridgeclose', 'wallwalk', 'dropback', 'standup']
const DEEPBACK = ['scorpion', 'standscorpion', 'needle', 'forearmscorpion']
const STANDS = ['cheststandwall', 'cheststand', 'cheststandfloor']
const FOOTHELD = ['heelpull']
/** The weight is on a knee, or the knee is bent all the way under it. */
const KNEELING = ['lungereach', 'lungelong', 'puppy', 'puppychin', 'chesthang', 'frog', 'halffrog', 'heelsit', 'insteplift', 'kneelpoint', 'insteptowel']
const PASTFLAT = ['splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth']

/** What stays out. */
export const OUT: Record<Spot, string[]> = {
  sitbone: [...FOLDS, ...SPLITS, ...WIDE, ...BEHIND, ...TORTOISES, 'foottoface', 'legtoshoulder', 'needle'],
  // a pinch there comes from bending the hip deeply, a pull from stretching it: both kinds rest
  hip: ['lungereach', 'lungelong', 'sidequad', ...FOOTHELD, ...SPLITS.slice(1), ...MIDDLES, 'machine', 'widestand', 'pancake', 'pancakeflat', ...FOLDS, 'lyingcurl', ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND, 'standscorpion', 'needle', 'frog', 'halffrog'],
  // a leg behind the head opens the hip as far as it goes, too
  groin: ['frog', 'halffrog', ...MIDDLES, ...WIDE, 'roundsit', ...TORTOISES, 'cradlelying', 'foottoface', 'legtoshoulder', ...BEHIND, ...PASTFLAT],
  // nothing that kneels on it, bends it all the way, twists it or pushes it inwards. In a front split the back knee lies on the floor under her weight
  knee: [...KNEELING, ...FOOTHELD, 'sidequad', 'jackknife', ...SPLITS, ...MIDDLES, 'machine', 'roundsit', 'cradlelying', 'foottoface', 'legtoshoulder', 'tortoiseclasp', ...BEHIND, ...BRIDGES, 'scorpion', 'standscorpion'],
  back: [...FOLDS, ...ROUND, 'widestand', 'lungereach', 'lungelong', ...SPLITS.slice(1), ...BRIDGES, ...DEEPBACK, ...STANDS, 'chestpillow', 'chestedge', ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND],
  neck: [...BRIDGES, ...DEEPBACK, ...STANDS, ...BEHIND, 'lyingpike', 'ploughbed', 'kneesears', 'roundsit', 'chinlift', 'chestpillow', 'chestedge', 'puppychin', 'forearmstand'],
  shoulder: [...BRIDGES, ...DEEPBACK, ...STANDS, 'puppy', 'puppychin', 'chesthang', 'chestedge', 'forearmstand', 'wrists', 'chestpillow', 'legtoshoulder', ...TORTOISES, ...BEHIND],
  wrist: [...BRIDGES, 'wrists', 'insteplift', 'insteptowel'],
  foot: ['heelsit', 'insteplift', 'kneelpoint', 'insteptowel'],
  // whatever makes the back of a straight leg longer; with bent knees the hips go on
  thigh: [...FOLDS, ...SPLITS, ...WIDE, ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND, 'needle'],
  // the hip opened to the front, the knee bent all the way, or both: that muscle crosses both joints
  quad: ['lungereach', 'lungelong', 'sidequad', ...FOOTHELD, ...SPLITS.slice(1), ...BRIDGES, ...DEEPBACK, 'cheststandfloor', 'heelsit', 'insteplift', 'kneelpoint', 'insteptowel'],
  // it crosses the knee: a straight leg with the foot pulled up or flat on the floor makes it long. Sitting on the heels presses it, pointing hard tenses it
  calf: ['halfsplit', 'widestand', 'pikefold', 'lyingpike', 'ploughbed', 'standsplit', 'heelsit', 'insteplift', 'kneelpoint', 'insteptowel'],
}

/** What comes in its place; without an entry nothing does. */
export const INSTEAD: Partial<Record<Spot, Record<string, string>>> = {
  back: { jackknife: 'halfsplit', pikefold: 'halfsplit', ...Object.fromEntries(SPLITS.slice(1).map((x) => [x, 'halfsplit'])), foottoface: 'cradlelying', legtoshoulder: 'cradlelying', lbhlying: 'cradlelying', lbback: 'cradlelying' },
  hip: { ...Object.fromEntries([...SPLITS.slice(1), 'jackknife', 'pikefold'].map((x) => [x, 'halfsplit'])), ...Object.fromEntries([...MIDDLES, 'widestand', 'pancake', 'pancakeflat'].map((x) => [x, 'straddle'])), foottoface: 'cradlelying', legtoshoulder: 'cradlelying', lbhlying: 'cradlelying', lbback: 'cradlelying' },
  // nothing for a leg behind the head: whatever turns the hip out pulls at the same place
  groin: Object.fromEntries(PASTFLAT.map((x) => [x, 'splitmid'])),
  // straight legs, sitting or lying: the backs of the legs and the inner thighs go on without the knee
  knee: {
    jackknife: 'pikefold', ...Object.fromEntries(SPLITS.map((x) => [x, 'lyingpike'])), ...Object.fromEntries(MIDDLES.map((x) => [x, 'straddle'])), puppy: 'chestpillow', puppychin: 'chestpillow', chesthang: 'chestpillow',
    ...Object.fromEntries([...BRIDGES, 'scorpion', 'standscorpion'].map((x) => [x, 'chestedge'])), cradlelying: 'figure4', foottoface: 'figure4', legtoshoulder: 'figure4', lbhlying: 'figure4', lbback: 'figure4', roundsit: 'lyingcurl',
    tortoiseclasp: 'tortoisebent', lbh2: 'tortoisebent', knottowel: 'tortoisebent', knot: 'tortoisebent',
  },
  neck: { puppychin: 'puppy', roundsit: 'lyingcurl', ploughbed: 'lyingcurl', kneesears: 'lyingcurl', lbhlying: 'legtoshoulder', lbback: 'legtoshoulder', lbh2: 'tortoisebent', knottowel: 'tortoisebent', knot: 'tortoisebent' },
  shoulder: { legtoshoulder: 'foottoface', lbhlying: 'foottoface', lbback: 'foottoface', tortoisebent: 'roundsit', tortoiseclasp: 'roundsit' },
  wrist: { insteplift: 'heelsit', insteptowel: 'heelsit' },
  calf: { widestand: 'straddle' },
  thigh: { tortoisebent: 'roundsit', tortoiseclasp: 'roundsit', ...Object.fromEntries(['foottoface', 'legtoshoulder', 'lbhlying', 'lbback'].map((x) => [x, 'cradlelying'])) },
  sitbone: { tortoisebent: 'roundsit', tortoiseclasp: 'roundsit' },
  quad: { ...Object.fromEntries(SPLITS.slice(1).map((x) => [x, 'halfsplit'])), ...Object.fromEntries(BRIDGES.map((x) => [x, 'chestedge'])) },
}

/** Goes on one picture higher while it hurts there. */
export const HIGHER: Partial<Record<Spot, string[]>> = { sitbone: ['middle'], thigh: ['middle'] }

/** Stays, but without the press: that one pushes with what hurts. */
export const NOPUSH: Partial<Record<Spot, string[]>> = { foot: ['heelpull'] }

/** Other words while it hurts there: "butt back" pulls at the sit bone. */
export const SAY: Partial<Record<Spot, Record<string, { how: string; hold: string }>>> = {
  sitbone: {
    middlefloor: { how: 'Hands steady you, slide your feet wider', hold: 'Slide a little wider' },
    middlemid: { how: 'Down on your forearms, slide your feet wider', hold: 'Slide a little wider' },
    middlehalf: { how: 'On your forearms, slide your feet wider', hold: 'Slide a little wider' },
    middlelow: { how: 'Hips low, legs in one line', hold: 'Hips down, sink' },
  },
}

/** A knee lies on the floor in these: what hurts there is often only the hard floor. */
export const kneels = (id: string) => KNEELING.includes(id) || FOOTHELD.includes(id) || ['halfsplit', 'splitfloor', 'splitblocks', 'splitmid', 'splithalf'].includes(id)

/** Sore, and where: only what pulls there at least half of its time is made softer. */
export const PARTS: { id: Part; name: string; pulls: Muscle[] }[] = [
  { id: 'behind', name: 'Back of the legs', pulls: ['ham', 'hip', 'calf'] },
  { id: 'inner', name: 'Inner thighs', pulls: ['add'] },
  { id: 'front', name: 'Front of the legs', pulls: ['hipflex', 'quad'] },
  { id: 'upper', name: 'Upper body', pulls: ['shoulder', 'chest', 'upback', 'back', 'twist', 'neck', 'strong', 'wrist'] },
]

/** The one of these places because of which an exercise rests, if there is one. */
export const restsFor = (all: Hurt[], id: string): Spot | undefined => all.find((x) => OUT[x.spot].includes(id) || x.not?.includes(id))?.spot

/** Days without what pulls there, longer after something sudden or a pop. */
export const REST = 7
export const LONGREST = 28
/** The same place once more so soon after it was quiet: a longer rest than the first time. */
export const TWICE = { within: 56, rest: 14 }
