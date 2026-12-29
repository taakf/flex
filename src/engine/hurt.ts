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

const SPLITS = ['halfsplit', 'splitfloor', 'splitmid', 'splithalf', 'splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth']
const MIDDLES = ['middlefloor', 'middlemid', 'middlehalf', 'middlelow', 'middle', 'middleover']
const WIDE = ['widestand', 'straddle', 'machine', 'pancake', 'pancakeflat']
const FOLDS = ['jackknife', 'pikefold', 'ploughbed', 'kneesears']
/** The back rounds with bent knees: nothing for the backs of the legs to do. */
const ROUND = ['roundsit', 'lyingcurl', 'garland']
const BEHIND = ['lbhlying', 'lbh2', 'lbback', 'halfknot', 'knot']
const TORTOISES = ['tortoisebent', 'tortoiseclasp']
const BRIDGES = ['bridgeup', 'bridge', 'bridgelong', 'bridgeclose', 'wallwalk', 'dropback', 'standup']
const DEEPBACK = ['scorpion', 'standscorpion', 'needle', 'forearmscorpion']
const STANDS = ['cheststandwall', 'cheststand', 'cheststandfloor']
/** The weight is on a knee, or the knee is bent all the way under it. */
const KNEELING = ['lungelong', 'puppy', 'puppychin', 'chesthang', 'frog', 'halffrog', 'heelsit', 'insteplift', 'instephigh']
const PIGEONS = ['pigeon', 'pigeonfar']
const PASTFLAT = ['splitlow', 'split', 'oversplitback', 'oversplit', 'oversplitboth']

/** Where going on costs months: as long as one of these hurts no leg goes up, none goes behind the head, and nobody is asked for more. With all the others only what pulls there rests. */
export const STRICT: Spot[] = ['sitbone', 'hip', 'knee', 'back', 'neck']
/** A muscle that aches after hard work is fine in a day or two: it is asked about the next day, not after a week. */
export const MUSCLES: Spot[] = ['groin', 'thigh', 'quad', 'calf']
/** These say nothing about the legs: a second one of them does not mean that it was too much for all of it. */
export const APART: Spot[] = ['shoulder', 'wrist', 'foot']

/** What stays out. */
export const OUT: Record<Spot, string[]> = {
  // the front foot further forward bends that hip deeper: the easier pigeon goes on
  sitbone: [...FOLDS, ...SPLITS, ...WIDE, ...BEHIND, ...TORTOISES, 'pigeonfar', 'foottoface', 'legtoshoulder', 'needle'],
  // a pinch there comes from bending the hip deeply, a pull from stretching it: both kinds rest
  hip: ['lungelong', 'sidequad', ...SPLITS.slice(1), ...MIDDLES, 'machine', 'widestand', 'pancake', 'pancakeflat', ...FOLDS, 'lyingcurl', 'garland', ...TORTOISES, ...PIGEONS, 'foottoface', 'legtoshoulder', ...BEHIND, 'standscorpion', 'needle', 'frog', 'halffrog'],
  // a leg behind the head opens the hip as far as it goes, too
  groin: ['frog', 'halffrog', ...MIDDLES, ...WIDE, 'roundsit', 'garland', ...TORTOISES, ...PIGEONS, 'foottoface', 'legtoshoulder', ...BEHIND, ...PASTFLAT],
  // nothing that kneels on it, bends it all the way, twists it or pushes it inwards. In a front split the back knee lies on the floor under her weight
  knee: [...KNEELING, 'sidequad', 'jackknife', ...SPLITS, ...MIDDLES, 'machine', 'roundsit', 'garland', ...PIGEONS, 'foottoface', 'legtoshoulder', 'tortoiseclasp', ...BEHIND, ...BRIDGES, 'scorpion', 'standscorpion'],
  back: [...FOLDS, ...ROUND, 'widestand', 'lungelong', ...SPLITS.slice(1), ...BRIDGES, ...DEEPBACK, ...STANDS, 'chestpillow', 'chestedge', ...TORTOISES, ...PIGEONS, 'foottoface', 'legtoshoulder', ...BEHIND],
  neck: [...BRIDGES, ...DEEPBACK, ...STANDS, ...BEHIND, 'ploughbed', 'kneesears', 'roundsit', 'chinlift', 'chestpillow', 'chestedge', 'puppychin', 'forearmstand'],
  shoulder: [...BRIDGES, ...DEEPBACK, ...STANDS, 'puppy', 'puppychin', 'chesthang', 'chestedge', 'forearmstand', 'wrists', 'chestpillow', 'legtoshoulder', ...TORTOISES, ...BEHIND],
  wrist: [...BRIDGES, 'wrists', 'insteplift', 'instephigh'],
  foot: ['heelsit', 'insteplift', 'instephigh', 'airpoint', 'garland'],
  // whatever makes the back of a straight leg longer; with bent knees the hips go on
  thigh: [...FOLDS, ...SPLITS, ...WIDE, ...TORTOISES, 'foottoface', 'legtoshoulder', ...BEHIND, 'needle'],
  // the hip opened to the front, the knee bent all the way, or both: that muscle crosses both joints
  quad: ['lungelong', 'sidequad', ...SPLITS.slice(1), ...BRIDGES, ...DEEPBACK, 'cheststandfloor', 'heelsit', 'insteplift', 'instephigh'],
  // it crosses the knee: a straight leg with the foot pulled up or flat on the floor makes it long. Sitting on the heels presses it, pointing hard tenses it
  // and on the towels the leg lies on it
  calf: ['halfsplit', 'widestand', 'pikefold', 'ploughbed', 'garland', 'heelsit', 'insteplift', 'instephigh', 'airpoint', 'oversplit', 'oversplitboth', 'middleover'],
}

