import type { Exercise, Muscle } from './types'

/* Every exercise in the app, by the name that contortion, gymnastics or ballet use for it (checked on 28 December 2026), and explained in everyday words. Limits per text: types.ts; the tests count the words.
   `works` is never shown: it lets the tests count how many minutes each part of the body gets. */

// ── what can go wrong, and what to do about it ───────────────────────────────
const UNDERBUTT = 'Hurts under your butt, or foot tingles? Bend your front knee.'
const FOLD = 'Hurts under your butt, or foot tingles? Bend your knees.'
/** the deepest front splits: the sit bone gives in first, and it takes the longest to heal */
const DEEP = 'Pain under your butt or deep in the groin? Come up.'
/** what one would feel, not what might be: whether deep splits wear out a hip joint is not settled (docs/PROGRAM.md) */
const JOINT = 'Pinch deep in the groin? Come up.'
const HIP = 'Hip pinches? Come higher, turn your knees up a little.'
const KNEE = 'Knee hurts or groin pinches? Flex your foot, go less deep.'
const LOWBACK = 'Low back pinches? Less deep, butt tight. Only one side? Stop today.'
const SPINE = 'Can hurt your spine. Low back pinches? Come out slowly.'
const INSTEP = 'Ankle hurts? Lift your hips. Still pinches? Skip it.'
const ARMS = 'Arms tingle or shoulder pinches? Hands wider.'
const NECK = 'Never turn your head. Tingling? Come out slowly.'
const NERVE = 'Knee or groin hurts, neck or arm tingles? Come out slowly.'
const ROUND = 'Low back or groin hurts? Come higher, pull less.'
const HELPER = 'Can hurt your neck, learn with a helper. Dizzy, tingling? Come out.'

// ── said once, before the very first time ────────────────────────────────────
const SLIDE = 'Front heel on bare floor, slide slowly.', APART = 'Feet on bare floor, slide slowly.'
const SOFT = 'Kneel on something soft: carpet, towel, T-shirt.'

// ── how to come out ──────────────────────────────────────────────────────────
const OUTSPLIT = 'Weight on your hands, bend a knee, lift.'
const OUTMIDDLE = 'Weight on your hands, walk your feet in.'
const OUTROLL = 'Roll to your side to get up.'
const OUTNECK = 'Hands on your back, roll down slowly.'
const OUTLEG = 'Hold your foot, lift it off slowly.'
const OUTKNOT = 'Free your arms first, then each foot.'
const OUTBRIDGE = 'Chin to your chest, lower slowly.'

/** the foot in front carries weight anyway: free work for the arch, before the hold gets deep */
const ARCH: [string, string] = ['Lift your front arch, toes long', 'Let go, hips forward']
const BREATH = 'Long breath out, pull a little closer'

/** The towels lift the lower leg, but only a lifted thigh opens the hip: with the pile at the ankle a knee that gives way a little puts the thigh back on the floor. Our own geometry, no coach says it like this */
const PILE = 'Place towels a hand below your back knee.'
const HEELS = 'Imagine your heels sliding apart'

// ── which side: the same one always goes first ───────────────────────────────
const FOOT: [string, string] = ['Left foot in front', 'Right foot in front']
/** the figure's right foot is in front: the first side is the mirrored picture */
const KNEEL = { say: FOOT, flip: true }
const SPLIT = { say: FOOT }

/* Only stretches: whatever does not add range is not in here. The exceptions prepare the wrists and the neck
   before they carry weight (look up, wrist rocks), the forearm stand leads to the chest stand, and the
   two drop-backs come only for those who say yes to them. All of them belong to the backbends, which are not in the sessions unless somebody adds them. */
/** The leg in front names the side: the same one in the lunge, the half split and the split. */
export const inFront = (ex: Exercise) => ex.sides?.say === FOOT

