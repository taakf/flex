import type { Exercise, Muscle } from './types'

/* Every exercise in the app. Name: at most 4 words. Cue: one thing to do, at most 8 words.
   `works` is never shown: it lets the tests count how many minutes each part of the body gets. */

// what can go wrong, and what to do about it: at most 12 words
const KNEEL = 'Knee hurts on the floor? Put a pillow under it.'
const THIGH = 'Pain in your knee? Pull less, pillow under it.'
const SIT = 'Sit bone hurts or foot tingles? Bend that knee.'
const SPLIT = 'Pain at your sit bone? Come up a little.'
const FOLD = 'Pain at your sit bone? Bend your knees.'
const FROG = 'Knees hurt? Pillow under them, go less deep.'
const PINCH = 'Pinch in your hip? Tip your belly forward.'
const CALVES = 'The pillow goes under your calves, not your heels.'
const KNEE = 'Pain in your knee? Flex that foot, go less deep.'
const LOWBACK = 'Pinch in your low back? Squeeze your glutes, go less deep.'
const INSTEP = 'Front of your ankle hurts? More weight on your hands.'
const TOE = 'Big toe hurts? More weight on your hands.'
const ARMS = 'Arms tingle? Hands wider, go less deep.'
const NECK = 'Never turn your head. Tingling? Come out slowly.'
const NERVE = 'Neck or arm tingles? Come out slowly.'