/** One leg, lying on the back: the floor carries the back, and the knee carries no weight. */
const ONLEG = Object.fromEntries([...PIGEONS, 'foottoface', 'legtoshoulder', 'lbhlying', 'lbback'].map((x) => [x, 'figure4']))
/** What comes in its place; without an entry nothing does. */
export const INSTEAD: Partial<Record<Spot, Record<string, string>>> = {
  back: { jackknife: 'halfsplit', pikefold: 'halfsplit', ...Object.fromEntries(SPLITS.slice(1).map((x) => [x, 'halfsplit'])), ...ONLEG },
  hip: { ...Object.fromEntries([...SPLITS.slice(1), 'jackknife', 'pikefold'].map((x) => [x, 'halfsplit'])), ...Object.fromEntries([...MIDDLES, 'widestand', 'pancake', 'pancakeflat'].map((x) => [x, 'straddle'])), ...ONLEG },
  // nothing for a leg behind the head: whatever turns the hip out pulls at the same place
  groin: { ...Object.fromEntries(PASTFLAT.map((x) => [x, 'splitmid'])), garland: 'lyingcurl' },
  // straight legs, sitting or lying: the backs of the legs and the inner thighs go on without the knee
  knee: {
    jackknife: 'pikefold', ...Object.fromEntries(SPLITS.map((x) => [x, 'pikefold'])), ...Object.fromEntries(MIDDLES.map((x) => [x, 'straddle'])), puppy: 'chestpillow', puppychin: 'chestpillow', chesthang: 'chestpillow',
    ...Object.fromEntries([...BRIDGES, 'scorpion', 'standscorpion'].map((x) => [x, 'chestedge'])), ...ONLEG, roundsit: 'lyingcurl', garland: 'lyingcurl',
    tortoiseclasp: 'tortoisebent', lbh2: 'tortoisebent', halfknot: 'tortoisebent', knot: 'tortoisebent',
  },
  neck: { puppychin: 'puppy', roundsit: 'lyingcurl', ploughbed: 'lyingcurl', kneesears: 'lyingcurl', lbhlying: 'legtoshoulder', lbback: 'legtoshoulder', lbh2: 'tortoisebent', halfknot: 'tortoisebent', knot: 'tortoisebent' },
  shoulder: { legtoshoulder: 'foottoface', lbhlying: 'foottoface', lbback: 'foottoface', tortoisebent: 'roundsit', tortoiseclasp: 'roundsit' },
  wrist: { insteplift: 'heelsit', instephigh: 'heelsit' },
  calf: { widestand: 'straddle', garland: 'lyingcurl', oversplit: 'split', oversplitboth: 'split', middleover: 'middle' },
  foot: { garland: 'lyingcurl' },
  thigh: { tortoisebent: 'roundsit', tortoiseclasp: 'roundsit', ...Object.fromEntries(['foottoface', 'legtoshoulder', 'lbhlying', 'lbback'].map((x) => [x, 'pigeon'])) },
  sitbone: { tortoisebent: 'roundsit', tortoiseclasp: 'roundsit', pigeonfar: 'pigeon' },
  quad: { ...Object.fromEntries(SPLITS.slice(1).map((x) => [x, 'halfsplit'])), ...Object.fromEntries(BRIDGES.map((x) => [x, 'chestedge'])) },
}

/** Goes on one picture higher while it hurts there. */
export const HIGHER: Partial<Record<Spot, string[]>> = { sitbone: ['middle'], thigh: ['middle'] }

/** Other words while it hurts there: "butt back" pulls at the sit bone. */
export const SAY: Partial<Record<Spot, Record<string, { how: string; hold: string; tip: undefined }>>> = {
  sitbone: {
    middlefloor: { how: 'Hands steady you, slide your feet wider', hold: 'Slide a little wider', tip: undefined },
    middlemid: { how: 'Down on your forearms, slide your feet wider', hold: 'Slide a little wider', tip: undefined },
    middlehalf: { how: 'On your forearms, slide your feet wider', hold: 'Slide a little wider', tip: undefined },
    middlelow: { how: 'Hips low, legs in one line', hold: 'Hips down, sink', tip: undefined },
  },
}

/** A knee lies on the floor in these: what hurts there is often only the hard floor. */
export const kneels = (id: string) => KNEELING.includes(id) || ['halfsplit', 'splitfloor', 'splitmid', 'splithalf'].includes(id)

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
/** A dull ache in a muscle: until tomorrow, then day by day, and from the fourth day on like everything else. */
export const ACHE = 1
export const BRIEF = 3
export const LONGREST = 28
/** What is left when nearly everything rests: a minute of each that hurts nowhere, and the ladder it belongs to. */
export const CALM: [id: string, track: string][] = [['lungelong', 'hipflex'], ['halfsplit', 'half'], ['straddle', 'straddle'], ['lyingcurl', 'lying'], ['roundsit', 'round'], ['figure4', 'hips'], ['sidequad', 'hipflex'], ['heelsit', 'instep']]
/** The same place once more so soon after it was quiet: a longer rest than the first time. */
export const TWICE = { within: 56, rest: 14 }
