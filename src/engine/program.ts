import type { BedSlot, Grow, Quiet, Session, Stages, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   Nine independent readers each wrote a program of their own, five judges compared all ten without knowing which
   was which, and this one is built from what won: the splits themselves from the first day in small steps, the stretches that open them right before them, and more
   time in the splits as the weeks go by. Every ladder starts at its first picture and ends at the goal.
   Seventh version: every exercise is a goal, a step of one, or opens exactly what stops one. Whatever served none of them is out, and both legs
   behind the back have their own way from the second day on.
   Eighth version, after three more readers: whatever is reached gives its time to what is still open. A flat split gets one long hold instead of three, the raised one
   comes every time; the wide fold stands before the middle split; the half frog left, and its minutes went to the legs behind the back and to the feet.
   Ninth version, after a second blind comparison with five others (second place) and what its judges took from the winner: the frog keeps its second set, a twist comes
   in the first months, the lying fold gave a set away, and a split that stands still is asked about after four weeks.
   Reasons, sources and what nobody knows: docs/PROGRAM.md */

/** On the turns between two high ones: flat once, then a low one that spares the sit bone or the knee. */
const LOWFRONT: Quiet = { ex: 'oversplitback', first: 'split', sets: 3, grow: [30, 30, 30] }
/** Both legs behind the head go on while the knot is learned: right after each leg alone behind the back, never with the plough. */
const BOTHBEHIND: Quiet = { ex: 'lbh2', prep: 'headpress', sets: 2, grow: [30, 30, 30] }
const LOWMIDDLE: Quiet = { ex: 'middleoverhalf', first: 'middle', sets: 3, grow: [30, 30, 30] }
/** The chest stand itself stays when the last two pictures come: they are on the forearms, and it is the goal. */
const CHESTSTAND: Quiet = { ex: 'cheststandfloor', prep: 'chinlift', sets: 3, grow: [10, 10, 10] }

const tracks: Track[] = [
  // ── front split day ────────────────────────────────────────────────────────
  { id: 'fold', title: 'Forward fold', goal: 'the deep front fold', more: 'halfsplit', levels: [
    // twice: in the first weeks nothing else trains the deep fold
    { ex: 'jackknife', sets: 2, ready: 'Are your knees almost straight, chest still on your thighs?' },
    { ex: 'pikefold', ready: 'Does your belly rest on your thighs?' },
    // never the first thing of the day: it rounds the back and pulls at the sit bones
    { ex: 'foldthrough', first: 'pikefold', sets: 2, grow: [20, 20, 30], rest: 'pikefold', ready: '' },
  ] },
  // `shift`: foot to head and the raised split take turns, the front of the hip gets only one of them in a session
  { id: 'hipflex', title: 'Front of the hips', goal: 'the front split', cold: 0, shift: 1, levels: [
    // one day of the plain lunge, then the long muscle down the thigh joins: it goes over the knee, so only a bent knee reaches it
    { ex: 'lungereach', ask: 1, ready: 'Can you lean over without a pinch in your low back?' },
    // the plain lunge stays as the first set: in the split the back knee is straight, and leaning over is all the side of the body gets
    { ex: 'heelpull', first: 'lungereach', ready: 'Can you kneel tall with your heel at your butt?' },
    { ex: 'reachback', first: 'heelpull', rest: 'heelpull', late: true, ready: 'Do your fingers reach your foot?', needs: [['back', 2]] },
    // a deep backbend with one leg back: the split alone does not get anybody ready for it
    { ex: 'lungehead', first: 'heelpull', rest: 'heelpull', late: true, grow: [20, 30, 45], ready: '', needs: [['front', 4], ['back', 5]] },
  ] },
  // the split itself from the first day on: hands on the floor, and lower step by step
  { id: 'front', title: 'Front split', goal: 'the front split', cold: 4, levels: [
    { ex: 'splitfloor', step: 'Hands on the floor', ask: 3, again: 2, twice: true, ready: 'Can you lift your chest and put little weight on your hands?' },
    { ex: 'splitmid', step: 'Chest rising', ask: 3, again: 2, twice: true, ready: 'Is your chest up, with only your fingertips on the floor?' },
    { ex: 'splithalf', step: 'Half way down', ask: 3, again: 2, twice: true, ready: 'Does only a fist fit under your front thigh?' },
    { ex: 'splitlow', step: 'A fist off the floor', ask: 3, again: 2, twice: true, ready: 'Does only a flat hand fit under your front thigh?' },
    // not only when it is flat: a raised leg is what closes the last gap
    { ex: 'split', step: 'Full split', ask: 3, again: 2, twice: true, ready: 'Are you two fingers from the floor, without groin or butt pain?' },
    // never longer than half a minute up there: what grows is how often and how high
    { ex: 'oversplitback', step: 'Back foot up', first: 'split', sets: 3, grow: [15, 20, 30], rest: 'split', ask: 6, ready: 'Do your hips touch the floor, without groin or butt pain?' },
    { ex: 'oversplit', step: 'Front foot up', first: 'split', sets: 3, grow: [15, 20, 30], rest: 'split', quiet: LOWFRONT, ask: 6, ready: 'Do your hips touch the floor, with knee and groin feeling fine?' },
    { ex: 'oversplitboth', step: 'Both feet up', first: 'split', sets: 3, grow: [15, 20, 30], rest: 'split', quiet: LOWFRONT, ask: 6, ready: 'Are your hips on the floor again, without groin or butt pain?',
      higher: { ask: 'A little higher', how: '# cm under each leg, sink slowly' } },
  ] },
  { id: 'shoulders', title: 'Shoulders and chest', goal: 'backbends', levels: [
    { ex: 'puppy', ready: 'Does your forehead rest on the floor with straight arms?' },
    { ex: 'puppychin', ready: 'Do your chest and chin rest easily?' },
    // once the chest lies on the floor, the floor ends the stretch: the hands go up, and the chest sinks further
    { ex: 'chesthang', first: 'puppychin', ready: '' },
  ] },
  // the upper back turns more easily than it bends back, and turning is a part of contortion of its own
  { id: 'twist', title: 'Twist', goal: 'backbends', levels: [{ ex: 'twist', ready: '' }] },
  { id: 'back', title: 'Backbend', goal: 'backbends', levels: [
    // the arms only hang: nothing for the wrists to get ready for yet
    { ex: 'chestedge', ask: 6, ready: 'Do your arms hang past your ears without any pinching?' },
    // the hang over the edge stays as the first set. The first push-up starts from there: feet high, hands on the floor, the easy way for stiff shoulders
    { ex: 'bridgeup', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'Are your arms straight, with your shoulders above your hands?' },
    { ex: 'bridge', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'Can you breathe calmly on straight arms?' },
    { ex: 'bridgelong', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'Do your arms point straight up from the floor?' },
    // a plain bridge before every harder one
    { ex: 'elbowbridge', prep: 'wrists', first: 'bridge', sets: 3, grow: [10, 10, 15], rest: 'bridgelong', ask: 6, ready: 'Do both elbows rest while you breathe calmly?' },
    { ex: 'bridgeclose', prep: 'wrists', first: 'chestedge', sets: 3, ask: 8, again: 4, ready: 'Can you walk your hands in once more?' },
    // a stretch, so it comes before the standing ones, which are half strength. From here on a bridge comes first: it keeps what was won and warms the back
    // the edge stays: the upper back needs it most now
    { ex: 'scorpion', prep: 'wrists', open: 'chestedge', first: 'bridgeclose', sets: 2, grow: [15, 20, 25], ask: 8, again: 4, ready: 'Do your toes come closer to your head, without low back pain?' },
    // feet to head goes on in the turns between
    { ex: 'wallwalk', prep: 'wrists', first: 'bridgeclose', sets: 2, rest: 'scorpion', ask: 6, ready: 'Can you walk down and up calmly?' },
    { ex: 'dropback', prep: 'wrists', first: 'bridgeclose', sets: 2, after: 120, rest: 'scorpion', ask: 6, choice: 'This is strength and balance more than stretching.', ready: 'Can you reach the bed softly and push back up?' },
    { ex: 'standup', prep: 'wrists', first: 'bridgeclose', sets: 2, after: 150, rest: 'scorpion', ask: 6, choice: 'This is strength and balance more than stretching.', ready: 'Can you land softly and stand up again?' },
    // the standing one needs the split too
    { ex: 'standscorpion', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', ask: 6, ready: 'Can you hold your foot steadily?', needs: [['hipflex', 3]] },
    { ex: 'needle', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', ready: '' },
  ] },
  // joins with the closed bridge, once chest and chin lie on the floor. A few weeks right there first, at the end of the session, with the neck getting ready:
  // it is the lower half of a chest stand, and the feet only leave the floor after a yes
  { id: 'stand', title: 'Chest stand', goal: 'the chest stand', levels: [
    { ex: 'puppychin', prep: 'chinlift', ask: 8, again: 4, ready: 'Do chin and chest stay down easily, with a quiet neck?', needs: [['back', 5], ['shoulders', 2]] },
    { ex: 'cheststandwall', after: 120, prep: 'chinlift', grow: [15, 20, 30], ask: 8, again: 4, ready: 'Can your feet leave the wall for a breath?' },
    { ex: 'cheststand', after: 180, prep: 'chinlift', grow: [10, 10, 15], ask: 14, again: 4, ready: 'Have you had four calm weeks up there, without neck pain?' },
    { ex: 'cheststandfloor', after: 240, prep: 'chinlift', sets: 3, grow: [10, 10, 10], rest: 'cheststandwall', ask: 6, ready: 'Do your feet rest on the floor, without neck pain?' },
    // balance on the forearms is only needed for the last picture, so it comes right before that one
    { ex: 'forearmstand', grow: [15, 20, 30], rest: 'cheststandwall', quiet: CHESTSTAND, ask: 8, again: 4, ready: 'Can you stay up calmly, with your head off the floor?' },
    { ex: 'forearmscorpion', grow: [10, 10, 15], rest: 'cheststandwall', quiet: CHESTSTAND, ready: '' },
  ] },

  // ── middle split day ───────────────────────────────────────────────────────
  { id: 'frog', title: 'Frog', goal: 'the middle split', cold: 0, more: 'halffrog', levels: [
    // the half frog only comes when the inner thighs stop the split: the wide fold right after this one has both knees straight, in half the time
    { ex: 'frog', ready: '' },
  ] },
  { id: 'middle', title: 'Middle split', goal: 'the middle split', cold: 4, levels: [
    { ex: 'middlefloor', step: 'Hands on the floor', ask: 3, again: 2, twice: true, ready: 'Do your forearms reach the floor?' },
    { ex: 'middlemid', step: 'On your forearms', ask: 3, again: 2, twice: true, ready: 'Does only your forearm fit upright under your hips?' },
    { ex: 'middlehalf', step: 'Half way down', ask: 3, again: 2, twice: true, ready: 'Does only a fist fit under your hips?' },
    { ex: 'middlelow', step: 'A fist off the floor', ask: 3, again: 2, twice: true, ready: 'Does only a flat hand fit under your hips?' },
    // the legs have to be named: whoever sits upright has the hips on the floor at any width
    { ex: 'middle', step: 'Full split', ask: 3, again: 2, twice: true, ready: 'Are your legs in one line, hips two fingers off the floor?' },
    { ex: 'middleoverhalf', first: 'middle', sets: 3, grow: [20, 25, 30], rest: 'middle', ask: 6, ready: 'Do your hips touch the floor, without a pinch in your groin?' },
    { ex: 'middleover1', step: 'One leg up', first: 'middle', sets: 3, grow: [20, 25, 30], rest: 'middle', quiet: LOWMIDDLE, ask: 6, ready: 'Do your hips touch the floor, with knee and groin feeling fine?' },
    { ex: 'middleover', step: 'Both legs up', first: 'middle', sets: 3, grow: [20, 25, 30], rest: 'middle', quiet: LOWMIDDLE, ask: 6, ready: 'Do your hips touch the floor again, without a groin pinch?',
      higher: { ask: 'A little higher', how: '# cm under each leg, sink slowly' } },
  ] },
  { id: 'straddle', title: 'Wide fold', goal: 'the middle split', levels: [
    { ex: 'widestand', ready: 'Do your hands reach the floor with a flat back?' },
    { ex: 'straddle', ready: 'Do your elbows reach the floor?' },
    { ex: 'pancake', ready: 'Does your belly touch the floor?' },
    { ex: 'pancakeflat', ready: '' },
  ] },
  // `shift`: a leg behind the head and the plough never meet in one session, the neck carries only one of them
  { id: 'lying', title: 'Lying fold', goal: 'the deep front fold', shift: 1, levels: [
    { ex: 'lyingpike', prep: 'headpress', ready: 'Do your feet reach past your head, even with bent knees?', needs: [['fold', 1]] },
    // the first weight on the neck: only when the back rounds and the legs fold flat
    { ex: 'ploughbed', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'Does it feel light, without any neck pain?', needs: [['fold', 2]] },
    { ex: 'plough', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'Do your toes rest on the floor while you breathe easily?' },
    { ex: 'kneesears', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'Do your shins rest on the floor?' },
    { ex: 'frontbend', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [15, 20, 30], rest: 'lyingpike', ready: '' },
  ] },
  // the shape both leg goals need, from the second day on: hip bent deep, knee out, and the whole weight on it
  { id: 'lizard', title: 'Lizard', goal: 'legs behind the back', levels: [
    { ex: 'lizard', ready: 'Do your forearms reach the floor?' },
    { ex: 'lizardlow', ready: 'Does your shoulder fit under your knee?' },
    { ex: 'lizardunder', ready: '' },
  ] },
  // one leg: to the face, over the shoulder, behind the neck, down the back
  { id: 'hips', title: 'One leg behind', goal: 'a leg behind the head', levels: [
    { ex: 'cradlelying', ready: 'Is your shin level while your tailbone stays on the floor?' },
    { ex: 'cradle', ready: 'Is your shin level and close to your chest?' },
    { ex: 'foottoface', ready: 'Does your foot come close to your forehead?' },
    { ex: 'legtoshoulder', ready: 'Does your knee stay hooked by itself?' },
    // not "low on your neck": the back needs the shin lower than that, and the neck is glad about it
    // the shoulder under the knee opens exactly this, so it comes right before it
    { ex: 'lbhlying', prep: 'headpress', first: 'legtoshoulder', sets: 3, grow: [10, 15, 20, 30], rest: 'foottoface', ask: 6, ready: 'Does your shin rest on your shoulders, with your head free?', needs: [['fold', 1]] },
    // sitting up loads the neck and brings the foot no lower: nobody has to do it to go on
    { ex: 'lbh', prep: 'headpress', first: 'legtoshoulder', sets: 2, grow: [10, 20, 30], rest: 'foottoface', ask: 6, choice: 'Sitting is harder on your neck, and optional.', ready: 'Can you sit tall with free hands?' },
    { ex: 'lbback', prep: 'headpress', first: 'legtoshoulder', sets: 3, grow: [10, 15, 20, 30], rest: 'foottoface', ready: '' },
  ] },
  // both legs: under the arms first, then behind the head, then crossed behind the back
  { id: 'knot', title: 'Both legs behind', goal: 'legs behind the back', levels: [
    { ex: 'tortoisebent', ready: 'Do your shoulders fit under your knees?' },
    { ex: 'tortoise', ready: 'Do your shoulders lie under your knees, chest near the floor?' },
    { ex: 'tortoiseclasp', ready: 'Do your hands hold each other, with neck and knees feeling fine?' },
    // the tortoise opens both sides, then each leg alone, then both
    { ex: 'lbh2', prep: 'headpress', open: 'tortoiseclasp', first: 'lbhlying', firstFor: 20, sets: 2, grow: [10, 20, 30], rest: 'tortoiseclasp', ask: 6, ready: 'Thirty calm seconds, and each leg alone goes behind your back?', needs: [['hips', 5]] },
    { ex: 'knottowel', after: 240, prep: 'headpress', open: 'tortoiseclasp', first: 'lbback', firstFor: 15, sets: 3, grow: [10, 15, 20, 30], rest: 'tortoiseclasp', quiet: BOTHBEHIND, ask: 8, again: 4, ready: 'Do both feet come out in front, without tingling?', needs: [['hips', 6]] },
    { ex: 'knot', after: 300, prep: 'headpress', open: 'tortoiseclasp', first: 'lbback', firstFor: 15, sets: 3, grow: [10, 20, 30], rest: 'tortoiseclasp', quiet: BOTHBEHIND, ready: '' },
  ] },

  // ── both days ──────────────────────────────────────────────────────────────
  { id: 'instep', title: 'Top of the feet', goal: 'pointed feet', levels: [
    { ex: 'heelsit', ready: 'Can you sit all the way down and breathe calmly?' },
    { ex: 'insteplift', grow: [30, 45, 60], ask: 8, again: 4, ready: 'Do your knees lift easily?' },
    // both feet at once, then each alone. Every second time only the first
    { ex: 'kneelpoint', first: 'insteplift', rest: 'insteplift', grow: [30, 30, 45], ready: '' },
  ] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

const once: Stages = [1, 1, 1]
/** one set in the first three sessions, then two */
const later: Stages = [1, 2, 2]
/** and a third one from the eleventh session on */
const more: Stages = [1, 2, 3]
const twice: Stages = [2, 2, 2]
/** three goes at every split from the first day on; what grows is how long it stays */
const three: Stages = [3, 3, 3]
const hold: Stages = [60, 90, 90]
const long: Stages = [60, 120, 120]

const line = (track: string, ex: string | undefined, sets: Stages, seconds: BedSlot['seconds'], short?: BedSlot['short']): BedSlot => ({ track, ex, sets, seconds, short })

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    // the backs of the legs: the split does most of that work itself
    { track: 'fold', sets: once, press: true },
    // the front of the hip is what somebody who sits a lot has least of: a third set until the split has its long holds
    { track: 'hipflex', sets: [2, 3, 2], keep: true, press: true, short: { seconds: 30, sets: 1 } },
    // 75 in between: in a hold of 90 there is a second press, and time and presses should not both jump on the same day
    { track: 'front', sets: three, seconds: [45, 60, 90], step: 75, press: true, short: { seconds: 'hold', sets: 1 } },
    { track: 'instep', sets: twice },
    // the second set when the lying fold has joined on the other day
    { track: 'shoulders', sets: [1, 1, 2], keep: true, press: true },
    // foot to head bends the back too: after the shoulders, before the back
    { track: 'hipflex', sets: once, late: true },
    { track: 'back', sets: [0, 1, 1] },
    { track: 'stand', sets: once },
  ], bed: [
    // one long hold instead of two short ones: nobody wants to turn over again and again in bed
    line('fold', 'roundfold', once, long, { seconds: 60, sets: 1 }),
    line('hipflex', 'lungereach', once, long),
    line('hipflex', 'sidequad', once, long, { seconds: 90, sets: 1 }),
    line('instep', 'heelsit', once, 60),
    line('shoulders', 'puppy', later, 60),
    line('back', 'chestpillow', once, 60),
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    // first the bent knees, then the straight ones, then the split: nobody goes into it cold
    // its second set stays as long as the day has room for it: with the hips bent it reaches a part of the inner thigh the split itself leaves out
    { track: 'frog', sets: twice, press: true, short: { seconds: 60, sets: 1 } },
    { track: 'straddle', sets: once },
    { track: 'middle', sets: three, seconds: [60, 75, 90], press: 3, short: { seconds: 'hold', sets: 2 } },
    // hips and legs last, when everything is warm. From the hands on the floor straight into the lizard; it makes room once a leg goes behind the head
    { track: 'lizard', sets: once, until: ['hips', 4] },
    // the round back right before the legs: every bit it rounds, the hip has to bend less
    // half a minute on each side, as soon as one lies down. The first thing to go when the deep positions need the time
    { track: 'twist', sets: [0, 1, 1], seconds: [30, 30, 30], spare: true },
    // once: the backs of the legs worked hard the day before
    { track: 'lying', sets: [0, 0, 1] },
    { track: 'hips', sets: later, press: true },
    // both legs at once and three places in one: no other minute brings as much for the legs
    { track: 'knot', sets: more, keep: true },
    { track: 'instep', sets: twice },
  ], bed: [
    line('frog', 'frog', [2, 3, 3], hold, { seconds: 90, sets: 2 }),
    line('straddle', 'straddle', once, long),
    line('instep', 'heelsit', once, 60),
    // the rungs of the ladders, but nobody should fall asleep with a leg behind the head
    { track: 'hips', most: 3, sets: once, seconds: long },
    { track: 'knot', most: 1, sets: once, seconds: 60 },
    line('hips', 'twist', once, 30),
  ] },
]

/** The seven goals, most important first: the ladders whose pictures lead to it, and what helps on the way. */
export const GOALS: { id: string; title: string; way: string[]; help: string[]; picture: string }[] = [
  { id: 'front', title: 'Front split', way: ['front'], help: ['hipflex'], picture: 'oversplitboth' },
  { id: 'middle', title: 'Middle split', way: ['middle'], help: ['frog', 'straddle'], picture: 'middleover' },
  { id: 'knot', title: 'Legs behind the back', way: ['knot'], help: ['lizard'], picture: 'knot' },
  // one leg. Both of them behind the head is the fourth step of the way above
  { id: 'hips', title: 'Leg behind the head', way: ['hips'], help: [], picture: 'lbh' },
  { id: 'feet', title: 'Feet', way: ['instep'], help: [], picture: 'kneelpoint' },
  { id: 'fold', title: 'Deep front fold', way: ['fold', 'lying'], help: [], picture: 'frontbend' },
  { id: 'back', title: 'Backbends', way: ['back', 'stand'], help: ['shoulders', 'twist'], picture: 'cheststandfloor' },
]

/** Growth of a hold where a rung has its own seconds: after three times on it, after six, and so on. */
export const growth = (g: Grow, n: number) => g[Math.min(Math.floor(n / 3), g.length - 1)]

/** What gives way when a session gets too long, one set after the other: first what brings least for the goals. The legs behind head and back go last,
    the split itself never does. */
export const GIVES: Record<string, string[]> = { A: ['shoulders', 'open', 'instep', 'hipflex', 'fold'], B: ['twist', 'frog', 'open', 'knot', 'instep', 'lying', 'knot', 'hips'] }
