import type { Grow, Session, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   One rule decides what is in here: the most range per minute. So there are only stretches, one for each part
   of the body a goal needs, and wherever it is possible one that opens both legs, or two parts, at once.
   Every ladder starts at its first picture and ends at the goal. Reasons and sources: docs/PROGRAM.md */

const FULL: Grow = [30, 45, 60]

/** Past flat with both legs up, a split goes on one folded blanket at a time. */
const HIGHER = { ask: 'One more blanket', cue: '# blankets under each leg, hands take weight' }

const tracks: Track[] = [
  // ── A ──────────────────────────────────────────────────────────────────────
  // `shift`: foot to head and the split past flat take turns, the hip flexors get only one of them in a session
  { id: 'hipflex', title: 'Front of the hips', goal: 'the front split', cold: 1, shift: 1, grow: FULL, levels: [
    { ex: 'lungereach', ready: 'You reach over without arching your back.' },
    // the lunge stays, every second time: it is the one a trial tested and most coaches use for the split
    { ex: 'couch', rest: 'lungereach', ready: 'You kneel tall with your heel at your glutes.' },
    { ex: 'reachback', ready: 'Your fingers reach your foot.', needs: [['back', 3], ['shoulders', 1]] },
    { ex: 'lungehead', sets: 2, grow: [20, 30, 45], rest: 'couch', ready: '', needs: [['front', 3]] },
  ] },
  { id: 'hams', title: 'Back of the legs', goal: 'the front split', grow: FULL, levels: [{ ex: 'halfsplit', ready: '' }] },
  // the split itself from the first day on, only high: the two stretches before it open its two halves
  { id: 'front', title: 'Front split', goal: 'the front split', cold: 1, grow: FULL, levels: [
    { ex: 'splithands', ready: 'A folded pillow fits snugly under your thigh.' },
    { ex: 'splitlow', ready: 'The pillow is squashed flat.' },
    // not only when it is flat: the first leg on a blanket is what closes the last gap
    { ex: 'split', ready: 'Your hips are two fingers from the floor.' },
    { ex: 'oversplitback', sets: 3, grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch the floor.' },
    { ex: 'oversplit', sets: 3, grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch down and your knee feels nothing.' },
    // from here on it only gets higher: 3 to 4 cm at a time, about a month on each
    { ex: 'oversplitboth', sets: 3, grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch the floor again.', higher: HIGHER },
  ] },
  { id: 'shoulders', title: 'Shoulders and chest', goal: 'backbends', grow: FULL, levels: [
    { ex: 'puppybed', ready: 'Your chest hangs below the edge.' },
    { ex: 'puppy', ready: 'Your forehead rests on the floor.' },
    { ex: 'puppychin', ready: '' },
  ] },
  { id: 'back', title: 'Backbend', goal: 'backbends', grow: FULL, levels: [
    { ex: 'chestpillow', sets: 1, ready: 'Your head rests on the floor, nothing pinches.' },
    { ex: 'chestedge', sets: 1, ready: 'Your hands rest on the floor.' },
    // the first push-up starts where the hands already are, on the edge of the bed: the easy way for stiff shoulders
    { ex: 'bridgeup', prep: 'wrists', ready: 'Your arms are straight, shoulders above your hands.' },
    { ex: 'bridge', prep: 'wrists', ready: 'You breathe calmly on straight arms.', needs: [['shoulders', 1]] },
    { ex: 'bridgelong', prep: 'wrists', ready: 'Your arms point straight up from the floor.' },
    { ex: 'bridgeclose', prep: 'wrists', ready: 'You can walk your hands in once more.' },
    // the standing one needs the bridge and the split, not the feet on the head: those go on in the turns between
    { ex: 'scorpion', grow: [15, 20, 30], ready: 'Your toes come close to your head.' },
    { ex: 'standscorpion', rest: 'scorpion', ready: 'You hold your foot steadily.', needs: [['hipflex', 3]] },
    { ex: 'needle', rest: 'scorpion', ready: '' },
  ] },
  // joins after the bridge, with the forearm stand: the legs are up, but nothing is on the neck yet.
  // the question that follows is about the puppy, because that is what the chest stand waits for
  { id: 'stand', title: 'Chest stand', goal: 'the chest stand', grow: [15, 20, 30], levels: [
    { ex: 'forearmstand', ready: 'Your chest and chin rest on the floor, neck quiet.', needs: [['back', 4]] },
    { ex: 'cheststandwall', prep: 'chinlift', ready: 'Your feet leave the wall for a breath.', needs: [['shoulders', 2]] },
    { ex: 'cheststand', prep: 'chinlift', grow: [10, 15, 15], ready: 'You breathe calmly up there.' },
    { ex: 'forearmscorpion', grow: [10, 10, 15], ready: '' },
  ] },

  // ── B ──────────────────────────────────────────────────────────────────────
  // the split itself from the first day on, only high: the wide fold before it opens the inner thighs
  { id: 'middle', title: 'Middle split', goal: 'the middle split', cold: 1, grow: FULL, levels: [
    { ex: 'middlehands', ready: 'A folded pillow fits snugly under your hips.' },
    { ex: 'middlelow', ready: 'The pillow is squashed flat.' },
    // the legs have to be named: whoever sits upright has the hips on the floor at any width
    { ex: 'middle', ready: 'Your legs make one line, hips two fingers from the floor.' },
    { ex: 'middleover1', grow: [20, 25, 30], rest: 'middle', ready: 'Your legs make one line, hips down, knee feels nothing.' },
    { ex: 'middleover', grow: [20, 25, 30], rest: 'middle', ready: 'Your legs make one line and your hips touch the floor.', higher: HIGHER },
  ] },
  { id: 'straddle', title: 'Wide fold', goal: 'the middle split', grow: FULL, levels: [
    { ex: 'straddle', ready: 'Your elbows almost reach the floor.' },
    { ex: 'pancake', ready: 'Your belly touches the floor.' },
    { ex: 'pancakeflat', ready: '' },
  ] },
  // `shift`: a leg behind the head and the plough never meet in one session, the neck carries only one of them
  { id: 'fold', title: 'Deep front fold', goal: 'the deep front fold', cold: 2, shift: 1, grow: FULL, levels: [
    { ex: 'jackknife', ready: 'Your chest stays on your thighs with almost straight knees.' },
    { ex: 'pikefold', ready: 'Your belly rests on your thighs.' },
    // the plough with the shins on the bed needs a round back, not straight legs: stiff people start there too
    { ex: 'lyingpike', prep: 'headpress', ready: 'Your feet reach past your head, even with bent knees.' },
    { ex: 'ploughbed', prep: 'headpress', sets: 3, grow: [20, 30, 45], rest: 'lyingpike', ready: 'It feels light and your neck is quiet.' },
    { ex: 'plough', prep: 'headpress', sets: 3, grow: [20, 30, 45], rest: 'lyingpike', ready: 'Your toes rest and you breathe easily.' },
    { ex: 'kneesears', prep: 'headpress', sets: 3, grow: [20, 30, 45], rest: 'lyingpike', ready: 'Your shins rest on the floor.' },
    { ex: 'frontbend', prep: 'headpress', sets: 3, grow: [15, 20, 30], rest: 'lyingpike', ready: '' },
  ] },
  { id: 'hips', title: 'Legs behind head', goal: 'legs behind head', cold: 2, grow: FULL, levels: [
    { ex: 'figure4', ready: 'It feels easy and your knee feels nothing.' },
    { ex: 'pigeon', ready: 'Your forearms rest on the floor.' },
    { ex: 'cradle', ready: 'Your shin is level and close to your chest.' },
    { ex: 'foottoface', ready: 'Your foot comes close to your forehead.' },
    { ex: 'legtoshoulder', ready: 'Your knee stays hooked by itself.' },
    { ex: 'tortoise', ready: 'Your shoulders lie under your knees, chest near the floor.' },
    { ex: 'lbhlying', prep: 'headpress', sets: 3, grow: [15, 20, 30], rest: 'cradle', ready: 'The leg stays low on your neck without hands.', needs: [['fold', 2]] },
    { ex: 'lbh', prep: 'headpress', sets: 3, grow: [10, 20, 30], rest: 'cradle', ready: 'You sit tall with free hands.' },
    { ex: 'lbh2', prep: 'headpress', sets: 3, grow: [10, 20, 30], rest: 'cradle', ready: '' },
  ] },

  // ── both ───────────────────────────────────────────────────────────────────
  { id: 'toes', title: 'Toes', goal: 'flexible feet', grow: FULL, levels: [{ ex: 'toesit', ready: '' }] },
  { id: 'instep', title: 'Top of the feet', goal: 'pointed feet', grow: FULL, levels: [
    { ex: 'heelsit', ready: 'You sit all the way down and breathe calmly.' },
    { ex: 'insteplift', grow: [20, 25, 30], ready: 'Your knees lift easily.' },
    // one foot after the other: these seconds are shared between them
    { ex: 'kneelpoint', grow: [60, 80, 90], ready: '' },
  ] },

  // ── from the fourth month: what no goal waits for, but full-body contortion needs ─────────────────
  { id: 'twist', title: 'Twist', goal: 'full-body contortion', grow: [30, 45, 45], levels: [{ ex: 'twist', ready: '' }] },
  { id: 'side', title: 'Side bend', goal: 'full-body contortion', grow: [30, 45, 45], levels: [{ ex: 'straddleside', ready: '' }] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

/** sessions of one kind until the last slot joins: about four months */
const LATER = 56

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    { tracks: ['hipflex'], sets: 1, press: true, short: 30 },
    // two fingers from the floor, one set of the split itself opens the deeper one: the half split has done its job
    { tracks: ['hams'], sets: 1, press: true, until: ['front', 3] },
    { tracks: ['front'], sets: 2, press: true, short: 60 },
    { tracks: ['toes'], sets: 1 },
    { tracks: ['instep'], sets: 1, joined: true },
    { tracks: ['shoulders'], sets: 2, press: true, short: 60 },
    { tracks: ['back'], sets: 2 },
    { tracks: ['stand'], sets: 1 },
    { tracks: ['twist'], sets: 1, from: LATER },
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    { tracks: ['straddle'], sets: 2, press: true },
    { tracks: ['middle'], sets: 3, press: true, short: 90 },
    { tracks: ['toes'], sets: 1 },
    { tracks: ['instep'], sets: 1, joined: true, short: 60 },
    { tracks: ['fold'], sets: 2, press: true, short: 60 },
    { tracks: ['hips'], sets: 2, press: true, short: 45 },
    { tracks: ['side'], sets: 1, from: LATER },
  ] },
]

/** The six main goals, most important first. The rest of the ladders support them. */
export const GOALS = ['front', 'middle', 'hips', 'fold', 'instep', 'back']