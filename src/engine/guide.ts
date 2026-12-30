/* How to do it right, for whoever wants to read it: nothing of this is said or shown during a hold, it lies behind one button.
   Everyday words, one movement per line, and the first line always says where one starts. The tests count the words. Reasons: docs/PROGRAM.md */

export interface Guide {
  /** one after the other, three to five steps of at most 13 words */
  steps: string[]
  /** what the feet do */
  toes: string
  /** where one feels it, or how one knows that it is right */
  feel: string
  /** the usual mistake … */
  wrong: string
  /** … and the way out of it */
  fix: string
  /** the feet, in three words: said while one gets into it. Only where it makes a difference */
  cue?: string
  /** the hips have to look ahead: there is a drawing for that */
  square?: true
}

/** Square hips. It is the same everywhere, so it stands here once: one thing to look at, no free hand needed; and one to feel, for whoever has one free. */
export const SQUARE = {
  title: 'Square hips',
  what: 'Both hips face forward. Think of the button on your jeans: it looks straight ahead, like your front foot.',
  check: 'Look down at the button. Does it look ahead, or to the side of your back leg?',
  fix: 'To the side? Come up a little. Push the hip of your back leg forward, until the button looks ahead.',
  touch: 'Or feel it: a finger on each hip bone, the two bones at the front of your pelvis. Both face forward? Square.',
}

/** What to look for in the picture from above: one line, drawn over it, and a few words. hips: across her pelvis, where her back does not hide it. legs: from foot to foot. shins: along both of them */
export interface Seen { line?: 'hips' | 'legs' | 'shins'; say: string }
const ACROSS: Seen = { line: 'hips', say: 'Hips straight across, both legs on one line.' }, AHEAD: Seen = { say: 'Hips and chest look at your front foot.' }, WIDE: Seen = { line: 'legs', say: 'Hips a little behind your feet.' }, LINE: Seen = { line: 'legs', say: 'Both legs on one line.' }, OPEN: Seen = { say: 'Both legs equally wide, chest in the middle.' }
export const ABOVE: Record<string, Seen> = {
  splitfloor: ACROSS, splitmid: ACROSS, splithalf: AHEAD, splitlow: AHEAD, split: AHEAD, oversplitback: AHEAD, oversplit: AHEAD, oversplitboth: AHEAD,
  halfsplit: { line: 'hips', say: 'Hips straight across, not turned to one side.' }, pigeon: { line: 'hips', say: 'Hips straight across, back leg straight behind you.' },
  frog: { line: 'shins', say: 'Feet straight behind your knees.' },
  middlefloor: WIDE, middlemid: WIDE, middlehalf: WIDE, middlelow: LINE, middle: LINE, middleover: LINE,
  straddle: OPEN, pancake: OPEN, pancakeflat: OPEN,
}

const POINT = 'Point your toes', FLEX = 'Flex your feet'
/** the drawing stands right below this one */
export const BUTTON = 'Turn your hips, until your jeans button looks at your front foot.'
/** and the other drawing below this one: a lunge from the side, with a hollow and with a flat low back */
export const TUCK = 'Squeeze your butt, until your low back is flat, not hollow.'
const KNEEL = 'Kneel, one heel out in front, hands on the floor.'
/** The simplest way to square hips: with the toes tucked under and the knee off the floor the back thigh can only face down, and the hip above it comes along. The foot is laid down long again, and the hip stays */
const LIFT = 'Tuck your back toes under and lift that knee: thigh faces the floor.', LAY = 'Lay that foot down long, then slide your front heel away.'
const STOP = 'Stop when it pulls, but you still breathe calmly.', TABLE = 'Push your butt behind you, back flat like a table.'
const HAM = 'Behind your front thigh, in the middle. Not under your butt, not behind your knee.', BOTH = 'Behind your front thigh, and high on the front of your back leg.'
/** a pull behind the knee is mostly the nerve, not the muscle: a little bend, and it goes to the middle of the thigh. Not where the legs are meant to be straight */
const HAMKNEE = 'Behind your front thigh, in the middle. Behind your knee? Bend it a little.', BOTHKNEE = 'Front of your back hip, behind your front thigh. Behind your knee? Bend it a little.'
const LONGFEET = 'Point both feet softly. The back foot lies on its top.', HEEL = 'Slide on your heel. Then point both feet softly, back foot on its top.'
const DOWN = 'Flex: pull your toes toward your knees. They look forward, weight on the inner edge.', WHEEL = 'First point and flex slowly. Then point them softly, kneecaps up.'
const HANDS = 'Loose. Your hands hold them in the middle, not at the toes.', LONGONE = 'Point that foot softly, ankle straight, not turned in.', FLAT = 'Feet flat, toes forward.', TOPS = 'The tops of your feet lie on the floor.', LONG = 'Straight, heels together, never curled.', FIRM = 'Flex that foot, so the ankle stays firm.'
const INNER = 'Both inner thighs the same, nothing at your knees.', MID = 'Behind your thighs, in the middle.', DEEP = 'Deep in your hip, not in your knee.', FACE = 'Let your head sink, face toward your pelvis.'

