import type { Exercise, Muscle } from './types'

/* Every exercise in the app, in everyday words. Limits per text: types.ts; the tests count the words.
   `works` is never shown: it lets the tests count how many minutes each part of the body gets. */

// ── what can go wrong, and what to do about it ───────────────────────────────
const UNDERBUTT = 'Hurts under your butt, or foot tingles? Bend that knee.'
const FOLD = 'Hurts under your butt, or foot tingles? Bend your knees.'
/** the deepest front splits: the sit bone gives in first, and it takes the longest to heal */
const DEEP = 'Hard on the hip joint. Hurts under butt or groin? Come up.'
const JOINT = 'Deep splits are hard on the hip. Groin pinch? Come up.'
const RAISED = 'Hard on the hip joint. Pinch deep in the groin? Come up.'
const HIP = 'Hip pinches? Come higher, turn your knees up a little.'
const KNEE = 'Knee hurts or groin pinches? Toes up, go less deep.'
const SHIN = 'Never pull the foot. Knee or groin hurts? Toes up, less deep.'
const LOWBACK = 'Low back pinches? Less deep, butt tight. Only one side? Stop today.'
const SPINE = 'Can hurt your spine. Low back pinches? Come out slowly.'
const INSTEP = 'Ankle hurts? Lift your hips. Still pinches? Skip it.'
const ARMS = 'Arms tingle or shoulder pinches? Hands wider.'
const NECK = 'Never turn your head. Tingling? Come out slowly.'
const NERVE = 'Knee or groin hurts, neck or arm tingles? Come out slowly.'
const PINCH = 'Hip pinches in front? Knee further out, hips higher.'
const HELPER = 'Can hurt your neck, learn with a helper. Dizzy, tingling? Come out.'

// ── said once, before the very first time ────────────────────────────────────
const SLIDE = 'Front heel off the mat, slide slowly.', APART = 'Feet off the mat, slide slowly.'
const SOFT = 'Kneel on something soft: carpet, towel, T-shirt.'

// ── how to come out ──────────────────────────────────────────────────────────
const OUTSPLIT = 'Weight on your hands, bend a knee, lift.'
const OUTMIDDLE = 'Weight on your hands, walk your feet in.'
const OUTROLL = 'Roll to your side to get up.'
const OUTNECK = 'Hands on your back, roll down slowly.'
const OUTLEG = 'Hold your foot, lift it off slowly.'
const OUTKNOT = 'Free your arms first, then each foot.'
const OUTBRIDGE = 'Chin to your chest, lower slowly.'

const HEELS = 'Imagine your heels sliding apart'
/** the front of the thigh works against the wall, not the foot */
const WALL: [string, string] = ['Push foot into the wall', 'Relax, stay tall']

// ── which side: the same one always goes first ───────────────────────────────
const FOOT: [string, string] = ['Left foot in front', 'Right foot in front']
/** the figure's right foot is in front: the first side is the mirrored picture */
const KNEEL = { say: FOOT, flip: true }
const SPLIT = { say: FOOT }

/* Only stretches: whatever does not add range is not in here. The exceptions prepare the wrists and the neck
   before they carry weight (head push, look up, wrist rock), the forearm stand leads to the chest stand, and the
   two drop-backs come only for those who say yes to them. */
