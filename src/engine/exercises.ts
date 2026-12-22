import type { Exercise, Muscle } from './types'

/* Every exercise in the app. Name: at most 4 words. Cue: one thing to do, at most 8 words.
   `works` is never shown: it lets the tests count how many minutes each part of the body gets. */

// what can go wrong, and what to do about it: at most 12 words
const KNEEL = 'Knee hurts on the floor? Put a pillow under it.'
const SIT = 'Sit bone hurts or foot tingles? Bend that knee.'
const SPLIT = 'Pain at your sit bone? Come up a little.'
const FOLD = 'Pain at your sit bone? Bend your knees.'
const FROG = 'Knees hurt? Pillow under them, go less deep.'
const PINCH = 'Pinch in your hip? Tip your belly forward.'
const CALVES = 'Under your calves, not your heels.'
const KNEE = 'Pain in your knee? Flex that foot, go less deep.'
const LOWBACK = 'Pinch in your low back? Squeeze your glutes, go less deep.'
const INSTEP = 'Front of your ankle hurts? More weight on your hands.'
const TOE = 'Big toe hurts? More weight on your hands.'
const ARMS = 'Arms tingle? Hands wider, go less deep.'
const NECK = 'Never turn your head. Tingling? Come out slowly.'
const EDGE = 'Neck pinches or arms tingle? Slide back a little.'
const NERVE = 'Neck or arm tingles? Come out slowly.'
const CARRY = 'Risky for your neck. Tingling? Come out slowly.'
const HEELS = 'Imagine your heels sliding apart'

/* Only stretches: whatever does not add range is not in here. The exceptions prepare the wrists and the neck
   before they carry weight (head push, look up, wrist rock), and the forearm stand leads to the forearm scorpion. */