const split = (steps: string[], toes: string, feel: string, wrong = 'Your hips turn to the side of your back leg.', fix = 'Come up a little, turn the button forward, then sink again.'): Guide => ({ steps, toes, feel, wrong, fix, cue: POINT, square: true })
const wide = (steps: string[], wrong = 'It pulls on the inner side of your knees.', fix = 'Come up a little, squeeze your thighs, lean more on your hands.'): Guide => ({ steps, toes: DOWN, feel: INNER, wrong, fix, cue: FLEX })

export const GUIDE: Record<string, Guide> = {
  // ── front of the hips ──
  lungelong: {
    steps: ['Kneel on one knee, both hands on your front knee.', TUCK, 'Keep it flat and move your hips forward, until it pulls.', 'Still flat? Put your back knee further back and sink again.'],
    toes: 'Back foot pointed, straight behind you, its top on the floor. Front foot flat.', feel: 'At the front of your hip, on the side you kneel on.', wrong: 'Your low back gets hollow. Feel it with one hand.', fix: 'Come up a little and squeeze your butt again.', square: true,
  },
  sidequad: {
    steps: ['Sit down. Fold one leg back, that foot under your butt.', 'Lean back on your hands, then on your elbows.', 'Lie down, if your knee feels fine.', 'Hold your other knee and pull it to your chest.', 'Let the folded knee get heavy.'],
    toes: 'The top of the folded foot lies on the bed, toes straight back.', feel: 'Down the front of your thigh.', wrong: 'Your low back gets hollow and your knee floats up.', fix: 'Pull the other knee closer, or stay up on your elbows.',
  },

  // ── front split ──
  halfsplit: {
    steps: ['Kneel, then put one leg out straight in front.', 'Hands on the floor, beside your front leg.', 'Slide your hips back, until they are above your back knee.', 'Keep your back flat like a table.', 'Move your chest toward your front foot, your head last.'],
    toes: 'Point your front foot softly, heel on the floor. The back foot lies on its top.', cue: POINT, feel: HAMKNEE, wrong: 'Your back rounds and your head drops.', fix: 'Come up, make your back flat, go less deep.', square: true,
  },
  splitfloor: split(['Kneel, one hand on each side: floor, blocks or thick books.', 'Put one heel out in front. Your back knee stays.', BUTTON, 'Slide your front heel away slowly. Your hips sink.', STOP], HEEL, HAMKNEE),
  splitmid: split([KNEEL, BUTTON, LIFT, LAY, 'Lift your chest, breathe out, and sink a little more.'], HEEL, BOTHKNEE),
  splithalf: split([KNEEL, BUTTON, LIFT, LAY, 'Chest up, only your fingertips on the floor, and sink.'], LONGFEET, BOTHKNEE),
  splitlow: split([KNEEL, BUTTON, LIFT, LAY, 'Both legs straight. Sit tall, breathe out, and sink.'], LONGFEET, BOTH),
  split: split([KNEEL, BUTTON, LIFT, LAY, 'Legs straight, back kneecap to the floor. Hands away, sit tall.'], LONGFEET, 'Both butt cheeks are equally low. Nothing hurts under your butt.', 'You sit on one side of your butt.', 'Come up, turn the button forward, go down again.'),
  oversplitback: split(['Back shin on firm, folded towels. They start a hand below your knee.', BUTTON, 'Slide only your front heel away. The back shin stays there.', 'Squeeze both thighs, hands on the floor.', 'Let your hips sink slowly.'], 'Point both feet softly. The raised one hangs free behind the towels.', 'High on the front of your back leg, not in your knee.', undefined, 'Come up, turn the button forward, back kneecap down.'),
  oversplit: split(['Go into your split, hands on the floor.', 'Push folded towels under your front calf, your heel past them.', BUTTON, 'Squeeze both thighs. Your hands carry you.', 'Let your hips sink slowly.'], LONGFEET, HAM, 'Only your heel is on the towels. That bends your knee backward.', 'Put your calf on them.'),
  oversplitboth: split(['Make two equal piles: towels, later firm cushions or thick books.', 'Back shin on one. It starts a hand below your knee.', 'Front calf on the other, your heel past it.', BUTTON, 'Squeeze both thighs, hands on the floor, and let your hips sink.'], 'Point both feet softly. Both hang free, past the towels.', BOTH),

  // ── middle split ──
  frog: {
    steps: ['Kneel on something soft, forearms on the floor.', 'Slide your knees apart.', 'Feet straight behind your knees, just as wide apart.', 'Push your hips back toward your heels.', 'Breathe out and let them sink.'],
    toes: 'Flex: pull your toes toward your knees. They look out to the sides.', cue: FLEX, feel: 'Both inner thighs the same, not your knees.', wrong: 'Your feet come together behind you.', fix: 'Move them as wide as your knees.',
  },
  halffrog: {
    steps: ['Kneel with your knees wide, forearms on the floor.', 'Put one leg out straight to the side.', 'Keep your hips in the middle.', 'Push them back and let them sink.'],
    toes: 'Flex both feet. On the straight leg the toes look forward.', cue: FLEX, feel: 'The inner thigh of the straight leg, not the knee.', wrong: 'You lean over to the bent leg.', fix: 'Move your hips back to the middle.',
  },
  middlefloor: wide(['Stand with your legs very wide, hands on the floor.', 'Toes and knees look forward.', TABLE, 'Slide your feet apart slowly. Your hands carry you.', STOP]),
  middlemid: wide(['Stand with your legs very wide, toes and knees forward.', 'Go down onto your forearms.', TABLE, 'Slide your feet a little wider with every breath out.']),
  middlehalf: wide(['Stand with your legs very wide, toes and knees forward.', 'Go down onto your forearms.', TABLE, 'Slide your feet a little wider with every breath out.', 'Your butt stays back, your hips sink lower.']),
  middlelow: wide(['Go down on your forearms, feet very wide.', 'Move your hips forward, until both legs make one straight line.', 'Let your belly and your pelvis sink.'], 'Your butt is behind your legs. That is a straddle.', 'Come up a little and move your hips forward.'),
  middle: {
    steps: ['Sit, legs as wide as they go, kneecaps facing the ceiling.', 'Hands in front of you. Lean forward and lift your butt a little.', 'Move your hips forward, until both legs make one straight line.', 'Lean on your hands and let your pelvis sink slowly.', 'Once you are down, walk your hands in and sit up.'],
    toes: 'Flex them while you lean in. Point them once you hold still.', feel: 'Both inner thighs. Flat means: pelvis on the floor, legs in one line.', wrong: 'You turn your legs out when you are nearly down.', fix: 'Come up, sit, and turn your kneecaps up first.',
  },
  middleover: {
    steps: ['Sit, legs wide. Equal piles under both calves: towels, later firm cushions.', 'The piles close to your knees, kneecaps up.', 'Hands in front of you. Lean forward and lift your butt.', 'Both legs in one straight line, squeeze your thighs.', 'Lean on your hands. Your pelvis sinks slowly to the floor.'],
    toes: 'Flex them while you lean in. Point them once you hold still.', feel: INNER, wrong: 'The towels are under your feet, and it pulls in your knees.', fix: 'Come up and move them closer to your knees.',
  },
  machine: {
    steps: ['Sit at the very back of the seat, chest up.', 'Pull your butt cheeks back with your hands, then sit tall.', 'Legs on the pads, kneecaps facing the ceiling.', 'Turn the wheel until you feel your inner thighs. Stop.', 'Breathe out, and turn it a little more.'],
    toes: WHEEL, feel: 'Both inner thighs the same, and you breathe calmly.', wrong: 'Your back rounds.', fix: 'Turn the wheel back a little and sit tall again.',
  },

  // ── straddle and pancake ──
  widestand: {
    steps: ['Stand with your legs wide, toes forward.', 'Push your butt behind you.', 'Lean forward, back flat like a table.', 'Hands on your shins or on the floor.'],
    toes: FLAT, feel: 'Behind and inside your thighs.', wrong: 'Your back rounds.', fix: 'Come higher and push your butt back more.',
  },
  straddle: {
    steps: ['Sit with your legs wide, kneecaps facing the ceiling.', 'Pull your butt cheeks back with your hands.', 'Sit tall, so your low back is not round.', 'Move your belly forward and down.', 'Walk your hands away from you.'],
    toes: WHEEL, feel: 'Both inner thighs, and your back stays long.', wrong: 'Your low back is round and you lean back.', fix: 'Sit on a pillow or a block and start again.',
  },
  pancake: {
    steps: ['Sit with your legs wide, kneecaps facing the ceiling.', 'Pull your butt cheeks back with your hands, then sit tall.', 'Your belly goes toward the floor first.', 'Then your elbows go down.', 'Your head comes last.'],
    toes: 'Point them softly, kneecaps still up.', cue: POINT, feel: 'Both inner thighs. Your belly gets closer to the floor.', wrong: 'Your head goes first and your back rounds.', fix: 'Look ahead and start with your belly.',
  },
  pancakeflat: {
    steps: ['Sit with your legs wide, kneecaps facing the ceiling.', 'Pull your butt cheeks back with your hands, then sit tall.', 'Belly down, then chest, then chin.', 'Arms long in front of you.', 'Breathe out and let your weight sink.'],
    toes: 'Point them softly, kneecaps still up.', cue: POINT, feel: 'Both inner thighs, and your belly lies on the floor.', wrong: 'Your knees roll forward.', fix: 'Come up a little and turn your kneecaps up.',
  },

  // ── forward fold ──
  jackknife: {
    steps: ['Squat down and hold your ankles.', 'Press your chest onto your thighs.', 'Your chest stays there. Push your hips up.', 'Hold a moment, bend your knees, then again.'],
    toes: FLAT, feel: MID, wrong: 'Your chest comes off your thighs.', fix: 'Bend your knees more. They need not be straight.',
  },
  pikefold: {
    steps: ['Sit with your legs out in front of you.', 'Bend your knees, until your belly lies on your thighs.', 'Slide your heels away. Your belly stays on your thighs.', 'Then your chest goes down, your head last.', 'Hold your shins or ankles and pull softly.'],
    toes: 'Point them softly. Do not pull them toward you.', cue: POINT, feel: MID, wrong: 'Only your back rounds.', fix: 'Bend your knees and put your belly down first.',
  },

  // ── the round back ──
  roundsit: {
    steps: ['Sit, the soles of your feet together, knees out.', 'Feet about a forearm away from you.', 'Sit back a little, so your low back is round.', 'Hold your feet and round your whole back.', 'Bring your face toward your pelvis.'],
    toes: HANDS, feel: 'Your whole back, from neck to tailbone.', wrong: 'Your back stays flat.', fix: 'Sit back more and pull your belly in.',
  },
  lyingcurl: {
    steps: ['Lie on your back, knees bent and open.', 'Hold your feet.', 'Pull them over you, until your butt lifts a little.', 'Bring your face toward your pelvis. Neck tired? Head down.'],
    toes: 'Flex them, so your hands do not slip off.', cue: FLEX, feel: 'Your whole back gets long, and your tailbone is off the floor.', wrong: 'You roll far back onto your neck.', fix: 'Come down, until your shoulder blades carry you.',
  },
  garland: {
    steps: ['Squat down, feet a bit wider than your hips.', 'Knees wide, toes out a little.', 'Hands on the floor in front of you.', 'Walk them forward. Your chest sinks between your thighs.', 'Let your head hang and your back round.'],
    toes: 'Feet flat, toes out like your knees.', feel: 'Your whole back and the back of your hips.', wrong: 'Your heels come up and you tip forward.', fix: 'Put a rolled towel under your heels.',
  },
  ploughbed: {
    steps: ['Fold towels flat and firm, one hand width high, near the bed.', 'Lie down, shoulders and elbows on them, head on the floor.', 'Press your arms down. Lift your legs slowly over your head.', 'Hands on your back, hips above your shoulders.', 'Feet on the bed. Bend your knees: your back rounds more.'],
    toes: 'Once they rest on the bed, point them softly.', feel: 'The weight is on your shoulders, and you breathe calmly.', wrong: 'The weight is on your neck.', fix: 'Come down slowly and fold the towels higher.',
  },
  kneesears: {
    steps: ['Lie down, shoulders and elbows on folded towels, head on the floor.', 'Press your arms down. Lift your legs slowly over your head.', 'Hands on your back, hips above your shoulders.', 'Bend your knees. They sink beside your ears.', 'Later, lay your arms on the floor, away from your head.'],
    toes: 'Point them softly, their tops on the floor.', feel: 'Your whole back is round, and your throat feels free.', wrong: 'You push your knees down.', fix: 'Let them hang and breathe out.',
  },
  tortoisebent: {
    steps: ['Sit with your legs wide, knees bent, feet flat.', 'Lean forward. Slide your arms under your knees, from the inside.', 'Round your whole back.', FACE],
    toes: 'Feet flat, whole soles on the floor.', feel: 'Your whole back and the back of your hips.', wrong: 'You push your chest flat to the floor.', fix: 'Make your back round instead.',
  },
  tortoiseclasp: {
    steps: ['Sit, knees bent and wide, heels eight hand widths from your butt.', 'Arms under your knees, from the inside.', 'Turn your arms and reach around to your low back.', 'Hold your hands there, or a T-shirt between them.', FACE],
    toes: 'Point them softly, heels on the floor.', cue: POINT, feel: 'Your whole back and your shoulders. One hand width is your palm.', wrong: 'You pull hard and your shoulder pinches.', fix: 'Arms forward again. Next time use a T-shirt.',
  },

  // ── legs behind the head and the back ──
  figure4: {
    steps: ['Lie on your back, knees bent, feet on the floor.', 'Put one ankle just above the other knee, foot past it.', 'Hold the crossed leg at its knee and its shin.', 'Pull its knee toward your other shoulder.'],
    toes: FIRM, feel: 'The side of your butt, not your knee.', wrong: 'You pull on the foot.', fix: 'Pull at the knee and the shin instead.',
  },
  pigeon: {
    steps: ['On hands and knees, bring one knee forward, behind that hand.', 'Lay its foot across, in front of your other hip.', 'Slide your back leg straight behind you.', 'Front hip in the air? Put a pillow under it.', 'Hips face forward. Walk your hands out, chest down on your leg.'],
    toes: 'Point the front foot softly, ankle straight, not turned in. Back foot straight, on its top.', cue: POINT, feel: 'Deep in your butt, on the side of your front leg.', wrong: 'You roll over onto the hip of your front leg.', fix: 'Pull that foot closer, or push a pillow under that hip.',
  },
  pigeonfar: {
    steps: ['Start in your pigeon, hands on the floor.', 'Move your front foot forward, one hand width at a time.', 'At most until your shin lies straight across in front of you.', 'Hips level. Walk your hands out, chest down on your leg.'],
    toes: 'Flex your front foot, so the ankle stays firm. Back foot straight, on its top.', feel: 'Deep in your butt, on the side of your front leg.', wrong: 'Your hip lifts, or it pulls in your knee.', fix: 'Move your foot one hand width back toward your hip.',
  },
  foottoface: {
    steps: ['Sit tall, one leg bent on the floor.', 'Hold the other leg above the ankle, with both hands.', 'Move its knee out and back first.', 'Then bring the foot toward your face.'],
    toes: LONGONE, feel: DEEP, wrong: 'Your face goes down to the foot.', fix: 'Sit tall and move the knee back more.',
  },
  legtoshoulder: {
    steps: ['Sit tall, one leg bent on the floor.', 'Lift the other leg. The opposite hand holds it above the ankle.', 'Push your free arm under that knee, from the inside.', 'Go on until the knee lies high on your upper arm.', 'Put that hand on the floor beside you.'],
    toes: LONGONE, feel: DEEP, wrong: 'You round forward to get under it.', fix: 'Sit tall and lift the leg higher.',
  },
  lbhlying: {
    steps: ['Lie on your back, one leg long on the floor.', 'Hold the other shin, knee out, and pull it over that shoulder.', 'Lift your head. Put the shin behind it, low on your shoulders.', 'Push your head back softly. Only then let the foot go.', 'With each breath out, push the shin lower. Your head pushes no harder.'],
    toes: 'Flex that foot, so it does not slip.', feel: 'Deep in your hip. Nothing presses on your neck.', wrong: 'The shin presses on your neck.', fix: 'Push it lower, onto your shoulders, or come out.',
  },
  lbback: {
    steps: ['Sit. Put one leg behind your head, shin on your shoulders.', 'Lean to your other side, onto that forearm.', 'Hold the shin and push it lower, across your back.', 'The foot comes out under your other armpit.', 'Put that arm over the shin, then sit up.'],
    toes: 'Point it to slip under your armpit. Then flex it, so it hooks.', feel: 'Deep in your hip, and your head is free.', wrong: 'The shin stays on your neck.', fix: 'Take it off, move your knee further out, try again.',
  },
  lbh2: {
    steps: ['Lie on your back.', 'Put the first leg behind your head and hold it.', 'Bring the second leg over the first.', 'Cross your ankles, so they hold each other.', 'Push your head back softly.'],
    toes: 'Flex both feet, so they hook.', feel: 'Deep in both hips, and you breathe calmly.', wrong: 'The shins bend your neck forward.', fix: 'Bring them lower, onto your shoulders.',
  },
  halfknot: {
    steps: ['Lie on your back. Put one leg behind your upper back.', 'Its foot comes out under your other armpit. Arm over that shin.', 'Bring the other shin over your head, onto your shoulders.', 'Push your head back softly.', 'Out: this leg off your head first, then the other.'],
    toes: 'Point the first to slip under your armpit. Then flex both, so they hook.', feel: 'Deep in both hips, and your head is free.', wrong: 'The upper shin bends your neck forward.', fix: 'Push it lower, onto your shoulders, or take it off.',
  },
  knot: {
    steps: ['Lie on your back. Put one leg behind your upper back.', 'Its foot comes out under your other armpit.', 'Pull the second shin behind you, over the first.', 'That foot comes out under the other arm.', 'Arms over both shins. Round your back, face toward your pelvis.'],
    toes: 'Point them to slip under your armpits. Then flex them, so they hook.', feel: 'Deep in both hips, and along your round back.', wrong: 'The second leg does not come over.', fix: 'Push the first shin lower across your back, then try again.',
  },

  // ── feet ──
  heelsit: {
    steps: ['Kneel, the tops of your feet on the floor.', 'Heels together.', 'Sit back onto your heels, hands on the floor in front.', 'When it feels easy, sit tall. Then lean back a little.'],
    toes: 'They point straight behind you, never curled under.', feel: 'The tops of your feet and ankles.', wrong: 'Your heels fall apart.', fix: 'Press them together, even if you sit higher.',
  },
  airpoint: {
    steps: ['Sit down, legs long, hands behind you.', 'Point your ankles first, then straighten your toes.', 'Point as hard as you can for three seconds.', 'Let go slowly, until your feet are loose.', 'Then point again. Do not pull your feet up in between.'],
    toes: 'They point, straight and never curled.', feel: 'Your calves and the soles of your feet work.', wrong: 'Your toes curl under.', fix: 'Point a little softer and straighten your toes.',
  },
  insteplift: {
    steps: ['Sit on your heels, the tops of your feet on the floor.', 'Hands on the floor behind you.', 'Lean back and lift your knees.', 'Your weight goes onto the tops of your feet.'],
    toes: LONG, feel: 'The tops of your feet. Nothing pinches behind your ankles.', wrong: 'Your ankles roll out to the sides.', fix: 'Heels together, knees lower.',
  },
  instephigh: {
    steps: ['Sit on your heels, the tops of your feet on the floor.', 'Hands behind you. Lean back and lift your knees.', 'Lift your knees as high as you can.', 'Take weight off your hands, little by little.'],
    toes: LONG, feel: 'The top of your foot, in the middle. Nothing pinches behind your ankles.', wrong: 'Your toes curl under.', fix: 'Lower your knees and straighten them again.',
  },

  // ── backbends ──
  chestpillow: {
    steps: ['Roll up a towel.', 'Lie on it, right under your shoulder blades.', 'Knees bent, butt and head on the floor.', 'Arms long above your head. Breathe.'],
    toes: FLAT, feel: 'Your upper back opens, not your low back.', wrong: 'The roll is too low.', fix: 'Move it up, under your shoulder blades.',
  },
  chestedge: {
    steps: ['Lie on the bed, knees bent, head toward the edge.', 'Slide out, until the edge is under your shoulder blades.', 'Let your head and arms hang.', 'Breathe into your chest.'],
    toes: FLAT, feel: 'Your chest and armpits, and your neck is relaxed.', wrong: 'Your low back hangs over the edge.', fix: 'Slide back onto the bed.',
  },
  bridgeup: {
    steps: ['Start with your back over the edge of the bed.', 'Feet on the bed, palms on the floor.', 'Push the floor away, until your arms are straight.', 'Stay a moment, then come down slowly.'],
    toes: 'Feet flat on the bed, toes away from you.', feel: 'Your arms are straight, and your shoulders open.', wrong: 'Your elbows go out to the sides.', fix: 'Turn them in before you push.',
  },
  bridge: {
    steps: ['Lie on your back, feet close to your butt.', 'Palms beside your ears, fingers toward your shoulders.', 'Push up, until your arms are straight.', 'Push your chest over your hands.'],
    toes: FLAT, feel: 'Your shoulders and upper back, not only your low back.', wrong: 'Your feet turn out and your knees fall apart.', fix: 'Point both straight ahead.',
  },
  bridgelong: {
    steps: ['Push up into your bridge.', 'Walk your feet a little away.', 'Straighten your legs.', 'Push your chest past your hands.'],
    toes: FLAT, feel: 'Your shoulders and your chest, much more.', wrong: 'Your arms bend.', fix: 'Come down, and walk your feet less far.',
  },
  bridgeclose: {
    steps: ['Push up into your bridge.', 'Walk your hands toward your feet, small steps.', 'Push your hips up high.', 'Stop before your arms bend.'],
    toes: FLAT, feel: 'Your whole back bends like one long curve.', wrong: 'It bends only in your low back.', fix: 'Walk back a little and lift your chest.',
  },
  wallwalk: {
    steps: ['Stand an arm’s length from a wall, back to it.', 'Arms up beside your ears, hips forward, chest up.', 'Lean back, until your hands touch the wall.', 'Walk them down slowly.', 'Walk back up before you get tired.'],
    toes: FLAT, feel: 'Your hips stay forward, above your feet.', wrong: 'Your hips move back to the wall.', fix: 'Push them forward again.',
  },
  dropback: {
    steps: ['Stand with your back to a firm bed.', 'Arms up beside your ears, hips forward, chest up.', 'Look back and reach for the edge.', 'Land softly on long arms, then push back up.'],
    toes: FLAT, feel: 'You reach the edge slowly, without falling.', wrong: 'You drop the last bit.', fix: 'Use something higher.',
  },
  standup: {
    steps: ['Stand, feet as wide as your hips.', 'Arms up beside your ears, hips forward, chest up.', 'Look for the floor and land on long arms.', 'Rock forward onto your feet and stand up.'],
    toes: FLAT, feel: 'Your hands land quietly.', wrong: 'Your knees shoot forward and you fall.', fix: 'Hips forward first, then reach back.',
  },
  scorpion: {
    steps: ['Lie on your belly, forearms on the floor.', 'Lift your chest first.', 'Bend your knees, feet toward your head.', 'Breathe and let them come closer.'],
    toes: 'Point them. A cramp in your calf? Let go for a moment.', cue: POINT, feel: 'Your upper back and the front of your thighs.', wrong: 'Your low back pinches.', fix: 'Come out slowly. Next time bring your feet less close.',
  },
  standscorpion: {
    steps: ['Stand next to a wall.', 'Hold one foot behind you, with both hands.', 'Turn your elbows up beside your ears.', 'Chest up. Pull the foot up behind your head.'],
    toes: 'Point the upper foot. The other one stands flat.', feel: 'Your chest stays up while the foot rises.', wrong: 'You tip forward.', fix: 'Lift your chest and pull less.',
  },
  needle: {
    steps: ['Stand, a wall in front of you.', 'Hold one foot behind you, above your head.', 'Chest up.', 'Straighten that leg slowly.'],
    toes: 'Point the upper foot. The other one stands flat.', feel: 'Your leg gets long, and your chest stays up.', wrong: 'Your hip turns out to the side.', fix: 'Bend the leg again and turn it back.',
  },

  // ── shoulders and chest ──
  puppy: {
    steps: ['Go on your hands and knees.', 'Hips stay above your knees.', 'Walk your hands forward.', 'Let your chest and forehead sink.'],
    toes: TOPS, feel: 'Your armpits and your chest.', wrong: 'Your hips slide back to your heels.', fix: 'Move them above your knees.',
  },
  puppychin: {
    steps: ['Go on your hands and knees.', 'Walk your hands far forward, hips above your knees.', 'Let your chest sink to the floor.', 'Chin down, almost no weight on it.'],
    toes: TOPS, feel: 'Your armpits and your chest, and your neck is relaxed.', wrong: 'Your weight is on your chin.', fix: 'Press more into your hands.',
  },
  chesthang: {
    steps: ['Kneel in front of a bed.', 'Hands on the bed, arms long.', 'Hips above your knees.', 'Let your chest sink below your hands.'],
    toes: TOPS, feel: 'Your armpits and your chest.', wrong: 'Your elbows bend.', fix: 'Move your knees a little back.',
  },

  // ── lying down ──
  twist: {
    steps: ['Lie on your back, knees bent.', 'Let both knees fall to one side.', 'One hand on your knees, the other arm out.', 'Breathe out and let go.'],
    toes: 'Loose.', feel: 'Along your side.', wrong: 'Your upper shoulder lifts.', fix: 'Let your knees sink less.',
  },

  // ── chest stand ──
  forearmstand: {
    steps: ['Forearms on the floor, fingertips close to a wall.', 'Walk your feet in, hips high.', 'Kick up softly, heels to the wall.', 'Push the floor away, head off the floor.'],
    toes: 'Point them, legs long.', feel: 'Your head is well off the floor, and you feel tall.', wrong: 'You sink into your shoulders.', fix: 'Push the floor away.',
  },
  cheststandwall: {
    steps: ['Lie on your belly, feet toward the wall.', 'Walk your feet up the wall.', 'Chest and shoulders stay on the floor.', 'Arms long beside you, pressing down.'],
    toes: 'Soles or toes on the wall.', feel: 'Your shoulders carry you, and your chin is light.', wrong: 'Your neck carries you.', fix: 'Come down and start again.',
  },
  cheststand: {
    steps: ['Go up at the wall first.', 'Shoulders on the floor, arms press down.', 'Take one foot off, then the other.', 'Let your feet come over your head.'],
    toes: 'Point them.', feel: 'Your shoulders carry you, and your chin is light.', wrong: 'Your neck carries you.', fix: 'Put your feet back to the wall.',
  },
  cheststandfloor: {
    steps: ['Go into your chest stand.', 'Arms press down, shoulders heavy.', 'Let your feet sink slowly toward the floor.', 'Stay only as long as you breathe calmly.'],
    toes: 'Point them until they touch the floor.', feel: 'Your feet land softly, and your neck is quiet.', wrong: 'You let yourself fall.', fix: 'Go only as low as you can stop.',
  },
  forearmscorpion: {
    steps: ['Go up into your forearm stand, near the wall.', 'Bend your knees, toes on the wall.', 'Push your chest away from the wall, head off the floor.', 'Walk your toes down the wall.'],
    toes: 'Point them, toes on the wall.', feel: 'Your upper back, and your arms stay strong.', wrong: 'It bends only in your low back.', fix: 'Push your chest further away from the wall.',
  },

  // ── what gets something ready ──
  chinlift: {
    steps: ['Lie on your belly.', 'Make your neck long.', 'Lift your chin slowly, look ahead.', 'Then down again.'],
    toes: 'Loose.', feel: 'Your neck stays long the whole time.', wrong: 'You throw your head back.', fix: 'Go slower and less far.',
  },
  wrists: {
    steps: ['Go on your hands and knees.', 'Palms flat, fingers forward.', 'Rock your shoulders over your fingers.', 'Then back again.'],
    toes: 'Loose.', feel: 'Your wrists get warm.', wrong: 'Your palms lift off.', fix: 'Rock less far.',
  },
}