const list: Exercise[] = [
  // ── front of the hips ──────────────────────────────────────────────────────
  { id: 'lungereach', name: 'Lunge and reach', how: 'Hips forward, reach up, lean over', ease: 'Come higher, both hands on your knee', hold: 'Butt tight, lean over', feel: 'Feel it at the front of your hip', sides: KNEEL,
    press: ['Pull your back knee forward', 'Relax, hips forward'], risk: 'Low back pinches, thigh tingles? Come higher. Knee hurts? Pad it.', works: { hipflex: 1, quad: 0.5, side: 0.7 } },
  { id: 'heelpull', name: 'Lunge, foot in hand', how: 'Butt tight first, then pull your heel in', hold: 'Butt tight, hips forward', feel: 'Feel it along your front thigh', sides: KNEEL,
    press: ['Push foot into your hand', 'Relax, hips forward'], first: SOFT, risk: 'Foot too far? Do it standing. Knee hurts, thigh tingles? Pull less.', works: { quad: 1, hipflex: 0.9 } },
  { id: 'reachback', name: 'Reach back', how: 'Foot up the wall, butt tight, reach back', hold: 'Butt tight, reach back', feel: 'Feel it along your front thigh', sides: KNEEL,
    press: [WALL[0], 'Relax, reach back'], first: SOFT, risk: LOWBACK, need: 'wall', without: 'heelpull', works: { quad: 1, hipflex: 0.8, shoulder: 0.8, upback: 0.6 } },
  { id: 'lungehead', name: 'Foot to head', how: 'Chest up, then pull your foot in', hold: 'Chest up, pull in', feel: 'Feel it along your front thigh', sides: KNEEL,
    risk: SPINE, works: { quad: 1, hipflex: 1, shoulder: 0.6, upback: 0.6 } },
  { id: 'sidequad', name: 'Lying thigh stretch', how: 'On your side, pull your heel in', hold: 'Heel in, knee back', feel: 'Feel it along your front thigh', sides: { say: ['Lie on your right side', 'Lie on your left side'] },
    risk: 'Knee hurts? Pull less.', works: { quad: 1, hipflex: 0.7 } },

  // ── front split ────────────────────────────────────────────────────────────
  { id: 'halfsplit', name: 'Half split', how: 'Hips back, front leg straight, long back', hold: 'Long back, chest forward', feel: 'Feel it behind your thigh, not your knee', sides: SPLIT,
    press: ['Press your heel down', 'Relax, chest forward'], risk: UNDERBUTT, works: { ham: 1, calf: 0.3 } },
  { id: 'splitfloor', name: 'Front split', how: 'Hips face forward, slide your heel out', ease: 'Come up, more weight on your hands', hold: 'Back kneecap down, sink', feel: 'Feel the back of your front leg', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, first: SLIDE, out: OUTSPLIT, home: { blocks: 'splitblocks' }, works: { ham: 1, hipflex: 0.7 } },
  { id: 'splitblocks', name: 'Front split', how: 'Hands on the blocks, slide your heel out', hold: 'Chest tall, sink', kit: 'blocks', feel: 'Feel the back of your front leg', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, first: SLIDE, out: OUTSPLIT, works: { ham: 1, hipflex: 0.9 } },
  { id: 'splitmid', name: 'Front split', how: 'Hips face forward, chest up, slide out', hold: 'Chest up, sink', feel: 'Feel the back of your front leg', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, out: OUTSPLIT, home: { blocks: 'splitblocks' }, works: { ham: 1, hipflex: 0.8 } },
  { id: 'splithalf', name: 'Front split', how: 'Hips face forward, chest up, slide out', hold: 'Chest up, sink', feel: 'Feel the back of your front leg', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, out: OUTSPLIT, works: { ham: 1, hipflex: 0.9 } },
  { id: 'splitlow', name: 'Front split', how: 'Hips face forward, sit tall, slide out', hold: 'Sit tall, sink', feel: 'Feel it mid thigh, not under your butt', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: DEEP, out: OUTSPLIT, works: { ham: 1, hipflex: 1 } },
  { id: 'split', name: 'Front split', how: 'Hips face forward, sit tall, slide out', hold: 'Toes pointed, grow tall', feel: 'Feel it mid thigh, not under your butt', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, grow tall'], risk: DEEP, out: OUTSPLIT, works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitback', name: 'Split, back foot up', how: 'Back shin on folded towels, hips sink', hold: 'Back leg tight, sink', sides: SPLIT, mind: HEELS,
    risk: DEEP, out: OUTSPLIT, need: 'lift', without: 'standsplit', works: { ham: 0.8, hipflex: 1 } },
  { id: 'oversplit', name: 'Split, front foot up', how: 'Front calf on folded towels, hips sink', hold: 'Front leg tight, sink', sides: SPLIT, mind: HEELS,
    risk: DEEP, out: OUTSPLIT, need: 'lift', without: 'standsplit', works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitboth', name: 'Front oversplit', how: 'Both legs up, hands carry you, sink', hold: 'Both legs tight, sink', sides: SPLIT, mind: HEELS,
    risk: DEEP, out: OUTSPLIT, need: 'lift', pair: true, without: 'standsplit', works: { ham: 1, hipflex: 1 } },
  // only when nothing is there to put under a foot: raised feet do the same with the whole body weight
  { id: 'standsplit', name: 'Standing split', how: 'Hands down, back foot up the wall', hold: 'Foot up, chest in', sides: SPLIT,
    risk: UNDERBUTT, out: 'Bend your knee, foot down slowly.', need: 'wall', without: 'split', works: { ham: 1, hipflex: 0.9 } },

  // ── middle split ───────────────────────────────────────────────────────────
  { id: 'frog', name: 'Frog', how: 'Knees wide, slide your hips back', ease: 'Knees closer, hips a little forward', hold: 'Hips back, sink', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your knees down', 'Relax, sink back'], risk: 'Knees hurt? Pad them. Hip pinches? Knees closer, tailbone up.', works: { add: 1 } },
  { id: 'halffrog', name: 'Half frog', how: 'One leg straight to the side, sink back', hold: 'Hips back, sink', feel: 'Feel it in your inner thighs, not knees', sides: { say: ['Left leg straight', 'Right leg straight'] },
    press: ['Press both legs down', 'Relax, sink back'], risk: 'Knee pulls inside? Bend it a little. Hip pinches? Come higher.', works: { add: 1 } },
  { id: 'middlefloor', name: 'Middle split', how: 'Butt back, slide your feet wider', ease: 'Feet closer, more weight on your hands', hold: 'Butt back, slowly wider', feel: 'Feel it in your inner thighs, not knees',
    risk: 'Knee pulls inside? Tighten your thighs, come up a little.', first: APART, out: OUTMIDDLE, works: { add: 1 } },
  { id: 'middlemid', name: 'Middle split', how: 'Down on your forearms, butt back, slide wider', hold: 'Butt back, slowly wider', feel: 'Feel it in your inner thighs, not knees',
    risk: HIP, out: OUTMIDDLE, works: { add: 1 } },
  { id: 'middlehalf', name: 'Middle split', how: 'On your forearms, butt back, slide wider', hold: 'Butt back, slowly wider', feel: 'Feel it in your inner thighs, not knees',
    risk: HIP, out: OUTMIDDLE, works: { add: 1 } },
  { id: 'middlelow', name: 'Middle split', how: 'Legs in one line, belly low', hold: 'Belly low, sink', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your feet down', 'Relax, sink wider'], risk: JOINT, out: OUTMIDDLE, works: { add: 1 } },
  { id: 'middle', name: 'Middle split', how: 'Hips down, sit up slowly, kneecaps up', hold: 'Toes pointed, get heavy', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your legs down', 'Relax, get heavy'], risk: JOINT, out: OUTMIDDLE, works: { add: 1 } },
  { id: 'middleoverhalf', name: 'Half frog, leg up', how: 'One knee bent, other calf on towels', hold: 'Straight leg tight, sink', sides: { say: ['Left leg straight', 'Right leg straight'] },
    risk: RAISED, out: OUTMIDDLE, need: 'lift', without: 'middle', works: { add: 1 } },
  { id: 'middleover1', name: 'Middle split, leg up', how: 'One calf on folded towels, hips sink', hold: 'Raised leg tight, sink', sides: { say: ['Left calf up', 'Right calf up'] },
    risk: RAISED, out: OUTMIDDLE, need: 'lift', without: 'middle', works: { add: 1 } },
  { id: 'middleover', name: 'Middle oversplit', how: 'Both calves up, hands carry you, sink', hold: 'Both legs tight, sink',
    risk: RAISED, out: OUTMIDDLE, need: 'lift', pair: true, without: 'middle', works: { add: 1 } },

  // ── wide fold ──────────────────────────────────────────────────────────────
  // whoever cannot sit tall with the legs wide gets nothing from sitting: standing, the weight of the chest tips the hips
  { id: 'widestand', name: 'Standing wide fold', how: 'Legs wide, butt back, long flat back', ease: 'Hands on your thighs, back flat', hold: 'Butt back, back flat', feel: 'Feel it behind and inside your thighs',
    risk: 'Back rounds? Come higher, hands on your thighs.', out: 'Hands on your thighs, come up slowly.', home: { machine: 'machine', blocks: 'straddleblocks' }, works: { add: 0.8, ham: 0.9 } },
  { id: 'straddle', name: 'Wide sit', how: 'Legs wide, long back, belly forward', hold: 'Kneecaps up, belly forward', feet: 'straddlefeet', feel: 'Feel it in your inner thighs',
    risk: 'Back rounds? Sit on something higher.', home: { machine: 'machine', blocks: 'straddleblocks' }, works: { add: 0.9, ham: 0.7 } },
  { id: 'straddleblocks', name: 'Wide sit, on blocks', how: 'Sit on both blocks, belly forward', hold: 'Kneecaps up, belly forward', kit: 'blocks', feet: 'straddleblocksfeet', feel: 'Feel it in your inner thighs',
    risk: FOLD, works: { add: 0.9, ham: 0.7 } },
  { id: 'machine', name: 'Split machine', how: 'Sit tall, turn the wheel until it pulls', hold: 'Sit tall, kneecaps up', still: true, kit: 'machine', feet: 'machinefeet',
    first: 'Open a little, then turn it back once.', deeper: 'Breathe out, turn the wheel a little',
    risk: 'Numb, tingling, knee pulls or hip pinches? Turn it back now.', out: 'Wheel back first, then lift your legs.', works: { add: 1 } },
  { id: 'pancake', name: 'Wide fold', how: 'Belly goes first, elbows follow', hold: 'Belly first, elbows down', feel: 'Feel it in your inner thighs',
    press: ['Press your heels down', 'Relax, belly forward'], risk: FOLD, works: { add: 1, ham: 0.8 } },
  { id: 'pancakeflat', name: 'Flat wide fold', how: 'Belly, chest, then chin down', hold: 'Belly down, chest long', feel: 'Feel it in your inner thighs',
    press: ['Press your heels down', 'Relax, sink wider'], risk: FOLD, works: { add: 1, ham: 0.8 } },
  // ── deep front fold ────────────────────────────────────────────────────────
  { id: 'jackknife', name: 'Jackknife', how: 'Squat, hold your ankles, chest on thighs', rock: 'Straighten your legs, bend, repeat', ease: 'Bend your knees more, chest stays on', hold: 'Chest stays, hips up', feel: 'Feel it mid thigh, not under your butt',
    press: ['Press your heels down', 'Relax, hips higher'], risk: FOLD, out: 'Hands on your thighs, come up slowly.', am: 'halfsplit', works: { ham: 1, round: 0.8 } },
  { id: 'roundfold', name: 'Round fold', how: 'Chest on thighs, slide your heels away', hold: 'Heels slide away', feel: 'Feel it all along your back',
    risk: 'Foot tingles? Bend your knees more.', am: 'halfsplit', works: { round: 1, ham: 0.5, neck: 0.4 } },
  { id: 'pikefold', name: 'Flat fold', how: 'Tip your hips, belly on thighs, then chest', hold: 'Belly down, chest long', feel: 'Feel it mid thigh, not under your butt',
    press: ['Press your heels down', 'Relax, sink lower'], risk: FOLD, am: 'halfsplit', works: { round: 0.6, ham: 1 } },
  { id: 'foldthrough', name: 'Head through legs', how: 'Feet wide, hold your heels, head through', hold: 'Pull your head through', feel: 'Feel it in your back and thighs',
    risk: 'Low back or butt hurts? Bend your knees.', out: 'Hands on your thighs, come up slowly.', am: 'halfsplit', works: { round: 1, ham: 0.8 } },
  { id: 'lyingpike', name: 'Legs over', how: 'Head down, pull your legs over you', ease: 'Bend your knees, pull less', hold: 'Head down, pull in', feel: 'Feel it mid thigh, not under your butt',
    risk: 'Butt hurts or foot tingles? Bend your knees. Groin pinches? Legs apart.', am: '-', works: { round: 0.9, ham: 1 } },
  { id: 'ploughbed', name: 'Hips over head', how: 'Shoulders on folded towels, feet on the bed', hold: 'Neck still, breathe', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'bed', without: 'lyingpike', am: '-', works: { round: 1, ham: 0.7, neck: 0.5 } },
  { id: 'plough', name: 'Plough', how: 'Shoulders on folded towels, toes behind you', hold: 'Neck still, breathe', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'towels', without: 'lyingpike', am: '-', works: { round: 1, ham: 0.8, neck: 0.6 } },
  { id: 'kneesears', name: 'Knees to ears', how: 'Shoulders on folded towels, knees sink down', hold: 'Neck still, knees sink', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'towels', without: 'lyingpike', am: '-', works: { round: 1, neck: 0.8 } },
  { id: 'frontbend', name: 'Deep front fold', how: 'Shoulders on folded towels, curl your hips over', hold: 'Neck still, breathe', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'towels', without: 'lyingpike', am: '-', works: { round: 1, neck: 0.9 } },

  // ── lizard: hip bent deep, knee out ────────────────────────────────────────
  { id: 'lizard', name: 'Lizard', how: 'Low lunge, both hands inside your front foot', ease: 'Hips higher, arms straight', hold: 'Knee out, chest sinks', feel: 'Feel it deep in your front hip', sides: KNEEL,
    first: SOFT, risk: PINCH, works: { hip: 1, add: 0.6, hipflex: 0.4 } },
  { id: 'lizardlow', name: 'Lizard, forearms down', how: 'Forearms down inside your foot, chest low', hold: 'Knee out, chest sinks', feel: 'Feel it deep in your front hip', sides: KNEEL,
    risk: PINCH, works: { hip: 1, add: 0.6, hipflex: 0.4 } },
  { id: 'lizardunder', name: 'Lizard, shoulder under', how: 'Shoulder under your knee, hand behind your heel', hold: 'Shoulder under, hips sink', feel: 'Feel it deep in your front hip', sides: KNEEL,
    risk: 'Knee twists or hip pinches? Turn your whole leg out, higher.', works: { hip: 1, add: 0.6, ham: 0.4 } },

  // ── legs behind the head and the back ──────────────────────────────────────
  // stands in when a knee hurts: nothing bends or twists it here
  { id: 'figure4', name: 'Figure four', how: 'Ankle on your knee, pull that knee across', hold: 'Knee to other shoulder', feel: 'Feel it at the side of your butt', sides: { say: ['Left ankle on top', 'Right ankle on top'] },
    press: ['Push your knee away', 'Relax, pull closer'], risk: KNEE, works: { hip: 1 } },
  { id: 'cradlelying', name: 'Rock the baby, lying', how: 'On your back, hug your whole shin', ease: 'Pull less, let your leg down a little', hold: 'Shin to other shoulder', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Hug your left leg', 'Hug your right leg'] },
    press: ['Push into your arms', 'Relax, hug closer'], risk: SHIN, works: { hip: 1, ham: 0.2 } },
  { id: 'cradle', name: 'Rock the baby', how: 'Sit tall, hug your shin close', hold: 'Hug it closer', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Hug your left leg', 'Hug your right leg'] },
    press: ['Push into your arms', 'Relax, hug closer'], risk: SHIN, works: { hip: 1, ham: 0.4 } },
  { id: 'foottoface', name: 'Foot to face', how: 'Knee out and back, then the foot follows', hold: 'Knee back, sit tall', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Left foot up', 'Right foot up'] },
    risk: KNEE, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  { id: 'legtoshoulder', name: 'Knee over shoulder', how: 'Push your shoulder under your knee', hold: 'Shoulder under, sit tall', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Left leg up', 'Right leg up'] },
    risk: KNEE, am: 'cradle', works: { hip: 1, ham: 0.6 } },
  { id: 'tortoisebent', name: 'Tortoise, knees bent', how: 'Arms under your knees, let your chest sink', ease: 'Come higher, chest up a little', hold: 'Knees wide, chest sinks', feel: 'Feel it deep in your hips',
    risk: 'Low back aches or foot tingles? Come higher.', am: '-', works: { hip: 1, round: 0.7, add: 0.4, ham: 0.3 } },
  { id: 'tortoise', name: 'Tortoise', how: 'Arms under your knees, chest sinks', hold: 'Chest sinks, heels slide', feel: 'Feel it behind your thighs',
    risk: FOLD, am: '-', works: { hip: 0.8, ham: 1, round: 0.8, add: 0.4 } },
  { id: 'tortoiseclasp', name: 'Tortoise, hands together', how: 'Turn your arms back, hold hands behind you', hold: 'Chest sinks, hands hold', feel: 'Feel it in your hips and shoulders',
    risk: 'Hands don’t meet? Hold a T-shirt. Shoulder pinches? Arms forward again.', out: 'Free your hands first, then your arms.', am: '-', works: { hip: 0.9, ham: 0.7, round: 1, shoulder: 0.4 } },
  { id: 'lbhlying', name: 'Leg behind head', how: 'Shin on your shoulders, head pushes back', hold: 'Head back, breathe', still: true, care: true, sides: { say: ['Left leg behind', 'Right leg behind'] },
    risk: NERVE, out: OUTLEG, am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh', name: 'Leg behind head, sitting', how: 'Shin on your shoulders, sit tall, head back', hold: 'Sit tall, head back', still: true, care: true, sides: { say: ['Left leg behind', 'Right leg behind'] },
    risk: NERVE, out: OUTLEG, am: 'cradle', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh2', name: 'Both legs behind head', how: 'On your back, one leg, then the other', hold: 'Head back, breathe', mind: 'Other leg on top this time', still: true, care: true,
    risk: NERVE, out: 'One leg at a time, slowly.', am: '-', works: { hip: 1, ham: 0.7, round: 0.5 } },
  { id: 'lbback', name: 'Leg behind your back', how: 'Shin behind your back, foot under other armpit', hold: 'Arm over shin, breathe', still: true, care: true, sides: { say: ['Left leg behind', 'Right leg behind'] },
    risk: NERVE, out: 'Arm off first, then lift your leg off.', am: 'cradle', works: { hip: 1, ham: 0.7, round: 0.4 } },
  // the DeMarlo knot: both shins cross on the upper back, each foot comes out in front under the other arm
  { id: 'knottowel', name: 'Knot with a towel', how: 'One leg behind, towel pulls the second leg', hold: 'Lean back, breathe', mind: 'Other leg on top this time', still: true, care: true, helper: true,
    risk: 'First with somebody there. Arm, foot tingles or knee hurts? Come out.', out: OUTKNOT, need: 'towel', without: 'lbh2', am: '-', works: { hip: 1, ham: 0.5, round: 0.8 } },
  { id: 'knot', name: 'Legs crossed behind back', how: 'On your back, one leg, then the other', hold: 'Arms over shins, breathe', mind: 'Other leg on top this time', still: true, care: true, helper: true,
    risk: 'Arm or foot tingles, knee or neck hurts? Come out slowly.', out: OUTKNOT, am: '-', works: { hip: 1, ham: 0.5, round: 0.8 } },

  // ── feet ───────────────────────────────────────────────────────────────────
  { id: 'heelsit', name: 'Toes pointed', how: 'Tops of feet down, heels together, sit back', ease: 'Lean forward, less weight on your feet', hold: 'Heels together, sit back', feel: 'Feel it on top of your feet', risk: INSTEP, works: { instep: 1 } },
  { id: 'insteplift', name: 'Toes pointed, knees up', how: 'Hands behind you, lift your knees', hold: 'Heels together, knees up', deeper: 'Knees down, breathe, up again', feel: 'Feel it on top of your feet', risk: 'Ankle hurts? Lower your knees. Still pinches? Skip it.', works: { instep: 1 } },
  { id: 'kneelpoint', name: 'Top of the foot', how: 'Knee up, top of your foot presses down', hold: 'Foot straight, press down', feel: 'Feel it on top of your foot', sides: { say: ['Left foot behind', 'Right foot behind'] },
    risk: 'Ankle hurts? Press less. Still pinches? Skip it.', works: { instep: 1 } },
  // ── backbends ──────────────────────────────────────────────────────────────
  { id: 'chestpillow', name: 'Chest over a roll', how: 'Roll under your shoulder blades, arms overhead', hold: 'Lie back and breathe', feel: 'Feel it in your upper back', still: true,
    risk: 'Neck pinches? Hold your head with your hands.', out: OUTROLL, need: 'roll', without: 'puppy', works: { upback: 1, shoulder: 0.4, chest: 0.6, back: 0.2 } },
  { id: 'chestedge', name: 'Back over the edge', how: 'Edge under your shoulder blades, arms hang', ease: 'Slide back, less over the edge', hold: 'Arms hang, breathe', feel: 'Feel it in your chest and armpits', still: true, care: true,
    risk: 'Neck pinches or arms tingle? Slide back a little.', out: 'Hands hold your head, roll sideways.', need: 'bed', without: 'puppy', works: { upback: 1, shoulder: 0.8, chest: 0.6, back: 0.4 } },
  { id: 'bridgeup', name: 'Bridge from the bed', how: 'Feet on the bed, palms on the floor', hold: 'Push up and stay', back: 'Slowly down', tempo: 15, stay: 8, from: 'chestedge',
    risk: 'Shoulder pinches? Hands wider. Wrists hurt? Folded towel under your palms.', out: 'Back onto the bed, then roll sideways.', need: 'bed', without: 'puppy', works: { back: 0.9, shoulder: 1, strong: 0.5 } },
  { id: 'bridge', name: 'Bridge', how: 'Push up, chest over your hands', hold: 'Push up and stay', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 0.9, strong: 0.5 } },
  { id: 'bridgelong', name: 'Long bridge', how: 'Push up, straighten your legs', hold: 'Push up, legs straight', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 1 } },
  { id: 'elbowbridge', name: 'Elbow bridge', how: 'Head to the floor, then each elbow', hold: 'Chest open, breathe', still: true,
    risk: LOWBACK, out: 'Hands back down, then lower.', works: { back: 1, shoulder: 1, upback: 0.8 } },
  { id: 'bridgeclose', name: 'Closed bridge', how: 'Push up, walk your hands in', hold: 'Push up, hands closer', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 0.6 } },
  { id: 'wallwalk', name: 'Wall walk', how: 'Hands walk down the wall, then up', hold: 'Walk down slowly', back: 'Walk back up', tempo: 20, stay: 5,
    risk: 'Only as low as you can walk back up.', need: 'wall', without: 'bridgeclose', works: { back: 1, hipflex: 0.4, shoulder: 0.6 } },
  { id: 'dropback', name: 'Drop back to bed', how: 'Hips forward, reach back to a firm edge', hold: 'Hips forward, reach back', back: 'Push back up', tempo: 20, stay: 5, care: true, helper: true,
    risk: 'Can hurt your spine. Learn it with a helper.', need: 'bed', without: 'wallwalk', why: 'strength and balance', works: { back: 1, hipflex: 0.4, strong: 0.5 } },
  { id: 'standup', name: 'Drop back, stand up', how: 'Hips forward, hands to the floor', hold: 'Hips forward, reach back', back: 'Stand up', tempo: 20, stay: 5, care: true, helper: true,
    risk: 'Can hurt your spine. Learn it with a helper.', why: 'strength and balance', works: { back: 1, hipflex: 0.5, strong: 0.6 } },
  { id: 'scorpion', name: 'Feet to head', how: 'Chest up first, then feet to head', hold: 'Chest up, feet in', still: true,
    risk: SPINE, works: { back: 1, quad: 0.5, upback: 0.6 } },
  { id: 'standscorpion', name: 'Scorpion', how: 'Pull your foot up behind your head', hold: 'Pull your foot up', back: 'A little lower', tempo: 14, stay: 6, sides: { say: ['Left foot up', 'Right foot up'] },
    risk: 'Wobbly? Stand next to a wall. Low back pinches? Pull less.', works: { back: 1, hipflex: 0.8, quad: 0.6, shoulder: 0.7 } },
  { id: 'needle', name: 'Needle', how: 'Wall in front to catch you, leg up', hold: 'Straighten it up', back: 'Bend it again', tempo: 14, stay: 6, sides: { say: ['Left leg up', 'Right leg up'] },
    risk: LOWBACK, need: 'wall', without: 'scorpion', works: { back: 1, hipflex: 1, ham: 0.8, shoulder: 0.6 } },

  // ── shoulders and chest ────────────────────────────────────────────────────
  { id: 'puppy', name: 'Puppy', how: 'Hips over knees, let your chest sink', ease: 'Hands wider, chest higher', hold: 'Let your chest sink', feel: 'Feel it in your armpits and chest',
    press: ['Press your hands down', 'Relax, sink'], risk: ARMS, works: { shoulder: 1, upback: 1 } },
  { id: 'puppychin', name: 'Chest to floor', how: 'Hips over knees, chest and chin down', hold: 'Chest to the floor', feel: 'Feel it in your armpits and chest',
    press: ['Press hands down, chin lightly', 'Relax, sink'], risk: ARMS, works: { shoulder: 1, upback: 1 } },
  { id: 'chesthang', name: 'Chest hang', how: 'Hands on the bed, chest sinks below them', ease: 'Hands wider, chest higher', hold: 'Let your chest sink', feel: 'Feel it in your armpits and chest',
    press: ['Press your hands down', 'Relax, sink'], risk: ARMS, need: 'bed', without: 'puppychin', works: { shoulder: 1, upback: 1 } },

  // ── lying down, for bed ────────────────────────────────────────────────────
  { id: 'twist', name: 'Lying twist', how: 'Knees to one side, shoulder stays down', hold: 'Shoulder stays down', feel: 'Feel it along your side', sides: { say: ['Knees to the right', 'Knees to the left'] },
    works: { side: 0.8, twist: 1, chest: 0.5 } },

  // ── chest stand ────────────────────────────────────────────────────────────
  { id: 'forearmstand', name: 'Forearm stand', how: 'Heels on the wall, head off the floor', ease: 'One foot down, push the floor away', hold: 'Push the floor away', still: true,
    risk: 'Arms shake? Bring one foot down first.', why: 'for full-body contortion', need: 'wall', without: '-', works: { strong: 1, shoulder: 0.6 } },
  { id: 'cheststandwall', name: 'Chest stand, wall', how: 'Weight on your shoulders, feet on the wall', hold: 'Weight on your shoulders', still: true, care: true, helper: true,
    risk: HELPER, need: 'wall', without: '-', works: { upback: 1, back: 1, neck: 0.4 } },
  { id: 'cheststand', name: 'Chest stand', how: 'Weight on your shoulders, not your neck', hold: 'Weight on your shoulders', still: true, care: true, helper: true,
    risk: HELPER, works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'cheststandfloor', name: 'Chest stand, folded', how: 'Feet sink slowly toward the floor', hold: 'Weight on your shoulders', still: true, care: true, helper: true,
    risk: 'Can hurt neck and spine, learn with a helper. Dizzy? Come out.', works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'forearmscorpion', name: 'Forearm scorpion', how: 'Toes walk down the wall, chest forward', hold: 'Head off the floor', still: true,
    risk: LOWBACK, why: 'for full-body contortion', need: 'wall', without: '-', works: { strong: 1, back: 0.8 } },

  // ── what the neck and the wrists need before they carry anything ───────────
  { id: 'headpress', name: 'Head push', how: 'Push your head back into your hands', hold: 'Head pushes, hands hold', still: true, why: 'gets your neck ready', works: { neck: 1 } },
  { id: 'chinlift', name: 'Look up', how: 'Long neck, lift your chin slowly', hold: 'Chin up slowly', tempo: 4, risk: 'Neck pinches or arms tingle? Lower your chin.', why: 'gets your neck ready', works: { neck: 1 } },
  { id: 'wrists', name: 'Wrist rock', how: 'Hands flat, rock your shoulders forward', hold: 'Rock forward and back', tempo: 5, why: 'gets your wrists ready', works: { wrist: 1 } },
]

export const EX: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]))
export const ALL = list
export const AREAS: Muscle[] = ['ham', 'hipflex', 'quad', 'add', 'hip', 'round', 'instep', 'back', 'upback', 'shoulder', 'neck', 'side', 'strong']