const list: Exercise[] = [
  // ── front of the hips ──────────────────────────────────────────────────────
  { id: 'lungelong', name: 'Low lunge', how: 'Kneel, squeeze your butt, hips sink forward', ease: 'Come higher, both hands on your knee', hold: 'Butt tight, back flat', tip: 'Tuck your tailbone under, then sink', feel: 'Feel the front of your back hip', sides: KNEEL, arch: ARCH,
    press: ['Pull your back knee forward', 'Relax, hips forward'], first: SOFT, risk: 'Low back pinches, thigh tingles? Come higher. Knee hurts? Pad it.', works: { hipflex: 1, quad: 0.6 } },
  { id: 'sidequad', name: 'Lying quad stretch', how: 'Sit, foot under your butt, lie back slowly', ease: 'Stay up on your elbows', hold: 'Tailbone down, knee heavy', tip: 'Pull your other knee to your chest', feel: 'Feel it along your front thigh', sides: { say: ['Left foot under your butt', 'Right foot under your butt'] },
    risk: 'Knee hurts? Stay up on your elbows.', out: 'Roll to the other side, free your foot.', works: { quad: 1, hipflex: 0.7 } },

  // ── front split ────────────────────────────────────────────────────────────
  { id: 'halfsplit', name: 'Half split', how: 'Kneel, front leg straight, push your hips back', hold: 'Long back, chest forward', tip: 'Tip from your hips, back stays flat', feel: 'Feel it behind your knee? Bend it slightly', sides: SPLIT,
    press: ['Press your heel down', 'Relax, chest forward'], risk: UNDERBUTT, works: { ham: 1, calf: 0.3 } },
  { id: 'splitfloor', name: 'Front split', how: 'Kneel, hips face forward, slide front heel out', ease: 'Come up, more weight on your hands', hold: 'Chest up, sink', tip: 'Push the hip of your back leg forward', feel: 'Feel it behind your front thigh', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, first: SLIDE, out: OUTSPLIT, works: { ham: 1, hipflex: 0.7 } },
  { id: 'splitmid', name: 'Front split', how: 'Kneel, hips face forward, slide front heel out', hold: 'Chest up, sink', tip: 'Push the hip of your back leg forward', feel: 'Feel it behind your front thigh', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, out: OUTSPLIT, works: { ham: 1, hipflex: 0.8 } },
  { id: 'splithalf', name: 'Front split', how: 'Kneel, hips face forward, slide front heel out', hold: 'Chest up, sink', tip: 'Push the hip of your back leg forward', feel: 'Feel it behind your front thigh', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: UNDERBUTT, out: OUTSPLIT, works: { ham: 1, hipflex: 0.9 } },
  { id: 'splitlow', name: 'Front split', how: 'Kneel, slide front heel forward, then sit tall', hold: 'Sit tall, sink', tip: 'Push the hip of your back leg forward', feel: 'Feel it behind your front thigh', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, sink'], risk: DEEP, out: OUTSPLIT, works: { ham: 1, hipflex: 1 } },
  { id: 'split', name: 'Front split', how: 'Kneel, slide front heel forward, then sit tall', hold: 'Toes pointed, grow tall', tip: 'Push the hip of your back leg forward', feel: 'Feel it behind your front thigh', sides: SPLIT, mind: HEELS,
    press: ['Press both legs down', 'Relax, grow tall'], risk: DEEP, out: OUTSPLIT, works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitback', name: 'Oversplit, back foot up', how: 'Front split, back lower leg on towels', hold: 'Legs tight, toes pointed', tip: 'Squeeze your butt, low back long', sides: SPLIT, mind: HEELS,
    risk: DEEP, first: PILE, out: OUTSPLIT, need: 'lift', without: 'splitlow', works: { ham: 0.8, hipflex: 1 } },
  { id: 'oversplit', name: 'Oversplit, front foot up', how: 'Front split, front lower leg on towels', hold: 'Legs tight, toes pointed', tip: 'Squeeze your butt, low back long', sides: SPLIT, mind: HEELS,
    risk: DEEP, out: OUTSPLIT, need: 'lift', without: 'split', works: { ham: 1, hipflex: 1 } },
  { id: 'oversplitboth', name: 'Front oversplit', how: 'Front split, both lower legs on towels', hold: 'Legs tight, toes pointed', tip: 'Squeeze your butt, low back long', sides: SPLIT, mind: HEELS,
    risk: DEEP, first: PILE, out: OUTSPLIT, need: 'lift', pair: true, without: 'split', works: { ham: 1, hipflex: 1 } },

  // ── middle split ───────────────────────────────────────────────────────────
  { id: 'frog', name: 'Frog', how: 'Kneel, forearms down, knees wide, hips back', ease: 'Knees closer, hips a little forward', hold: 'Hips back, sink', tip: 'Feet as wide as your knees', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your knees down', 'Relax, sink back'], risk: 'Knees hurt? Pad them. Hip pinches? Knees closer, tailbone up.', works: { add: 1 } },
  { id: 'halffrog', name: 'Half frog', how: 'Kneel, forearms down, leg out sideways, hips back', hold: 'Hips back, sink', tip: 'Keep your hips in the middle', feel: 'Feel it in your inner thighs, not knees', sides: { say: ['Left leg straight', 'Right leg straight'] },
    press: ['Press both legs down', 'Relax, sink back'], risk: 'Inner knee pulls? Bend it a little. Hip pinches? Come higher.', works: { add: 1 } },
  { id: 'middlefloor', name: 'Middle split', how: 'Stand wide, legs straight, hands on the floor', ease: 'Feet closer, more weight on your hands', hold: 'Butt back, slowly wider', tip: 'Back flat like a table', feel: 'Feel it in your inner thighs, not knees',
    risk: 'Inner knee pulls? Tighten your thighs, come up a little.', first: APART, out: OUTMIDDLE, home: { machine: 'machine' }, works: { add: 1 } },
  { id: 'middlemid', name: 'Middle split', how: 'Stand wide, legs straight, down on your forearms', hold: 'Butt back, slowly wider', tip: 'Back flat like a table', feel: 'Feel it in your inner thighs, not knees',
    risk: HIP, out: OUTMIDDLE, home: { machine: 'machine' }, works: { add: 1 } },
  { id: 'middlehalf', name: 'Middle split', how: 'On your forearms, legs straight, slide feet wider', hold: 'Butt back, slowly wider', tip: 'Back flat like a table', feel: 'Feel it in your inner thighs, not knees',
    risk: HIP, out: OUTMIDDLE, home: { machine: 'machine' }, works: { add: 1 } },
  { id: 'middlelow', name: 'Middle split', how: 'On your forearms, legs straight sideways, belly low', hold: 'Belly low, sink', tip: 'Hips forward, both legs in one line', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your feet down', 'Relax, sink'], risk: JOINT, out: OUTMIDDLE, home: { machine: 'machine' }, works: { add: 1 } },
  { id: 'middle', name: 'Middle split', how: 'Sit, legs wide, hands in front, hips forward', hold: 'Toes pointed, get heavy', tip: 'Hips forward, both legs in one line', feel: 'Feel it in your inner thighs, not knees',
    press: ['Press your legs down', 'Relax, get heavy'], risk: JOINT, first: 'Turn your kneecaps up first, then sink.', out: OUTMIDDLE, home: { machine: 'machine' }, works: { add: 1 } },
  { id: 'middleover', name: 'Middle oversplit', how: 'Sit, legs wide, calves on towels, hips forward', hold: 'Legs tight, toes pointed', tip: 'Squeeze your thighs, kneecaps up',
    risk: JOINT, out: OUTMIDDLE, need: 'lift', pair: true, without: 'middle', home: { machine: 'machine' }, works: { add: 1 } },

  // ── straddle and pancake ──────────────────────────────────────────────────────────────
  // whoever cannot sit tall with the legs wide gets nothing from sitting: standing, the weight of the chest tips the hips
  { id: 'widestand', name: 'Standing straddle', how: 'Stand wide, hands on lower legs, flat back', ease: 'Hands on your thighs, back flat', hold: 'Butt back, back flat', tip: 'Reach your chest forward, not down', feel: 'Feel it behind and inside your thighs',
    arch: ['Lift your arches, toes long', 'Let go, butt back'],
    risk: 'Back rounds? Come higher, hands on your thighs.', out: 'Hands on your thighs, come up slowly.', works: { add: 0.8, ham: 0.9 } },
  { id: 'straddle', name: 'Seated straddle', how: 'Sit, legs wide, kneecaps up, belly forward', hold: 'Kneecaps up, belly forward', tip: 'Sit tall, tip your hips forward', feet: 'straddlefeet', feel: 'Feel it in your inner thighs',
    risk: 'Pull your butt cheeks back. Back still round? Sit on something higher.', works: { add: 0.9, ham: 0.7 } },
  { id: 'machine', name: 'Split machine', how: 'Sit tall, turn the wheel until it pulls', hold: 'Sit tall, kneecaps up', tip: 'Sit tall, tip your hips forward', still: true, kit: 'machine', feet: 'machinefeet',
    deeper: 'Pull got weaker? Turn the wheel a little', press: ['Press your legs inward', 'Relax, turn it a little'],
    risk: 'Numb, tingling, knee pulls or hip pinches? Turn it back now.', out: 'Wheel back first, then lift your legs.', works: { add: 1 } },
  { id: 'pancake', name: 'Pancake', how: 'Sit, legs wide, belly first, elbows follow', hold: 'Belly first, elbows down', tip: 'Look ahead, kneecaps to the ceiling', feel: 'Feel it in your inner thighs',
    press: ['Press your heels down', 'Relax, belly forward'], risk: FOLD, works: { add: 1, ham: 0.8 } },
  { id: 'pancakeflat', name: 'Flat pancake', how: 'Sit, legs wide, belly, chest, then chin down', hold: 'Belly down, chest forward', tip: 'Keep your kneecaps to the ceiling', feel: 'Feel it in your inner thighs',
    press: ['Press your heels down', 'Relax, sink wider'], risk: FOLD, works: { add: 1, ham: 0.8 } },
  // ── forward fold: the back of the front leg ────────────────────────────────
  { id: 'jackknife', name: 'Jackknife', how: 'Squat, hold your ankles, chest on thighs', ease: 'Bend your knees more, chest stays on', hold: 'Chest stays, hips up', back: 'Bend your knees', tempo: 10, stay: 5, feel: 'Feel it behind your thighs, not your butt',
    risk: FOLD, out: 'Hands on your thighs, come up slowly.', am: 'halfsplit', works: { ham: 1, round: 0.8 } },
  { id: 'pikefold', name: 'Pike stretch', how: 'Sit, bend your knees, belly on your thighs', hold: 'Belly down, chest forward', tip: 'Slowly straighten your legs, belly stays on thighs', feel: 'Feel it behind your thighs, not your butt',
    press: ['Press your heels down', 'Relax, sink lower'], risk: FOLD, am: 'halfsplit', works: { round: 0.6, ham: 1 } },
  { id: 'ploughbed', name: 'Plow, feet on bed', how: 'Shoulders on towels, feet overhead onto the bed', hold: 'Head still, breathe', tip: 'Weight on your shoulders, not your neck', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'bed', without: 'lyingcurl', am: '-', works: { round: 1, ham: 0.7, neck: 0.5 } },
  // ── the round back: the only thing that brings the face closer to the pelvis ─
  { id: 'roundsit', name: 'Butterfly fold', how: 'Sit, soles together, hold feet, round your back', ease: 'Come higher, pull less', hold: 'Face toward your pelvis', tip: 'Round your low back, pull your belly in', deeper: BREATH, feel: 'Feel it all along your back',
    risk: ROUND, am: '-', works: { round: 1, neck: 0.3, add: 0.3 } },
  { id: 'lyingcurl', name: 'Lying curl', how: 'Lie back, pull your feet overhead, knees wide', ease: 'Pull less, tailbone lower', hold: 'Tailbone up, feet overhead', tip: 'Weight on your upper back, not your neck', deeper: BREATH, feel: 'Feel it all along your back',
    risk: 'Groin pinches? Knees wider. Neck feels it? Roll back less.', am: '-', works: { round: 1, hip: 0.4 } },
  // on the other day: the weight of the trunk does it, and the thighs get past the ribs at the same time, as the tortoise needs it
  { id: 'garland', name: 'Deep squat', how: 'Squat, knees wide, chest sinks between them', ease: 'Hold on to something, come higher', hold: 'Head heavy, back round', tip: 'Heels down, round your low back', deeper: 'Long breath out, let your chest sink', feel: 'Feel it in your back and hips',
    risk: 'Knee hurts or groin pinches? Come higher.', out: 'Hands behind you, sit down.', am: '-', works: { round: 0.8, hip: 0.5, add: 0.3 } },
  { id: 'kneesears', name: 'Knees to ears', how: 'Shoulders on towels, legs overhead, knees to ears', hold: 'Head still, knees sink', tip: 'Weight on your shoulders, not your neck', deeper: 'Long breath out, let your knees sink', still: true, care: true,
    risk: NECK, out: OUTNECK, need: 'towels', without: 'lyingcurl', am: '-', works: { round: 1, neck: 0.8 } },

  // ── legs behind the head and the back ──────────────────────────────────────
  // stands in when a knee hurts: nothing bends or twists it here
  { id: 'figure4', name: 'Figure four', how: 'Lie down, ankle on knee, pull knee across', hold: 'Knee to other shoulder', tip: 'Pull at the knee, not the foot', deeper: BREATH, feel: 'Feel it at the side of your butt', sides: { say: ['Left ankle on top', 'Right ankle on top'] },
    press: ['Push your knee away', 'Relax, pull closer'], risk: 'Knee hurts or groin pinches? Pull less, foot loose.', works: { hip: 1 } },
  // the shin across and the chest down on it: the weight of the trunk does the work, nobody has to pull. What turns the hip out is longest when the thigh is bent up and lies across
  { id: 'pigeon', name: 'Pigeon', first: 'Front hip in the air? Pillow under it.', how: 'Front leg folded, back leg long, chest down', ease: 'Stay up on your hands', hold: 'Chest heavy, hips level', tip: 'Press your back hip toward the floor', feel: 'Feel it deep in your butt, not knee', sides: { say: ['Left leg in front', 'Right leg in front'] },
    press: ['Press your front leg down', 'Let go, chest lower'], risk: 'Knee hurts? Front foot closer to your hip.', works: { hip: 1 } },
  // the same one with the shin turned further across: a hand's width at a time, once the hips stay level and the forearms rest. That is how far a hip has to turn out for a leg behind the head
  { id: 'pigeonfar', name: 'Pigeon, foot forward', how: 'Pigeon, front foot further forward, chest down', ease: 'Front foot closer to your hip', hold: 'Chest heavy, hips level', tip: 'Press your back hip toward the floor', feel: 'Feel it deep in your butt, not knee', sides: { say: ['Left leg in front', 'Right leg in front'] },
    press: ['Press your front leg down', 'Let go, chest lower'], risk: 'Knee hurts? Front foot closer to your hip.', works: { hip: 1 } },
  { id: 'foottoface', name: 'Foot to face', how: 'Sit, hold your ankle, knee out and back', hold: 'Knee back, sit tall', tip: 'The foot comes up, your face stays', deeper: 'Long breath out, knee back a little more', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Left foot up', 'Right foot up'] },
    risk: KNEE, am: 'pigeon', works: { hip: 1, ham: 0.6 } },
  { id: 'legtoshoulder', name: 'Knee over shoulder', how: 'Sit, arm under your knee, then your shoulder', hold: 'Shoulder under, sit tall', tip: 'Lift the leg higher, stay tall', deeper: 'Long breath out, shoulder further under', feel: 'Feel it deep in your hip, not knee', sides: { say: ['Left leg up', 'Right leg up'] },
    risk: KNEE, am: 'pigeon', works: { hip: 1, ham: 0.6 } },
  { id: 'tortoisebent', name: 'Tortoise, knees bent', how: 'Sit, feet wide, arms out under your knees', ease: 'Come higher, chest up a little', hold: 'Face toward your pelvis', tip: 'Make yourself round like a ball', deeper: 'Long breath out, sink deeper', feel: 'Feel it in your back and hips',
    risk: 'Low back aches or foot tingles? Come higher.', am: '-', works: { hip: 0.7, round: 1, add: 0.4, ham: 0.3 } },
  { id: 'tortoiseclasp', name: 'Tortoise, hands together', how: 'Sit, arms under knees, hands behind your back', hold: 'Face toward your pelvis', tip: 'Make yourself round like a ball', deeper: 'Long breath out, sink deeper', feel: 'Feel it in your back and shoulders',
    risk: 'Hands don’t meet? Hold a T-shirt. Shoulder pinches? Arms forward again.', out: 'Free your hands first, then your arms.', am: '-', works: { hip: 0.9, ham: 0.7, round: 1, shoulder: 0.4 } },
  { id: 'lbhlying', name: 'Leg behind head', how: 'Lie back, leg behind head, press head back', hold: 'Head back, breathe', tip: 'Each breath out, leg lower, neck free', still: true, care: true, sides: { say: ['Left leg behind', 'Right leg behind'] },
    risk: NERVE, out: OUTLEG, am: 'pigeon', works: { hip: 1, ham: 0.7 } },
  { id: 'lbh2', name: 'Both legs behind head', how: 'On your back, both legs behind your head', hold: 'Head back, breathe', tip: 'Legs low on your shoulders, neck free', mind: 'Other leg on top this time', still: true, care: true,
    risk: NERVE, out: 'One leg at a time, slowly.', am: '-', works: { hip: 1, ham: 0.7, round: 0.5 } },
  { id: 'lbback', name: 'Leg behind back', how: 'Sit, leg behind head, then down your back', hold: 'Arm over leg, breathe', tip: 'Push the leg lower, knee further out', still: true, care: true, sides: { say: ['Left leg behind', 'Right leg behind'] },
    risk: NERVE, out: 'Arm off first, then lift your leg off.', am: 'pigeon', works: { hip: 1, ham: 0.7, round: 0.4 } },
  // half of the knot: the figure has the right leg behind the back and the left one behind the head
  { id: 'halfknot', name: 'Half DeMarlo knot', how: 'Lie down, one behind back, one behind head', hold: 'Head back, breathe', tip: 'Leg low on your shoulders, neck free', still: true, care: true, sides: { say: ['Left leg behind your back', 'Right leg behind your back'], flip: true },
    risk: 'Practice getting out first. Arm, foot tingles or knee hurts? Come out.', out: 'Leg off your head first, then the other.', am: '-', works: { hip: 1, ham: 0.6, round: 0.6 } },
  // the DeMarlo knot: both shins cross on the upper back, each foot comes out in front under the other arm
  { id: 'knot', name: 'DeMarlo knot', how: 'Lie down, legs crossed behind your back', hold: 'Face toward your pelvis', tip: 'Feet out under your arms, back round', deeper: 'Long breath out, round your back', mind: 'Other leg on top this time', still: true, care: true,
    risk: 'Practice getting out first. Arm, foot tingles or knee hurts? Come out.', out: OUTKNOT, am: '-', works: { hip: 1, ham: 0.5, round: 0.8 } },

  // ── feet ───────────────────────────────────────────────────────────────────
  { id: 'heelsit', name: 'Toe point stretch', how: 'Kneel, heels together, sit back, hands in front', ease: 'Lean forward, less weight on your feet', hold: 'Heels together, sit back', tip: 'Toes straight behind you, not curled', feel: 'Feel it on top of your feet', risk: INSTEP, works: { instep: 1 } },
  { id: 'insteplift', name: 'Toe point, knees up', how: 'Sit on heels, hands behind you, lift knees', hold: 'Heels together, knees up', tip: 'Keep your ankles straight, toes not curled', deeper: 'Knees down, breathe, up again', feel: 'Feel it on top of your feet', risk: 'Ankle hurts? Lower your knees. Still pinches? Skip it.', works: { instep: 1 } },
  // the same with more of the weight on the feet: it moves toward the toes, and there the middle of the foot has no floor under it and bends
  { id: 'instephigh', name: 'Toe point, knees higher', how: 'Sit on heels, hands behind you, knees high', hold: 'Less weight on hands', tip: 'Keep your ankles straight, toes not curled', deeper: 'Knees down, breathe, up again', feel: 'Feel it on top of your feet', risk: 'Ankle or toes hurt? Lower your knees.', works: { instep: 1 } },
  // the weight makes the range, the muscles learn to use it: in the pause between the two holds, and never in their place
  { id: 'airpoint', name: 'Points in the air', how: 'Sit, legs long, hands behind you', hold: 'Point hard, toes straight', back: 'Let go slowly', tempo: 8, stay: 3, risk: 'Foot or calf cramps? Pull your toes up.', why: 'holds the point without weight', works: { strong: 1 } },
  // ── backbends ──────────────────────────────────────────────────────────────
  { id: 'chestpillow', name: 'Chest over a roll', how: 'Roll under your shoulder blades, arms overhead', hold: 'Lie back and breathe', tip: 'Butt stays down, ribs open', feel: 'Feel it in your upper back', still: true,
    risk: 'Neck pinches? Hold your head with your hands.', out: OUTROLL, need: 'roll', without: 'puppy', works: { upback: 1, shoulder: 0.4, chest: 0.6, back: 0.2 } },
  { id: 'chestedge', name: 'Back over the edge', how: 'Edge under your shoulder blades, arms hang', ease: 'Slide back, less over the edge', hold: 'Arms hang, breathe', tip: 'Low back stays on the bed', feel: 'Feel it in your chest and armpits', still: true, care: true,
    risk: 'Neck pinches or arms tingle? Slide back a little.', out: 'Hands hold your head, roll sideways.', need: 'bed', without: 'puppy', works: { upback: 1, shoulder: 0.8, chest: 0.6, back: 0.4 } },
  { id: 'bridgeup', name: 'Bridge from the bed', how: 'Feet on the bed, palms on the floor', hold: 'Push up and stay', back: 'Slowly down', tempo: 15, stay: 8, from: 'chestedge',
    risk: 'Shoulder pinches? Hands wider. Wrists hurt? Folded towel under your palms.', out: 'Back onto the bed, then roll sideways.', need: 'bed', without: 'puppy', works: { back: 0.9, shoulder: 1, strong: 0.5 } },
  { id: 'bridge', name: 'Bridge', how: 'Push up, chest over your hands', hold: 'Push up and stay', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 0.9, strong: 0.5 } },
  { id: 'bridgelong', name: 'Straight leg bridge', how: 'Push up, straighten your legs', hold: 'Push up, legs straight', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 1 } },
  { id: 'bridgeclose', name: 'Narrow bridge', how: 'Push up, walk your hands in', hold: 'Push up, hands closer', back: 'Slowly down', tempo: 15, stay: 8,
    risk: LOWBACK, out: OUTBRIDGE, works: { back: 1, shoulder: 0.6 } },
  { id: 'wallwalk', name: 'Wall walk', how: 'Hands walk down the wall, then up', hold: 'Walk down slowly', back: 'Walk back up', tempo: 20, stay: 5,
    risk: 'Only as low as you can walk back up.', need: 'wall', without: 'bridgeclose', works: { back: 1, hipflex: 0.4, shoulder: 0.6 } },
  { id: 'dropback', name: 'Drop back to bed', how: 'Hips forward, reach back to a firm edge', hold: 'Hips forward, reach back', back: 'Push back up', tempo: 20, stay: 5, care: true, helper: true,
    risk: 'Can hurt your spine. Learn it with a helper.', need: 'bed', without: 'wallwalk', why: 'strength and balance', works: { back: 1, hipflex: 0.4, strong: 0.5 } },
  { id: 'standup', name: 'Drop back, stand up', how: 'Hips forward, hands to the floor', hold: 'Hips forward, reach back', back: 'Stand up', tempo: 20, stay: 5, care: true, helper: true,
    risk: 'Can hurt your spine. Learn it with a helper.', why: 'strength and balance', works: { back: 1, hipflex: 0.5, strong: 0.6 } },
  { id: 'scorpion', name: 'Feet to head', how: 'On your belly, chest up, feet to head', hold: 'Chest up, feet in', tip: 'Lift your chest first, low back long', still: true,
    risk: SPINE, works: { back: 1, quad: 0.5, upback: 0.6 } },
  { id: 'standscorpion', name: 'Scorpion', how: 'Pull your foot up behind your head', hold: 'Pull your foot up', back: 'A little lower', tempo: 14, stay: 6, sides: { say: ['Left foot up', 'Right foot up'] },
    risk: 'Wobbly? Stand next to a wall. Low back pinches? Pull less.', works: { back: 1, hipflex: 0.8, quad: 0.6, shoulder: 0.7 } },
  { id: 'needle', name: 'Needle', how: 'Wall in front to catch you, leg up', hold: 'Straighten it up', back: 'Bend it again', tempo: 14, stay: 6, sides: { say: ['Left leg up', 'Right leg up'] },
    risk: LOWBACK, need: 'wall', without: 'scorpion', works: { back: 1, hipflex: 1, ham: 0.8, shoulder: 0.6 } },

  // ── shoulders and chest ────────────────────────────────────────────────────
  { id: 'puppy', name: 'Puppy pose', how: 'Kneel, hips over knees, let your chest sink', ease: 'Hands wider, chest higher', hold: 'Let your chest sink', tip: 'Arms long, hips above your knees', feel: 'Feel it in your armpits and chest',
    press: ['Press your hands down', 'Relax, sink'], risk: ARMS, works: { shoulder: 1, upback: 1 } },
  { id: 'puppychin', name: 'Chest to floor', how: 'Kneel, hips over knees, chest and chin down', hold: 'Chest to the floor', tip: 'Weight on your hands, not your chin', feel: 'Feel it in your armpits and chest',
    press: ['Press hands down, chin lightly', 'Relax, sink'], risk: ARMS, works: { shoulder: 1, upback: 1 } },
  { id: 'chesthang', name: 'Chest hang', how: 'Kneel, hands on the bed, chest sinks', ease: 'Hands wider, chest higher', hold: 'Let your chest sink', tip: 'Arms long, hips above your knees', feel: 'Feel it in your armpits and chest',
    press: ['Press your hands down', 'Relax, sink'], risk: ARMS, need: 'bed', without: 'puppychin', works: { shoulder: 1, upback: 1 } },

  // ── lying down, for bed ────────────────────────────────────────────────────
  { id: 'twist', name: 'Lying twist', how: 'Lie down, knees to one side, shoulder down', hold: 'Shoulder stays down', tip: 'Keep your upper shoulder heavy', feel: 'Feel it along your side', sides: { say: ['Knees to the right', 'Knees to the left'] },
    works: { side: 0.8, twist: 1, chest: 0.5 } },

  // ── chest stand ────────────────────────────────────────────────────────────
  { id: 'forearmstand', name: 'Forearm stand', how: 'Heels on the wall, head off the floor', ease: 'One foot down, push the floor away', hold: 'Push the floor away', tip: 'Long neck, head off the floor', still: true,
    risk: 'Arms shake? Bring one foot down first.', why: 'for full-body contortion', need: 'wall', without: '-', works: { strong: 1, shoulder: 0.6 } },
  { id: 'cheststandwall', name: 'Chest stand, wall', how: 'On your belly, walk feet up the wall', hold: 'Weight on your shoulders', tip: 'Press your hands down, chin light', still: true, care: true, helper: true,
    risk: HELPER, need: 'wall', without: '-', works: { upback: 1, back: 1, neck: 0.4 } },
  { id: 'cheststand', name: 'Chest stand', how: 'Weight on your shoulders, not your neck', hold: 'Weight on your shoulders', tip: 'Press your hands down, chin light', still: true, care: true, helper: true,
    risk: HELPER, works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'cheststandfloor', name: 'Chest stand, feet down', how: 'Feet sink slowly toward the floor', hold: 'Weight on your shoulders', tip: 'Press your hands down, chin light', still: true, care: true, helper: true,
    risk: 'Can hurt neck and spine, learn with a helper. Dizzy? Come out.', works: { upback: 1, back: 1, neck: 0.5 } },
  { id: 'forearmscorpion', name: 'Forearm scorpion', how: 'Toes walk down the wall, chest forward', hold: 'Head off the floor', tip: 'Chest forward, push the floor away', still: true,
    risk: LOWBACK, why: 'for full-body contortion', need: 'wall', without: '-', works: { strong: 1, back: 0.8 } },

  // ── what the neck and the wrists need before they carry anything ───────────
  { id: 'chinlift', name: 'Look up', how: 'Long neck, lift your chin slowly', hold: 'Chin up slowly', tempo: 4, risk: 'Neck pinches or arms tingle? Lower your chin.', why: 'gets your neck ready', works: { neck: 1 } },
  { id: 'wrists', name: 'Wrist rocks', how: 'Hands flat, rock your shoulders forward', hold: 'Rock forward and back', tempo: 5, why: 'gets your wrists ready', works: { wrist: 1 } },
]

export const EX: Record<string, Exercise> = Object.fromEntries(list.map((e) => [e.id, e]))
export const ALL = list
export const AREAS: Muscle[] = ['ham', 'hipflex', 'quad', 'add', 'hip', 'round', 'instep', 'back', 'upback', 'shoulder', 'neck', 'side', 'strong']