/** The three words about the feet for this exercise, where they matter. */
export const cueOf = (id: string): string | undefined => GUIDE[id]?.cue

/** The sign for the feet: where they go, and in a few words which ones. */
export interface Sign { is: 'point' | 'flex' | 'loose'; say: string; /** the voice needs a few more words than the sign has room for */ aloud?: string }
const s = (is: Sign['is'], say: string, aloud?: string): Sign => ({ is, say, aloud }), PT = s('point', POINT), FX = s('flex', FLEX), THAT = s('flex', 'Flex that foot'), UPPER = s('point', 'Point that foot'), FRONT = s('flex', 'Front foot flexed', 'Flex your front foot'), FREE = s('loose', 'Feet loose')
/** Where the feet make a difference beyond what is said aloud: while one gets into it, and in the hold. The same as in "Toes" above, never something new. */
const SIGNS: Record<string, { get?: Sign; hold?: Sign }> = {
  // flexed on the way in, where the knees carry; pointed once one is there
  middle: { get: FX, hold: PT }, middleover: { get: FX, hold: PT },
  // pointed to slip under the arm, flexed once it is through: then it hooks. In the legs behind the head the same
  lbback: { hold: THAT }, halfknot: { hold: FX }, knot: { hold: FX }, lbhlying: { get: THAT, hold: THAT }, lbh2: { get: FX, hold: FX },
  // the further forward the shin, the more a long foot turns in and takes the knee with it
  pigeonfar: { get: FRONT, hold: FRONT }, figure4: { get: THAT, hold: THAT },
  // not "that foot": from two metres nobody understands it
  foottoface: { get: PT, hold: PT }, legtoshoulder: { get: PT, hold: PT },
  // the first round begins with moving feet, and over the head they have to land first: only after that they point
  straddle: { hold: PT }, machine: { hold: PT }, ploughbed: { hold: PT }, kneesears: { hold: PT },
  // the floor points it anyway
  lungelong: { hold: s('point', 'Back foot pointed') },
  // the only one where they stay loose: the hands pull on them, and neither way helps the back
  roundsit: { hold: FREE },
  airpoint: { hold: PT }, standscorpion: { hold: UPPER }, needle: { hold: UPPER }, forearmstand: { hold: PT }, cheststand: { hold: PT }, cheststandfloor: { hold: PT },
}
/** What is said about the feet on the way in. */
export const FEET = [...new Set(Object.values(SIGNS).flatMap((x) => x.get?.aloud ?? x.get?.say ?? []))]
/** Is there a sign for the feet of this one, at any time? Asked with the name of the picture. */
export const signed = (picture: string) => { const id = picture.replace('_bed', '').replace(/feet$/, ''); return !!cueOf(id) || id in SIGNS }
/** How the voice says it. */
export const toldOf = (id: string): string | undefined => { const x = signOf(id, false); return x?.aloud ?? x?.say }
/** What the feet do now. */
export function signOf(id: string, hold: boolean): Sign | undefined {
  const c = cueOf(id)
  return c ? (c === FLEX ? FX : PT) : SIGNS[id]?.[hold ? 'hold' : 'get']
}