const list: Exercise[] = [
  // ── front of the hips ──────────────────────────────────────────────────────
  { id: 'lungereach', name: 'Lunge and reach', cue: 'Glutes tight, reach up, then lean sideways', risk: KNEEL, sides: true,
    press: ['Try to pull your back knee forward', 'Let go, hips forward'], works: { hipflex: 1, quad: 0.5, side: 0.7 } },
  { id: 'couch', name: 'Shin up the wall', cue: 'Knee by the wall, glutes tight, grow tall', risk: 'Pain in your knee? Move it away from the wall.', sides: true, bed: 'sidequad',
    press: ['Push your foot into the wall', 'Let go, grow taller'], works: { quad: 1, hipflex: 0.9 } },
  { id: 'reachback', name: 'Reach back', cue: 'Shin up the wall, reach back to it', risk: LOWBACK, sides: true, bed: 'sidequad',
    works: { quad: 1, hipflex: 0.8, shoulder: 0.8, upback: 0.6 } },
  { id: 'lungehead', name: 'Foot to head', cue: 'Chest up, then pull your foot in', risk: LOWBACK, sides: true, bed: 'sidequad',
    works: { quad: 1, hipflex: 1, shoulder: 0.6, upback: 0.6 } },
  { id: 'sidequad', name: 'Lying thigh stretch', cue: 'Pull your heel in, keep the knee back', risk: 'Pain in your knee? Pull less.', sides: true,
    press: ['Push your foot into your hand', 'Let go, pull it closer'], works: { quad: 1, hipflex: 0.7 } },

  // ── front split ────────────────────────────────────────────────────────────
  { id: 'halfsplit', name: 'Half split', cue: 'Front leg straight, flat back, chest forward', risk: SIT, sides: true,
    press: ['Press your heel into the floor', 'Let go, chest further'], works: { ham: 1, calf: 0.3 } },
  { id: 'splithands', name: 'High front split', cue: 'Hands on two chairs, both hips face forward', mind: HEELS, risk: SIT, sides: true, bed: 'lungereach',
    press: ['Press both legs into the floor', 'Let go, sink deeper'], works: { ham: 1, hipflex: 0.9 } },
  { id: 'splitlow', name: 'Low front split', cue: 'Pillow under front thigh, both hips face forward', mind: HEELS, risk: SPLIT, sides: true, bed: 'lungereach',
    press: ['Press both legs down', 'Let go, sink deeper'], works: { ham: 1, hipflex: 1 } },
  { id: 'split', name: 'Front split', cue: 'Both hips face forward, sit tall', mind: HEELS, risk: SPLIT, sides: true, bed: 'lungereach',
    press: ['Press both legs down', 'Let go, grow taller'], works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitback', name: 'Split, back leg up', cue: 'Back shin on a folded blanket, hips down', mind: HEELS, risk: SPLIT, sides: true, bed: 'lungereach',
    works: { ham: 0.8, hipflex: 1 } },
  { id: 'oversplit', name: 'Split, front leg up', cue: 'Calf on a folded blanket, that thigh tight', mind: HEELS, risk: 'Your calf lies on it, not your heel.', sides: true, bed: 'lungereach',
    works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitboth', name: 'Front oversplit', cue: 'Hands take weight, thighs tight, sink slowly', mind: HEELS, risk: SPLIT, sides: true, bed: 'lungereach',
    works: { ham: 1, hipflex: 1 } },

  // ── middle split (the frog only in bed, where feet cannot slide) ───────────
  { id: 'frog', name: 'Frog', cue: 'On your forearms, knees wide, hips back', risk: FROG,
    press: ['Press your knees into the floor', 'Let go, sink back'], works: { add: 1 } },
  { id: 'middlehands', name: 'High middle split', cue: 'Lean on your hands, tailbone up, feet apart', risk: 'Pinch in your hip? Turn your knees up.', bed: 'frog',
    press: ['Press your feet into the floor', 'Let go, slide wider'], works: { add: 1 } },
  { id: 'middlelow', name: 'Low middle split', cue: 'Pillow under your hips, legs in one line', risk: PINCH, bed: 'frog',
    press: ['Press your feet into the floor', 'Let go, sink deeper'], works: { add: 1 } },
  { id: 'middle', name: 'Middle split', cue: 'Hips down first, then slowly sit up', risk: PINCH, bed: 'frog',
    press: ['Press your legs down', 'Let go, get heavy'], works: { add: 1 } },
  { id: 'middleover1', name: 'Middle split, leg up', cue: 'Folded blanket under one calf, that thigh tight', risk: CALVES, sides: true, bed: 'frog', works: { add: 1 } },
  { id: 'middleover', name: 'Middle oversplit', cue: 'Folded blankets under both calves, hands take weight', risk: CALVES, bed: 'frog', works: { add: 1 } },

  // ── wide fold ──────────────────────────────────────────────────────────────
  { id: 'straddle', name: 'Wide sit', cue: 'Sit high on pillows, lean from the hips', risk: FOLD, am: 'wallstraddle',
    press: ['Press your heels into the floor', 'Let go, belly further forward'], works: { add: 0.9, ham: 0.7 } },
  { id: 'pancake', name: 'Wide fold', cue: 'Belly goes first, elbows follow', risk: FOLD, am: 'wallstraddle',
    press: ['Press your heels into the floor', 'Let go, belly further forward'], works: { add: 1, ham: 0.8 } },
  { id: 'pancakeflat', name: 'Flat wide fold', cue: 'Belly, chest, then chin down', risk: FOLD, am: 'wallstraddle',
    press: ['Press your heels into the floor', 'Let go, belly further forward'], works: { add: 1, ham: 0.8 } },
  { id: 'wallstraddle', name: 'Legs open, wall', cue: 'Legs up the wall, let them open', works: { add: 0.9 } },

  // ── deep front fold ────────────────────────────────────────────────────────
  { id: 'jackknife', name: 'Jackknife', cue: 'Hold your ankles, chest on thighs, hips up', risk: FOLD, bed: 'roundfold', am: 'halfsplit',
    press: ['Press your heels into the floor', 'Let go, knees straighter'], works: { ham: 1, round: 0.8 } },
  { id: 'roundfold', name: 'Round fold', cue: 'Chest on thighs, slide your heels away', risk: 'Foot tingles? Bend your knees more.', am: 'halfsplit',
    press: ['Press your heels into the floor', 'Let go, slide them further'], works: { round: 1, ham: 0.5, neck: 0.4 } },
  { id: 'lyingpike', name: 'Legs over', cue: 'Head down, pull straight legs over you', risk: FOLD, am: 'halfsplit',
    press: ['Push your legs into your hands', 'Let go, pull them closer'], works: { round: 0.9, ham: 1 } },
  { id: 'pikefold', name: 'Flat fold', cue: 'Belly on your thighs, then chest', risk: FOLD, am: 'halfsplit',
    press: ['Press your heels into the floor', 'Let go, sink lower'], works: { round: 0.6, ham: 1 } },
  { id: 'ploughbed', name: 'Hips over head', cue: 'Blankets under your shoulders, shins on the bed', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, ham: 0.7, neck: 0.5 } },
  { id: 'plough', name: 'Plough', cue: 'Toes close to your head, look up', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, ham: 0.8, neck: 0.6 } },
  { id: 'kneesears', name: 'Knees to ears', cue: 'Weight on your shoulders, let your knees sink', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, neck: 0.8 } },
  { id: 'frontbend', name: 'Deep front fold', cue: 'Breathe out, curl your hips over slowly', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, neck: 0.9 } },

  // ── legs behind the head ───────────────────────────────────────────────────
  { id: 'figure4', name: 'Figure four', cue: 'Ankle on knee, pull that thigh to you', risk: KNEE, sides: true,
    press: ['Push your ankle into your thigh', 'Let go, pull closer'], works: { hip: 1 } },
  { id: 'pigeon', name: 'Pigeon', cue: 'Shin across, pillow under that hip, lean over', risk: KNEE, sides: true,
    press: ['Press your shin into the floor', 'Let go, chest lower'], works: { hip: 1 } },
  { id: 'cradle', name: 'Rock the baby', cue: 'Hug your shin, never twist your foot', risk: KNEE, sides: true,
    press: ['Push your shin into your arms', 'Let go, hug it closer'], works: { hip: 1, ham: 0.4 } },
  { id: 'foottoface', name: 'Foot to face', cue: 'Foot comes up, head stays up', risk: KNEE, sides: true, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  { id: 'legtoshoulder', name: 'Knee over shoulder', cue: 'Push your shoulder under your knee', risk: KNEE, sides: true, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  { id: 'tortoise', name: 'Tortoise', cue: 'Arms under your knees, chest sinks, heels slide', risk: FOLD, am: 'cradle',
    press: ['Press your knees down on your arms', 'Let go, chest lower'], works: { hip: 0.7, ham: 1, round: 0.8 } },
  // never in bed: nobody should fall asleep with a leg behind the head
  { id: 'lbhlying', name: 'Leg behind head', cue: 'Shin low on your neck, press head back', still: true, risk: NERVE, sides: true, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh', name: 'Leg behind head, sitting', cue: 'Shin low, sit tall, press your head back', still: true, risk: NERVE, sides: true, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh2', name: 'Both legs behind head', cue: 'Press your head back, breathe, leave slowly', still: true, risk: NERVE, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7, round: 0.5 } },

  // ── feet and ankles ────────────────────────────────────────────────────────
  { id: 'heelsit', name: 'Sit on your heels', cue: 'Feet straight back, hands on the floor', risk: INSTEP, works: { instep: 1 } },
  { id: 'insteplift', name: 'Knees up', cue: 'Hands behind you, lift your knees a little', risk: INSTEP, bed: 'heelsit', works: { instep: 1 } },
  { id: 'kneelpoint', name: 'Kneeling point', cue: 'Knee up, top of your foot presses down', risk: INSTEP, sides: true, bed: 'heelsit', works: { instep: 1 } },
  { id: 'toesit', name: 'Sit on your toes', cue: 'All toes tucked, sit back on your heels', risk: TOE, works: { toes: 1 } },

  // ── backbends ──────────────────────────────────────────────────────────────
  { id: 'chestpillow', name: 'Chest over a roll', cue: 'Rolled blanket under your shoulder blades', risk: 'Neck pinches? Lift your head with your hands.', works: { upback: 1, shoulder: 0.4, chest: 0.6, back: 0.2 } },
  { id: 'chestedge', name: 'Back over the edge', cue: 'Bed edge under your upper back, arms hang', risk: EDGE, works: { upback: 1, shoulder: 0.8, chest: 0.6, back: 0.4 } },
  { id: 'bridgeup', name: 'Bridge, feet up', cue: 'Start on the edge, push up, arms straight', risk: LOWBACK, tempo: 15, stay: 8, bed: 'chestpillow', works: { back: 0.9, shoulder: 1, strong: 0.5 } },
  { id: 'bridge', name: 'Bridge', cue: 'Push the floor away, chest over your hands', risk: LOWBACK, tempo: 15, stay: 8, bed: 'chestpillow', works: { back: 1, shoulder: 0.9, strong: 0.5 } },
  { id: 'bridgelong', name: 'Long bridge', cue: 'Legs straight, chest past your hands', risk: LOWBACK, tempo: 15, stay: 8, bed: 'chestpillow', works: { back: 1, shoulder: 1 } },
  { id: 'bridgeclose', name: 'Closed bridge', cue: 'Walk your hands in, chest stays open', risk: LOWBACK, tempo: 15, stay: 8, bed: 'chestpillow', works: { back: 1, shoulder: 0.6 } },
  { id: 'scorpion', name: 'Feet to head', cue: 'Chest up first, then feet to head', still: true, risk: LOWBACK, bed: 'chestpillow', works: { back: 1, quad: 0.5, upback: 0.6 } },
  { id: 'standscorpion', name: 'Scorpion', cue: 'Near a wall, press your foot up', risk: LOWBACK, sides: true, tempo: 14, stay: 6, bed: 'chestpillow', works: { back: 1, hipflex: 0.8, quad: 0.6, shoulder: 0.7 } },
  { id: 'needle', name: 'Needle', cue: 'Near a wall, straighten your leg up', risk: LOWBACK, sides: true, tempo: 14, stay: 6, bed: 'chestpillow', works: { back: 1, hipflex: 1, ham: 0.8, shoulder: 0.6 } },

  // ── shoulders and chest ────────────────────────────────────────────────────
  { id: 'puppy', name: 'Puppy', cue: 'Hips over knees, let your chest sink', risk: ARMS,
    press: ['Press your arms into the floor', 'Let go, chest lower'], works: { shoulder: 1, upback: 1 } },
  { id: 'puppybed', name: 'Chest hang', cue: 'Elbows on bed or bench, armpits sink', risk: ARMS, bed: 'puppy',
    press: ['Press your elbows down', 'Let go, armpits lower'], works: { shoulder: 1, upback: 0.8 } },
  { id: 'puppychin', name: 'Chest to floor', cue: 'Hips over knees, chin light, chest down', risk: ARMS,
    press: ['Press your arms into the floor', 'Let go, chest lower'], works: { shoulder: 1, upback: 1 } },

  // ── from the fourth month: twists and sides ────────────────────────────────
  { id: 'twist', name: 'Lying twist', cue: 'Knees to one side, shoulder stays down', sides: true, works: { side: 0.8, twist: 1, chest: 0.5 } },
  { id: 'straddleside', name: 'Wide side bend', cue: 'Chest open, reach for your foot', risk: FOLD, sides: true, works: { side: 1, add: 0.5 } },

  // ── stands: left out in bed ────────────────────────────────────────────────
  { id: 'forearmstand', name: 'Forearm stand', cue: 'Heels on the wall, head off the floor', risk: 'Arms shake? Bring one foot down first.', still: true, why: 'for the chest stand', bed: '-', works: { strong: 1, shoulder: 0.6 } },
  { id: 'cheststandwall', name: 'Chest stand, wall', cue: 'Weight on your shoulders, not your neck', still: true, risk: CARRY, bed: '-', works: { upback: 1, back: 1, neck: 0.4 } },
  { id: 'cheststand', name: 'Chest stand', cue: 'Weight on your shoulders, breathe', still: true, risk: CARRY, bed: '-', works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'forearmscorpion', name: 'Forearm scorpion', cue: 'Toes walk down the wall, chest forward', still: true, why: 'for full-body contortion', risk: LOWBACK, bed: '-', works: { strong: 1, back: 0.8 } },

  // ── what the neck and the wrists need before they carry anything ───────────
  { id: 'headpress', name: 'Head push', cue: 'Push your head back into your hands', still: true, why: 'gets your neck ready', works: { neck: 1 } },
  { id: 'chinlift', name: 'Look up', cue: 'Long neck, lift your chin slowly', tempo: 4, why: 'gets your neck ready', works: { neck: 1 } },
  { id: 'wrists', name: 'Wrist rock', cue: 'Hands flat, rock your shoulders forward', tempo: 5, why: 'gets your wrists ready', works: { wrist: 1 } },
]

export const EX: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]))
export const ALL = list
export const AREAS: Muscle[] = ['ham', 'hipflex', 'quad', 'add', 'hip', 'round', 'instep', 'toes', 'back', 'upback', 'shoulder', 'neck', 'side', 'twist', 'strong']