const list: Exercise[] = [
  // ── the same first move every day ──────────────────────────────────────────
  { id: 'legup', name: 'Leg up', cue: 'Hug your thigh, straighten the knee', risk: 'Foot tingles? Bend that knee a little.', sides: true, works: { ham: 0.7, calf: 0.3 } },

  // ── front of the hips ──────────────────────────────────────────────────────
  { id: 'lunge', name: 'Kneeling lunge', cue: 'Stay tall, squeeze your glutes, hips forward', risk: KNEEL, sides: true,
    press: ['Try to pull your back knee forward', 'Let go, hips forward'], works: { hipflex: 1, quad: 0.5 } },
  { id: 'lungereach', name: 'Lunge and reach', cue: 'Glutes tight, reach up, then lean sideways', risk: KNEEL, sides: true,
    press: ['Try to pull your back knee forward', 'Let go, hips forward'], works: { hipflex: 1, quad: 0.5, side: 0.7 } },
  { id: 'lungefoot', name: 'Lunge, foot held', cue: 'Glutes tight, pull your heel in', risk: THIGH, sides: true, bed: 'sidequad',
    press: ['Push your foot into your hand', 'Let go, pull it closer'], works: { quad: 1, hipflex: 0.9 } },
  { id: 'couch', name: 'Shin up the wall', cue: 'Knee by the wall, grow tall', risk: 'Pain in your knee? Move it away from the wall.', sides: true, bed: 'sidequad',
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
  { id: 'longlunge', name: 'Long lunge', cue: 'Slide the front heel away, hips sink', risk: SIT, sides: true, bed: 'halfsplit',
    press: ['Press both legs into the floor', 'Let go, sink deeper'], works: { ham: 0.7, hipflex: 0.8 } },
  { id: 'splithands', name: 'High split', cue: 'Hands carry you, back knee faces down', risk: SIT, sides: true, bed: 'halfsplit',
    press: ['Press both legs into the floor', 'Let go, sink deeper'], works: { ham: 1, hipflex: 0.9 } },
  { id: 'splitlow', name: 'Low split', cue: 'Pillow under your front thigh, sit tall', risk: SPLIT, sides: true, bed: 'halfsplit',
    press: ['Press both legs down', 'Let go, sink deeper'], works: { ham: 1, hipflex: 1 } },
  { id: 'split', name: 'Front split', cue: 'Both hips face forward, sit tall', risk: SPLIT, sides: true, bed: 'halfsplit',
    press: ['Press both legs down', 'Let go, grow taller'], works: { ham: 1, hipflex: 1 } },
  { id: 'splitup', name: 'Front split, arms up', cue: 'Sit tall, arms to the ceiling', risk: SPLIT, sides: true, bed: 'halfsplit',
    works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitback', name: 'Split, back leg up', cue: 'Back shin on a pillow, hips down', risk: SPLIT, sides: true, bed: 'halfsplit',
    works: { ham: 0.8, hipflex: 1 } },
  { id: 'oversplit', name: 'Split, front leg up', cue: 'Calf on a pillow, keep that thigh tight', risk: 'Your calf lies on the pillow, not your heel.', sides: true, bed: 'halfsplit',
    works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitboth', name: 'Front oversplit', cue: 'Hands take weight, thighs tight, sink slowly', risk: SPLIT, sides: true, bed: 'halfsplit',
    works: { ham: 1, hipflex: 1 } },

  // ── middle split ───────────────────────────────────────────────────────────
  { id: 'frog', name: 'Frog', cue: 'On your forearms, knees wide, hips back', risk: FROG,
    press: ['Press your knees into the floor', 'Let go, sink back'], works: { add: 1 } },
  { id: 'halffrog', name: 'Half frog', cue: 'On your forearms, one leg out, hips back', risk: FROG, sides: true,
    press: ['Press both legs into the floor', 'Let go, sink back'], works: { add: 1 } },
  { id: 'middlehands', name: 'High middle split', cue: 'Lean on your hands, slide your feet apart', risk: PINCH, bed: 'frog',
    press: ['Press your feet into the floor', 'Let go, slide wider'], works: { add: 1 } },
  { id: 'middlelow', name: 'Low middle split', cue: 'Belly on a pillow, legs go heavy', risk: PINCH, bed: 'frog',
    press: ['Press your feet into the floor', 'Let go, sink deeper'], works: { add: 1 } },
  { id: 'middle', name: 'Middle split', cue: 'Hips down first, then slowly sit up', risk: PINCH, bed: 'frog',
    press: ['Press your legs down', 'Let go, get heavy'], works: { add: 1 } },
  { id: 'middleover1', name: 'Middle split, leg up', cue: 'Pillow under one calf, hips down', risk: CALVES, sides: true, bed: 'frog', works: { add: 1 } },
  { id: 'middleover', name: 'Middle oversplit', cue: 'Pillows under both calves, hands take weight', risk: CALVES, bed: 'frog', works: { add: 1 } },

  // ── wide fold ──────────────────────────────────────────────────────────────
  { id: 'straddle', name: 'Wide sit', cue: 'Sit on a pillow, lean from the hips', risk: FOLD, am: 'wallstraddle', works: { add: 0.9, ham: 0.7 } },
  { id: 'pancake', name: 'Wide fold', cue: 'Belly goes first, elbows follow', risk: FOLD, am: 'wallstraddle', works: { add: 1, ham: 0.8 } },
  { id: 'pancakeflat', name: 'Flat wide fold', cue: 'Belly, chest, then chin down', risk: FOLD, am: 'wallstraddle', works: { add: 1, ham: 0.8 } },
  { id: 'wallstraddle', name: 'Legs open, wall', cue: 'Legs up the wall, let them open', works: { add: 0.9 } },

  // ── deep front fold ────────────────────────────────────────────────────────
  { id: 'roundfold', name: 'Round fold', cue: 'Chest on thighs, slide your heels away', risk: 'Foot tingles? Bend your knees more.', am: 'halfsplit', works: { round: 1, ham: 0.5, neck: 0.4 } },
  { id: 'rolldown', name: 'Roll down', cue: 'Chin first, bone by bone, knees soft', risk: FOLD, tempo: 10, bed: 'roundfold', am: 'halfsplit', works: { round: 1, ham: 0.7 } },
  { id: 'lyingpike', name: 'Legs over', cue: 'Head down, pull straight legs over you', risk: FOLD, am: 'halfsplit', works: { round: 0.9, ham: 1 } },
  { id: 'pikefold', name: 'Flat fold', cue: 'Belly on your thighs, then chest', risk: FOLD, am: 'halfsplit', works: { round: 0.6, ham: 1 } },
  { id: 'ploughbed', name: 'Hips over head', cue: 'Blankets under your shoulders, shins on the bed', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, ham: 0.7, neck: 0.5 } },
  { id: 'plough', name: 'Plough', cue: 'Weight on your shoulders, look at your belly', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, ham: 0.8, neck: 0.6 } },
  { id: 'kneesears', name: 'Knees to ears', cue: 'Weight on your shoulders, let your knees sink', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, neck: 0.8 } },
  { id: 'frontbend', name: 'Deep front fold', cue: 'Breathe out, curl your hips over slowly', still: true, risk: NECK, bed: 'lyingpike', am: 'halfsplit', works: { round: 1, neck: 0.9 } },

  // ── legs behind the head ───────────────────────────────────────────────────
  { id: 'figure4', name: 'Figure four', cue: 'Ankle on knee, pull the other thigh in', risk: KNEE, sides: true,
    press: ['Push your ankle into your thigh', 'Let go, pull closer'], works: { hip: 1 } },
  { id: 'pigeon', name: 'Pigeon', cue: 'Heel close to you, pillow under that hip', risk: KNEE, sides: true,
    press: ['Press your shin into the floor', 'Let go, chest lower'], works: { hip: 1 } },
  { id: 'cradle', name: 'Rock the baby', cue: 'Hug your shin, never twist your foot', risk: KNEE, sides: true,
    press: ['Push your shin into your arms', 'Let go, hug it closer'], works: { hip: 1, ham: 0.4 } },
  { id: 'foottoface', name: 'Foot to face', cue: 'Foot comes up, head stays up', risk: KNEE, sides: true, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  { id: 'legtoshoulder', name: 'Knee over shoulder', cue: 'Push your shoulder under your knee', risk: KNEE, sides: true, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  // never in bed: nobody should fall asleep with a leg behind the head
  { id: 'lbhlying', name: 'Leg behind head', cue: 'Duck under your calf, press your head back', still: true, risk: NERVE, sides: true, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh', name: 'Leg behind head, sitting', cue: 'Sit tall, press your head back', still: true, risk: NERVE, sides: true, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'bothshoulders', name: 'Both knees over', cue: 'Knees past shoulders, pull both feet overhead', still: true, risk: NERVE, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7, round: 0.5 } },
  { id: 'lbh2', name: 'Both legs behind head', cue: 'Press your head back, breathe, leave slowly', still: true, risk: NERVE, bed: 'cradle', am: 'cradle', works: { hip: 1, ham: 0.7, round: 0.5 } },
  { id: 'ninety', name: 'Side sit', cue: 'Knees bent, let the back hip sink', risk: 'Pain in your knee? Lean away from it.', sides: true, works: { hip: 0.8 } },

  // ── feet and ankles ────────────────────────────────────────────────────────
  { id: 'heelsit', name: 'Sit on your heels', cue: 'Feet straight back, hands on the floor', risk: INSTEP, works: { instep: 1 } },
  { id: 'insteplift', name: 'Knees up', cue: 'Hands behind you, lift your knees a little', risk: INSTEP, bed: 'heelsit', works: { instep: 1 } },
  { id: 'kneelpoint', name: 'Kneeling point', cue: 'Knee up, top of your foot presses down', risk: INSTEP, sides: true, bed: 'heelsit', works: { instep: 1 } },
  { id: 'toesit', name: 'Sit on your toes', cue: 'Toes tucked under, hands on the floor', risk: TOE, works: { toes: 1 } },
  { id: 'demipointe', name: 'Toe crouch', cue: 'Heels high and together, knees off the floor', risk: TOE, bed: 'toesit', works: { toes: 1 } },
  { id: 'pointhold', name: 'Long point', cue: 'Point your ankles, keep your toes long', tempo: 8, stay: 4, works: { instep: 0.5, toes: 0.5, strong: 0.5 } },
  { id: 'heelraise', name: 'Heel raises', cue: 'Up over your big toes, down slowly', tempo: 4, bed: 'toesit', works: { toes: 0.6, strong: 1 } },
  { id: 'anklerock', name: 'Knee past toes', cue: 'Heel stays down, knee goes forward', sides: true, works: { ankle: 1 } },
  { id: 'squathold', name: 'Squat, holding on', cue: 'Heels down, sink between them', bed: 'anklerock', works: { ankle: 1, add: 0.4 } },
  { id: 'squat', name: 'Deep squat', cue: 'Heels down, chest up', bed: 'anklerock', works: { ankle: 1, add: 0.5 } },

  // ── backbends ──────────────────────────────────────────────────────────────
  { id: 'cobra', name: 'Cobra', cue: 'Elbows bent, chest forward, hips stay down', risk: LOWBACK, tempo: 7, stay: 3, works: { back: 1 } },
  { id: 'hiplift', name: 'Hip lift', cue: 'Squeeze your glutes, lift your hips high', tempo: 6, stay: 2, works: { back: 0.5, hipflex: 0.5, strong: 0.5 } },
  { id: 'camel', name: 'Camel', cue: 'Hips forward, chest up, then lean back', risk: LOWBACK, tempo: 9, stay: 4, bed: 'cobra', works: { back: 1, hipflex: 0.5, quad: 0.4 } },
  { id: 'halfbridge', name: 'Half bridge', cue: 'Push until your head feels light', risk: 'Your head only touches, it never carries you.', tempo: 15, stay: 7, bed: 'cobra', works: { back: 0.8, shoulder: 0.8, strong: 0.5 } },
  { id: 'bridgeup', name: 'Bridge, feet up', cue: 'Feet on bed or bench, straighten your arms', risk: LOWBACK, tempo: 15, stay: 8, bed: 'cobra', works: { back: 0.9, shoulder: 1, strong: 0.5 } },
  { id: 'bridge', name: 'Bridge', cue: 'Push the floor away, chest over your hands', risk: LOWBACK, tempo: 15, stay: 8, bed: 'cobra', works: { back: 1, shoulder: 0.9, strong: 0.5 } },
  { id: 'bridgelong', name: 'Long bridge', cue: 'Legs straight, chest past your hands', risk: LOWBACK, tempo: 15, stay: 8, bed: 'cobra', works: { back: 1, shoulder: 1 } },
  { id: 'bridgeclose', name: 'Closed bridge', cue: 'Walk your hands in, chest stays open', risk: LOWBACK, tempo: 15, stay: 8, bed: 'cobra', works: { back: 1, shoulder: 0.6 } },
  { id: 'scorpion', name: 'Feet to head', cue: 'Chest up first, then feet to head', still: true, risk: LOWBACK, bed: 'cobra', works: { back: 1, quad: 0.5, upback: 0.6 } },
  { id: 'standscorpion', name: 'Scorpion', cue: 'Near a wall, press your foot up', risk: LOWBACK, sides: true, tempo: 14, stay: 6, bed: 'cobra', works: { back: 1, hipflex: 0.8, quad: 0.6, shoulder: 0.7 } },
  { id: 'needle', name: 'Needle', cue: 'Near a wall, straighten your leg up', risk: LOWBACK, sides: true, tempo: 14, stay: 6, bed: 'cobra', works: { back: 1, hipflex: 1, ham: 0.8, shoulder: 0.6 } },

  // ── shoulders and chest ────────────────────────────────────────────────────
  { id: 'puppy', name: 'Puppy', cue: 'Hips over knees, let your chest sink', risk: ARMS, works: { shoulder: 1, upback: 1 } },
  { id: 'puppybed', name: 'Chest hang', cue: 'Elbows on bed or bench, chest sinks', risk: ARMS, bed: 'puppy', works: { shoulder: 1, upback: 0.8 } },
  { id: 'puppychin', name: 'Chest to floor', cue: 'Hips over knees, chin light, chest down', risk: ARMS, works: { shoulder: 1, upback: 1 } },

  // ── stands: left out in bed ────────────────────────────────────────────────
  { id: 'forearmdog', name: 'Forearm dog', cue: 'Push the floor away, head free', still: true, bed: '-', works: { strong: 1, shoulder: 0.6 } },
  { id: 'forearmstand', name: 'Forearm stand', cue: 'Heels on the wall, head off the floor', still: true, bed: '-', works: { strong: 1, shoulder: 0.6 } },
  { id: 'cheststandwall', name: 'Chest stand, wall', cue: 'Weight on your shoulders, not your neck', still: true, risk: NERVE, bed: '-', works: { upback: 1, back: 1, neck: 0.4 } },
  { id: 'cheststand', name: 'Chest stand', cue: 'Weight on your shoulders, breathe', still: true, risk: NERVE, bed: '-', works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'forearmscorpion', name: 'Forearm scorpion', cue: 'Chest forward, toes to your head', still: true, risk: LOWBACK, bed: '-', works: { strong: 1, back: 0.8 } },

  // ── strength that adds range ───────────────────────────────────────────────
  { id: 'leglifts', name: 'Leg lifts', cue: 'Hands by your knees, lift both heels', tempo: 5, stay: 2, am: 'hollow', works: { strong: 1 } },
  { id: 'hollow', name: 'Hollow', cue: 'Low back down, lift arms and legs', still: true, works: { strong: 1 } },
  { id: 'deadlift', name: 'One-leg bow', cue: 'Flat back, go down slowly', sides: true, tempo: 6, bed: 'leglifts', works: { strong: 1, ham: 0.4 } },
  { id: 'copenhagen', name: 'Side lift', cue: 'Knee on bed or bench, lift your hips', sides: true, tempo: 5, bed: 'leglifts', works: { strong: 1, add: 0.4 } },
  { id: 'leanback', name: 'Lean back', cue: 'One straight line, knees to shoulders', risk: KNEEL, tempo: 6, works: { strong: 1, quad: 0.6 } },
  { id: 'leghold', name: 'Front leg raise', cue: 'Stand tall, lift your straight leg', sides: true, tempo: 8, stay: 4, bed: 'leglifts', works: { strong: 1 } },
  { id: 'legside', name: 'Side leg raise', cue: 'Stand tall, lift your leg sideways', sides: true, tempo: 8, stay: 4, bed: 'leglifts', works: { strong: 1 } },
  { id: 'splitlift', name: 'Split lift', cue: 'Sit in the split, lift your heel', risk: SPLIT, sides: true, tempo: 8, stay: 4, bed: 'leglifts', works: { strong: 1, ham: 0.6, hipflex: 0.6 } },

  // ── neck, sides, wrists ────────────────────────────────────────────────────
  { id: 'necklift', name: 'Head lift', cue: 'Chin in, lift your head a little', still: true, works: { neck: 1 } },
  { id: 'neckhang', name: 'Chin to chest', cue: 'Hands rest on your head, never pull', still: true, risk: NERVE, works: { neck: 1 } },
  { id: 'neckside', name: 'Ear to shoulder', cue: 'Hand only rests, other shoulder stays low', still: true, risk: NERVE, sides: true, works: { neck: 1 } },
  { id: 'chinlift', name: 'Look up', cue: 'Long neck, lift your chin slowly', tempo: 4, works: { neck: 1 } },
  { id: 'sidebend', name: 'Side bend', cue: 'Reach up, then over', sides: true, bed: 'twist', works: { side: 1 } },
  { id: 'straddleside', name: 'Wide side bend', cue: 'Chest open, reach for your foot', risk: FOLD, sides: true, works: { side: 1, add: 0.5 } },
  { id: 'twist', name: 'Lying twist', cue: 'Knees to one side, shoulder stays down', sides: true, works: { side: 0.8, twist: 1, chest: 0.5 } },
  { id: 'seattwist', name: 'Sitting twist', cue: 'Grow tall, then turn', sides: true, works: { twist: 1, hip: 0.5 } },
  { id: 'chestroll', name: 'Chest opener', cue: 'Arm out, roll slowly onto that shoulder', risk: 'Arm tingles? Roll back a little.', sides: true, works: { chest: 1, twist: 0.5 } },
  { id: 'wrists', name: 'Wrist rock', cue: 'Hands flat, rock your shoulders forward', tempo: 5, works: { wrist: 1 } },
]

export const EX: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]))
export const ALL = list
export const AREAS: Muscle[] = ['ham', 'hipflex', 'quad', 'add', 'hip', 'round', 'instep', 'toes', 'ankle', 'back', 'upback', 'shoulder', 'neck', 'side', 'twist', 'strong']