import type { Session, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   Every ladder starts at its first picture and ends at the goal.
   Reasons and sources: docs/PROGRAM.md */

const tracks: Track[] = [
  { id: 'open', title: 'Leg up', grow: [40, 40, 40], levels: [{ ex: 'legup', ready: '' }] },

  // ── A ──────────────────────────────────────────────────────────────────────
  { id: 'front', title: 'Front split', cold: 3, grow: [30, 45, 60], levels: [
    { ex: 'halfsplit', ready: 'Your lower ribs touch the straight leg.' },
    { ex: 'longlunge', ready: 'You can straighten the front knee down there.' },
    { ex: 'splithands', ready: 'A folded pillow fits snugly under your thigh.' },
    { ex: 'splitlow', sure: true, ready: 'The pillow is squashed flat.' },
    { ex: 'split', sure: true, ready: 'You sit flat on the floor and breathe calmly.' },
    { ex: 'splitup', sure: true, ready: 'You sit tall with no hands, on both sides.' },
    { ex: 'oversplitback', sure: true, grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch the floor again.' },
    { ex: 'oversplit', sure: true, grow: [20, 25, 30], rest: 'split', ready: 'Your hips touch down and your knee feels nothing.' },
    { ex: 'oversplitboth', sure: true, grow: [20, 25, 30], rest: 'split', ready: '' },
  ] },
  { id: 'hipflex', title: 'Front of the hips', cold: 2, grow: [30, 45, 60], levels: [
    // one more set here: sitting all day makes this the tight end of the front split
    { ex: 'lunge', sets: 3, grow: [30, 40, 45], ready: 'It hardly pulls, even with your glutes tight.' },
    { ex: 'lungereach', ready: 'You reach over without arching your back.' },
    { ex: 'lungefoot', ready: 'Your heel almost touches your glutes.' },
    { ex: 'couch', ready: 'You kneel tall with your heel at your glutes.' },
    { ex: 'reachback', sure: true, grow: [20, 30, 30], ready: 'Your fingers reach your foot.', needs: [['back', 1], ['shoulders', 1]] },
    { ex: 'lungehead', sure: true, grow: [20, 25, 30], ready: '' },
  ] },
  { id: 'shoulders', title: 'Shoulders and chest', grow: [30, 45, 45], levels: [
    { ex: 'puppy', ready: 'Your forehead rests and your armpits sink.' },
    { ex: 'puppybed', ready: 'Your chest hangs below the edge.' },
    { ex: 'puppychin', sure: true, ready: '' },
  ] },
  { id: 'back', title: 'Backbend', grow: [30, 45, 60], levels: [
    { ex: 'cobra', first: 'hiplift', grow: [28, 42, 56], ready: 'You lift high without pinching your low back.' },
    { ex: 'camel', first: 'hiplift', grow: [27, 36, 45], prep: 'wrists', ready: 'You lean far back and come up easily.' },
    { ex: 'halfbridge', sure: true, prep: 'wrists', ready: 'Your head floats for a whole breath.', needs: [['shoulders', 1]] },
    { ex: 'bridgeup', sure: true, prep: 'wrists', ready: 'Your arms get straight.' },
    { ex: 'bridge', sure: true, prep: 'wrists', ready: 'You breathe calmly on straight arms.' },
    { ex: 'bridgelong', sure: true, prep: 'wrists', ready: 'Your arms point straight up from the floor.' },
    { ex: 'bridgeclose', sure: true, prep: 'wrists', ready: 'You can walk your hands in once more.' },
    { ex: 'scorpion', sure: true, grow: [15, 20, 30], ready: 'Your feet rest on your head.' },
    { ex: 'standscorpion', sure: true, prep: 'wrists', ready: 'You hold your foot steadily.', needs: [['hipflex', 5], ['front', 3]] },
    { ex: 'needle', sure: true, prep: 'wrists', ready: '', needs: [['front', 4]] },
  ] },
  { id: 'stand', title: 'Chest stand', grow: [15, 20, 30], levels: [
    { ex: 'forearmdog', grow: [20, 30, 30], ready: 'Your head never drops.' },
    { ex: 'forearmstand', sure: true, ready: 'Your feet leave the wall for a breath.', needs: [['shoulders', 1]] },
    { ex: 'cheststandwall', sure: true, prep: 'chinlift', ready: 'Your feet leave the wall for a breath.', needs: [['back', 5], ['shoulders', 2], ['neck', 3]] },
    { ex: 'cheststand', sure: true, prep: 'chinlift', grow: [10, 15, 15], ready: 'You breathe calmly up there.' },
    { ex: 'forearmscorpion', sure: true, grow: [10, 10, 15], ready: '' },
  ] },
  { id: 'ankle', title: 'Deep squat', grow: [30, 45, 45], levels: [
    { ex: 'anklerock', ready: 'Your knee goes far past your toes.' },
    { ex: 'squathold', ready: 'You barely need to hold on.' },
    { ex: 'squat', sure: true, ready: '' },
  ] },
  { id: 'point', title: 'Pointed feet', grow: [32, 40, 40], levels: [
    { ex: 'pointhold', ready: 'Your toes stay long, no cramp.' },
    { ex: 'heelraise', ready: '' },
  ] },
  { id: 'lift', title: 'Active legs', grow: [24, 32, 40], levels: [
    { ex: 'leghold', ready: 'Your leg stays up and you stand straight.' },
    { ex: 'legside', ready: 'Your leg stays up and you stand straight.' },
    { ex: 'splitlift', ready: '', needs: [['front', 3]] },
  ] },
  { id: 'bow', title: 'Strong legs', grow: [30, 36, 36], levels: [{ ex: 'deadlift', ready: '' }] },
  { id: 'lean', title: 'Strong thighs', grow: [30, 36, 42], levels: [{ ex: 'leanback', ready: '' }] },
  { id: 'cross', title: 'Hips, both ways', grow: [30, 30, 30], levels: [
    { ex: 'figure4', ready: 'Your shin comes close to your chest.' },
    { ex: 'ninety', ready: '' },
  ] },
  { id: 'twist', title: 'Twist', grow: [30, 30, 30], levels: [
    { ex: 'twist', ready: 'Your shoulder and knees both rest.' },
    { ex: 'chestroll', ready: 'Your chest opens without strain.' },
    { ex: 'seattwist', ready: '' },
  ] },

  // ── B ──────────────────────────────────────────────────────────────────────
  { id: 'middle', title: 'Middle split', cold: 3, grow: [30, 45, 60], levels: [
    { ex: 'frog', ready: 'Your belly is almost on the floor.' },
    { ex: 'halffrog', ready: 'The straight leg almost lies on the floor.' },
    { ex: 'middlehands', ready: 'Your forearms rest on the floor.' },
    { ex: 'middlelow', sure: true, ready: 'The pillow is squashed flat.' },
    { ex: 'middle', sure: true, ready: 'You rest there and breathe calmly.' },
    { ex: 'middleover1', sure: true, grow: [20, 25, 30], rest: 'middle', ready: 'Your hips touch the floor again.' },
    { ex: 'middleover', sure: true, grow: [20, 25, 30], rest: 'middle', ready: '' },
  ] },
  { id: 'straddle', title: 'Wide fold', grow: [30, 45, 60], levels: [
    { ex: 'straddle', ready: 'Your elbows almost reach the floor.' },
    { ex: 'pancake', ready: 'Your belly touches the floor.' },
    { ex: 'pancakeflat', sure: true, ready: '' },
  ] },
  { id: 'hips', title: 'Legs behind head', cold: 2, grow: [30, 45, 60], levels: [
    { ex: 'figure4', ready: 'Your shin comes close to your chest.' },
    { ex: 'pigeon', ready: 'Your chest rests on your shin.' },
    { ex: 'cradle', ready: 'Your shin is level and close to your chest.' },
    { ex: 'foottoface', sure: true, grow: [20, 30, 45], ready: 'Your foot touches your forehead.' },
    { ex: 'legtoshoulder', sure: true, grow: [20, 30, 45], ready: 'Your knee stays hooked by itself.' },
    { ex: 'lbhlying', sure: true, grow: [15, 20, 30], rest: 'cradle', ready: 'You breathe freely, on both sides.', needs: [['fold', 3], ['neck', 2]] },
    { ex: 'lbh', sure: true, grow: [10, 20, 30], rest: 'cradle', ready: 'You sit tall with free hands.', needs: [['neck', 3]] },
    { ex: 'bothshoulders', sure: true, grow: [15, 20, 30], rest: 'cradle', ready: 'Your ankles rest on top of your head.' },
    { ex: 'lbh2', sure: true, grow: [10, 20, 30], rest: 'cradle', ready: '' },
  ] },
  // `shift`: a leg behind the head and the plough never meet in one session, the neck carries only one of them
  { id: 'fold', title: 'Deep front fold', cold: 3, shift: 1, grow: [30, 45, 60], levels: [
    { ex: 'roundfold', ready: 'Your chest stays down with almost straight legs.' },
    { ex: 'rolldown', ready: 'Your palms lie flat on the floor.' },
    { ex: 'lyingpike', ready: 'Your shins reach your face, knees straight.' },
    { ex: 'pikefold', ready: 'Your chest rests on your legs.' },
    { ex: 'ploughbed', sure: true, prep: 'necklift', grow: [20, 30, 45], rest: 'pikefold', ready: 'It feels light and your neck is quiet.', needs: [['neck', 2]] },
    { ex: 'plough', sure: true, prep: 'necklift', grow: [20, 30, 45], rest: 'pikefold', ready: 'Your toes rest and you breathe easily.' },
    { ex: 'kneesears', sure: true, prep: 'necklift', grow: [20, 30, 45], rest: 'pikefold', ready: 'Your shins rest on the floor.' },
    { ex: 'frontbend', sure: true, prep: 'necklift', grow: [15, 20, 30], rest: 'pikefold', ready: '' },
  ] },
  { id: 'instep', title: 'Top of the feet', grow: [30, 45, 60], levels: [
    { ex: 'heelsit', ready: 'You sit all the way down, no pressure.' },
    { ex: 'insteplift', sure: true, grow: [20, 25, 30], ready: 'Your knees lift easily.' },
    { ex: 'kneelpoint', sure: true, ready: '' },
  ] },
  { id: 'toes', title: 'Toes', grow: [30, 45, 60], levels: [
    { ex: 'toesit', ready: 'You sit with your full weight.' },
    { ex: 'demipointe', grow: [20, 30, 45], ready: '' },
  ] },
  { id: 'inner', title: 'Strong inner legs', grow: [25, 30, 40], levels: [{ ex: 'copenhagen', ready: '' }] },
  { id: 'core', title: 'Strong belly', grow: [30, 40, 40], levels: [
    { ex: 'leglifts', ready: 'Both heels stay up for five seconds.' },
    { ex: 'hollow', ready: '' },
  ] },
  { id: 'neck', title: 'Neck', grow: [20, 30, 30], levels: [
    { ex: 'necklift', ready: 'It feels easy, your jaw is relaxed.' },
    { ex: 'neckhang', ready: 'Your chin rests on your chest.' },
    { ex: 'neckside', ready: 'Both sides feel the same.' },
    { ex: 'chinlift', ready: '' },
  ] },
  { id: 'side', title: 'Side bend', grow: [20, 30, 30], levels: [
    { ex: 'sidebend', ready: 'You make one long curve.' },
    { ex: 'straddleside', ready: '' },
  ] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    { tracks: ['open'], sets: 1 },
    { tracks: ['bow', 'lift', 'lean', 'lift'], sets: 1, from: 5 },
    { tracks: ['hipflex'], sets: 2, press: true, short: 30 },
    { tracks: ['front'], sets: 2, press: true, short: 60 },
    { tracks: ['shoulders'], sets: 2, short: 60 },
    { tracks: ['back'], sets: 2 },
    { tracks: ['stand'], sets: 1, from: 5 },
    { tracks: ['ankle'], sets: 1, from: 5 },
    { tracks: ['point'], sets: 1, from: 5, joined: true },
    { tracks: ['cross', 'twist'], sets: 1, from: 5 },
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    { tracks: ['open'], sets: 1 },
    { tracks: ['neck'], sets: 1, from: 5 },
    { tracks: ['side'], sets: 1, from: 5, joined: true },
    { tracks: ['inner', 'core'], sets: 1, from: 5 },
    { tracks: ['middle'], sets: 3, press: true, short: 90 },
    { tracks: ['instep'], sets: 1 },
    { tracks: ['toes'], sets: 1, joined: true },
    { tracks: ['straddle'], sets: 2 },
    { tracks: ['hips'], sets: 2, press: true, short: 45 },
    { tracks: ['fold'], sets: 2, short: 60 },
  ] },
]

/** The six main goals, most important first. The rest of the ladders support them. */
export const GOALS = ['front', 'middle', 'hips', 'fold', 'instep', 'back']