import type { Grow, Session, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   One rule decides what is in here: the most range per minute. So there are only stretches, one for each part
   of the body a goal needs, and wherever it is possible one that opens both legs, or two parts, at once.
   Every ladder starts at its first picture and ends at the goal. Reasons and sources: docs/PROGRAM.md */

const FULL: Grow = [30, 45, 60]

const tracks: Track[] = [
  // ── A ──────────────────────────────────────────────────────────────────────
  { id: 'hipflex', title: 'Front of the hips', goal: 'the front split', cold: 1, grow: FULL, levels: [
    { ex: 'lungereach', ready: 'You reach over without arching your back.' },
    { ex: 'couch', ready: 'You kneel tall with your heel at your glutes.' },
    { ex: 'reachback', grow: [30, 45, 45], ready: 'Your fingers reach your foot.', needs: [['back', 1], ['shoulders', 1]] },
    { ex: 'lungehead', grow: [20, 30, 45], ready: '' },
  ] },
  { id: 'front', title: 'Front split', goal: 'the front split', cold: 2, grow: FULL, levels: [
    { ex: 'longlunge', ready: 'You can straighten the front knee down there.' },
    { ex: 'splithands', ready: 'A folded pillow fits snugly under your thigh.' },
    { ex: 'splitlow', ready: 'The pillow is squashed flat.' },
    { ex: 'split', ready: 'You sit flat and tall without your hands.' },
    { ex: 'oversplitback', grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch the floor again.' },
    { ex: 'oversplit', grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch down and your knee feels nothing.' },
    { ex: 'oversplitboth', grow: [20, 25, 30], rest: 'split', ready: '' },
  ] },
  { id: 'shoulders', title: 'Shoulders and chest', goal: 'backbends', grow: FULL, levels: [
    { ex: 'puppy', ready: 'Your forehead rests on the floor.' },
    { ex: 'puppybed', ready: 'Your chest hangs below the edge.' },
    { ex: 'puppychin', ready: '' },
  ] },
  { id: 'back', title: 'Backbend', goal: 'backbends', grow: FULL, levels: [
    { ex: 'chestpillow', sets: 1, ready: 'Your head rests on the floor, nothing pinches.' },
    { ex: 'camel', sets: 1, grow: [27, 45, 63], ready: 'You lean far back and come up easily.' },
    { ex: 'halfbridge', prep: 'wrists', ready: 'Your head floats for a whole breath.', needs: [['shoulders', 1]] },
    { ex: 'bridgeup', prep: 'wrists', ready: 'Your arms get straight.' },
    { ex: 'bridge', prep: 'wrists', ready: 'You breathe calmly on straight arms.' },
    { ex: 'bridgelong', prep: 'wrists', ready: 'Your arms point straight up from the floor.' },
    { ex: 'bridgeclose', prep: 'wrists', ready: 'You can walk your hands in once more.' },
    { ex: 'scorpion', grow: [15, 20, 30], ready: 'Your feet rest on your head.' },
    { ex: 'standscorpion', ready: 'You hold your foot steadily.', needs: [['hipflex', 3], ['front', 2]] },
    { ex: 'needle', ready: '', needs: [['front', 3]] },
  ] },
  // joins after the bridge, when the shoulders and the neck are ready to carry
  { id: 'stand', title: 'Chest stand', goal: 'the chest stand', grow: [15, 20, 30], levels: [
    { ex: 'cheststandwall', prep: 'chinlift', ready: 'Your feet leave the wall for a breath.', needs: [['back', 5], ['shoulders', 2], ['neck', 1]] },
    { ex: 'cheststand', prep: 'chinlift', grow: [10, 15, 15], ready: 'You breathe calmly up there.' },
    { ex: 'forearmstand', ready: 'Your feet leave the wall for a breath.' },
    { ex: 'forearmscorpion', grow: [10, 10, 15], ready: '' },
  ] },

  // ── B ──────────────────────────────────────────────────────────────────────
  // from the second picture on, the first set stays the frog: it opens, then comes the real shape
  { id: 'middle', title: 'Middle split', goal: 'the middle split', cold: 2, grow: FULL, levels: [
    { ex: 'frog', sets: 2, ready: 'You rest on your forearms and breathe calmly.' },
    { ex: 'middlehands', first: 'frog', ready: 'Your forearms rest on the floor.' },
    { ex: 'middlelow', first: 'frog', ready: 'The pillow is squashed flat.' },
    { ex: 'middle', first: 'frog', ready: 'You rest there and breathe calmly.' },
    { ex: 'middleover1', first: 'middle', grow: [20, 25, 30], rest: 'middle', ready: 'Your hips touch the floor again.' },
    { ex: 'middleover', first: 'middle', grow: [20, 25, 30], rest: 'middle', ready: '' },
  ] },
  { id: 'straddle', title: 'Wide fold', goal: 'the middle split', grow: FULL, levels: [
    { ex: 'straddle', ready: 'Your elbows almost reach the floor.' },
    { ex: 'pancake', ready: 'Your belly touches the floor.' },
    { ex: 'pancakeflat', ready: '' },
  ] },
  // `shift`: a leg behind the head and the plough never meet in one session, the neck carries only one of them
  { id: 'fold', title: 'Deep front fold', goal: 'the deep front fold', cold: 2, shift: 1, grow: FULL, levels: [
    { ex: 'roundfold', ready: 'Your chest stays down with half straight knees.' },
    { ex: 'lyingpike', ready: 'Knees straight, your feet reach past your head.' },
    { ex: 'pikefold', ready: 'Your chest rests on your legs.' },
    { ex: 'ploughbed', grow: [20, 30, 45], rest: 'pikefold', ready: 'It feels light and your neck is quiet.', needs: [['neck', 1]] },
    { ex: 'plough', grow: [20, 30, 45], rest: 'pikefold', ready: 'Your toes rest and you breathe easily.' },
    { ex: 'kneesears', grow: [20, 30, 45], rest: 'pikefold', ready: 'Your shins rest on the floor.' },
    { ex: 'frontbend', grow: [15, 20, 30], rest: 'pikefold', ready: '' },
  ] },
  { id: 'hips', title: 'Legs behind head', goal: 'legs behind the head', cold: 2, grow: FULL, levels: [
    { ex: 'figure4', ready: 'It feels easy and your knee feels nothing.' },
    { ex: 'pigeon', ready: 'Your forearms rest on the floor.' },
    { ex: 'cradle', ready: 'Your shin is level and close to your chest.' },
    { ex: 'foottoface', grow: [20, 30, 45], ready: 'Your foot touches your forehead.' },
    { ex: 'legtoshoulder', grow: [20, 30, 45], ready: 'Your knee stays hooked by itself.' },
    { ex: 'lbhlying', grow: [15, 20, 30], rest: 'cradle', ready: 'You breathe freely, on both sides.', needs: [['fold', 2], ['neck', 1]] },
    { ex: 'lbh', grow: [10, 20, 30], rest: 'cradle', ready: 'You sit tall with free hands.' },
    { ex: 'bothshoulders', grow: [15, 20, 30], rest: 'cradle', ready: 'Your ankles rest on top of your head.' },
    { ex: 'lbh2', grow: [10, 20, 30], rest: 'cradle', ready: '' },
  ] },
  { id: 'baby', title: 'Both hips', goal: 'legs behind the head', grow: FULL, levels: [{ ex: 'happybaby', ready: '' }] },
  // joins one picture before the neck has to carry anything
  { id: 'neck', title: 'Neck', goal: 'the deep front fold', grow: [20, 30, 30], levels: [
    { ex: 'neckhang', prep: 'necklift', ready: 'Your chin rests on your chest.', needs: [['fold', 2]] },
    { ex: 'chinlift', prep: 'necklift', ready: '' },
  ] },

  // ── both ───────────────────────────────────────────────────────────────────
  { id: 'toes', title: 'Toes', goal: 'flexible feet', grow: FULL, levels: [
    { ex: 'toesit', ready: 'You sit with your full weight.' },
    { ex: 'demipointe', grow: [20, 30, 45], ready: '' },
  ] },
  { id: 'instep', title: 'Top of the feet', goal: 'pointed feet', grow: FULL, levels: [
    { ex: 'heelsit', ready: 'You sit all the way down and breathe calmly.' },
    { ex: 'insteplift', grow: [20, 25, 30], ready: 'Your knees lift easily.' },
    // one foot after the other: these seconds are shared between them
    { ex: 'kneelpoint', grow: [60, 80, 90], ready: '' },
  ] },

  // ── from the fourth month: what no goal waits for, but full-body contortion needs ─────────────────
  { id: 'twist', title: 'Twist', goal: 'full-body contortion', grow: [30, 45, 45], levels: [{ ex: 'twist', ready: '' }] },
  { id: 'chest', title: 'Chest', goal: 'full-body contortion', grow: [30, 45, 45], levels: [{ ex: 'chestroll', ready: '' }] },
  { id: 'side', title: 'Side bend', goal: 'full-body contortion', grow: [30, 45, 45], levels: [{ ex: 'straddleside', ready: '' }] },
  { id: 'squat', title: 'Deep squat', goal: 'full-body contortion', grow: FULL, levels: [
    { ex: 'squathold', ready: 'You could let go for a breath.' },
    { ex: 'squat', ready: '' },
  ] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

/** sessions of one kind until the last slot joins: about four months */
const LATER = 56

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    { tracks: ['hipflex'], sets: 2, press: true, short: 30 },
    { tracks: ['front'], sets: 2, press: true, short: 60 },
    { tracks: ['toes'], sets: 1 },
    { tracks: ['instep'], sets: 1, joined: true },
    { tracks: ['shoulders'], sets: 2, press: true, short: 60 },
    { tracks: ['back'], sets: 2 },
    { tracks: ['stand'], sets: 1 },
    { tracks: ['twist', 'chest'], sets: 1, from: LATER },
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    { tracks: ['middle'], sets: 3, press: true, short: 90 },
    { tracks: ['toes'], sets: 1 },
    { tracks: ['instep'], sets: 1, joined: true, short: 60 },
    { tracks: ['straddle'], sets: 2, press: true },
    { tracks: ['side', 'squat'], sets: 1, from: LATER },
    { tracks: ['neck'], sets: 1 },
    { tracks: ['fold'], sets: 2, press: true, short: 60 },
    { tracks: ['hips'], sets: 1, press: true },
    { tracks: ['baby'], sets: 2, press: true, short: 60 },
  ] },
]

/** The six main goals, most important first. The rest of the ladders support them. */
export const GOALS = ['front', 'middle', 'hips', 'fold', 'instep', 'back']