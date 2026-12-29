import type { BedSlot, Grow, Higher, Low, Quiet, Session, Stages, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   Tenth version, built around four goals and nothing else: the front oversplit, the middle oversplit, both legs crossed behind the back with the round back
   it takes, and pointed feet with a high arch. Every ladder starts at its first picture and ends at one of them.
   - Both splits themselves from the first day on, with what opens them right before. Three fingers above the floor the legs go up, and from then on every time.
   - The round back on both days, sitting and lying: nothing else brings the face closer to the pelvis.
   - The top of the feet last on both days, two full minutes, whatever else has to give way.
   - The three places where the face can reach the pelvis are trained as they are: sitting with the soles together, lying with the hips over the head, and in the knot, on both days once it closes.
   Backbends serve none of the four. They are still there for somebody who adds one by hand (`extra`).
   Reasons, sources and what nobody knows: docs/PROGRAM.md */

/** The chest stand itself stays when the last two pictures come: they are on the forearms, and it is the goal. */
const CHESTSTAND: Quiet = { ex: 'cheststandfloor', prep: 'chinlift', sets: 3, grow: [10, 10, 10] }
/** Both legs up. Every new height is only a towel more, so it starts at thirty seconds and not at twenty: the time low down is what counts. */
const RAISED: Grow = [30, 45, 45]
/** Past flat it is the height under the legs that grows, by the thickness of a folded towel each time. In centimetres: that also works with books and blocks. 40 under each leg is the end: past that nobody measured what a hip takes. */
const TOWEL = 2.5
const HEIGHTS: Higher = { ask: 'A little higher', how: '# under each leg, sink slowly', where: '# under each leg', less: 'One lower', more: 'One higher', marks: Array.from({ length: 16 }, (_, i) => `${Math.round((i + 1) * TOWEL)} cm`) }
/** The tortoise has no last picture either: once the head is on the floor the heels come closer, one palm at a time, until the ankles could cross behind the head. Measured with one's own hand: nobody has a ruler next to the mat. */
const HEELS: Higher = { ask: 'Heels a little closer', how: 'Heels # away, head between them', where: 'Heels # away', less: 'Further away', more: 'Closer', marks: [8, 7, 6, 5, 4, 3].map((n) => `${n} hand widths`) }

const tracks: Track[] = [
  // ── front split day ────────────────────────────────────────────────────────
  { id: 'fold', title: 'Forward fold', goal: 'the front split', levels: [
    { ex: 'jackknife', ready: 'Are your knees almost straight, chest still on your thighs?' },
    { ex: 'pikefold', ready: '' },
  ] },
  // the front leg of the split by itself, right before it: one learns square hips here, with little weight on them
  { id: 'half', title: 'Half split', goal: 'the front split', cold: 0, more: 'halfsplit', levels: [
    { ex: 'halfsplit', ready: '' },
  ] },
  { id: 'hipflex', title: 'Front of the hips', goal: 'the front split', cold: 0, levels: [
    // the hip itself, far back and with a long leg, as the split needs it, every set of it: that is the last thing before the split.
    // With the foot in the hand the hip goes back about nine degrees less, and in the split the back knee is straight anyway
    { ex: 'lungelong', ready: '' },
  ] },
  // the split itself from the first day on: hands on the floor, and lower step by step
  { id: 'front', title: 'Front split', goal: 'the front split', cold: 3, levels: [
    // a step counts only with square hips: turned out one gets lower without a hip that opens
    { ex: 'splitfloor', step: 'Hands on the floor', ready: 'Hips square, chest up, little weight on your hands?' },
    { ex: 'splitmid', step: 'Fingertips on the floor', ready: 'Hips square, chest up, only your fingertips on the floor?' },
    { ex: 'splithalf', step: 'Halfway down', ready: 'Hips square, and only a fist fits under your front thigh?' },
    // not only when it is flat: from about five centimetres on a leg goes up. Higher than that it would lift the hips with it, and nothing gets deeper
    { ex: 'splitlow', step: 'A fist off the floor', ready: 'Hips square, pelvis three fingers off the floor, no sharp pain?' },
    // the back foot first: it opens the back hip, and that is what is missing. The two holds on the floor stay as long as they were,
    // and the raised ones get as long as the third one was: no minute of the split is lost for it, on this step and on the next one
    { ex: 'oversplitback', step: 'Back foot up', first: 'splitlow', firsts: 2, sets: 2, grow: RAISED, rest: 'splitlow', ready: 'Hips square, pelvis on the floor, no groin or butt pain?' },
    { ex: 'oversplit', step: 'Front foot up', first: 'split', also: { ex: 'oversplitback', sets: 2 }, sets: 2, grow: RAISED, rest: 'split', ready: 'Hips square, pelvis on the floor, knee and groin fine?' },
    // from here on the sets make the minutes and the height makes the depth; the back foot alone keeps the hips square
    { ex: 'oversplitboth', step: 'Both feet up', first: 'split', also: { ex: 'oversplitback', sets: 1 }, sets: 4, grow: RAISED, rest: 'split', ready: 'Hips square, pelvis on the floor again, no groin or butt pain?', higher: HEIGHTS },
  ] },

  // ── middle split day ───────────────────────────────────────────────────────
  { id: 'frog', title: 'Frog', goal: 'the middle split', cold: 0, more: 'halffrog', levels: [
    // the half frog only comes when the inner thighs stop the split: the straddle right after this one has both knees straight, in half the time
    { ex: 'frog', ready: '' },
  ] },
  { id: 'middle', title: 'Middle split', goal: 'the middle split', cold: 3, levels: [
    { ex: 'middlefloor', step: 'Hands on the floor', ready: 'Do your forearms reach the floor?' },
    { ex: 'middlemid', step: 'On your forearms', ready: 'Does only your hand fit upright under your pelvis?' },
    { ex: 'middlehalf', step: 'Halfway down', ready: 'Does only a fist fit under your pelvis?' },
    // the legs have to be named: whoever sits upright has the pelvis on the floor at any width. The words are the ones of the coaches: a split is flat when the pelvis
    // is on the floor and both legs make one straight line. "Hips on the floor" could be the butt, and that is a straddle
    { ex: 'middlelow', step: 'A fist off the floor', ready: 'Legs in one line, pelvis three fingers off the floor?' },
    // always both legs at once, before the split is flat
    { ex: 'middleover', step: 'Both legs up', first: 'middle', low: 'middlelow', firsts: 2, sets: 4, grow: RAISED, rest: 'middle', ready: 'Legs in one line, pelvis on the floor, no groin pinch?', higher: HEIGHTS },
  ] },
  { id: 'straddle', title: 'Pancake', goal: 'the middle split', levels: [
    { ex: 'widestand', ready: 'Do your hands reach the floor with a flat back?' },
    { ex: 'straddle', ready: 'Do your elbows reach the floor?' },
    { ex: 'pancake', ready: 'Does your belly touch the floor?' },
    { ex: 'pancakeflat', ready: '' },
  ] },

  // ── the knot, and the round back it takes: on both days ────────────────────
  // sitting. The knees bent and out, so that the backs of the legs do not stop it
  { id: 'round', title: 'Round back, sitting', goal: 'a rounder back', levels: [
    // not how far one rounds: the arms only have to fit under bent knees, and from there the weight of the legs helps
    { ex: 'roundsit', ready: 'Sitting with bent knees: do both arms fit under them?' },
    { ex: 'tortoisebent', ready: 'Do your shoulders fit under your knees?' },
    // the lying one hangs from the legs and ends where the knees reach the floor. This one goes on
    { ex: 'tortoiseclasp', ready: 'Does your head touch the floor between your heels?', higher: HEELS },
  ] },
  // lying. The weight of the legs does it, and the towels keep it off the neck
  { id: 'lying', title: 'Round back, lying', goal: 'a rounder back', levels: [
    // lying on the day of the front split, hanging in the squat on the other one: both round the back without a neck in it
    { ex: 'lyingcurl', easy: 'garland', ready: 'Can you roll slowly onto your shoulders, with a relaxed neck?' },
    { ex: 'ploughbed', grow: [30, 60, 90], rest: 'lyingcurl', ready: 'Does it feel light, without any neck pain?' },
    { ex: 'kneesears', grow: [30, 60, 90], rest: 'lyingcurl', ready: '' },
  ] },
  // one leg: to the face, over the shoulder, behind the neck, down the back
  { id: 'hips', title: 'One leg behind', goal: 'the knot', levels: [
    // forearms, not the chest: whoever is long or strong would wait here for months, and this one question kept the whole way to the knot shut
    { ex: 'pigeon', later: 'pigeonfar', ready: 'Do your forearms rest on the floor, both hips level?' },
    // the pigeon stays until a leg goes behind the head: one set of each on the long day, the pigeon alone on the day of the front split. It turns the hip out by the weight
    // of the trunk, and nothing after it does that. The thigh gets past the ribs in the tortoise, both at once
    { ex: 'foottoface', first: 'pigeonfar', ready: 'Does your foot come close to your forehead?' },
    { ex: 'legtoshoulder', first: 'pigeonfar', ready: 'Does your knee stay hooked by itself?' },
    // not "low on your neck": the back needs the shin lower than that, and the neck is glad about it
    { ex: 'lbhlying', first: 'legtoshoulder', sets: 3, grow: [15, 20, 30], rest: 'pigeonfar', ready: 'Does your shin stay on your shoulders without hands, head free?' },
    { ex: 'lbback', first: 'legtoshoulder', sets: 3, grow: [15, 20, 30], rest: 'pigeonfar', ready: '' },
  ] },
  // both legs: behind the head, then crossed behind the back. Each leg alone goes first
  { id: 'knot', title: 'Both legs behind', goal: 'the knot', levels: [
    { ex: 'lbh2', sets: 3, grow: [15, 20, 30], rest: 'tortoiseclasp', ready: 'Thirty calm seconds, and each leg alone goes behind your back?', needs: [['hips', 4]] },
    // half of it: one leg stays behind the head, the other goes behind the back. It takes the place of two of the holds behind the head, both ways round.
    // One contortion school shows it, nobody has written down how long: the seconds are ours
    { ex: 'halfknot', first: 'lbh2', firstFor: 30, sets: 2, grow: [10, 15, 20], rest: 'tortoiseclasp', ready: 'Twenty calm seconds each way, head free, no tingling?' },
    // the hands pull the second leg in, no towel. What it is all for: round the back in here, face toward the pelvis
    { ex: 'knot', first: 'lbback', firstFor: 20, sets: 4, grow: [15, 30, 45], rest: 'tortoiseclasp', ready: '' },
  ] },

  // ── both days ──────────────────────────────────────────────────────────────
  { id: 'instep', title: 'Top of the feet', goal: 'pointed feet', levels: [
    { ex: 'heelsit', ready: 'Can you sit all the way down and breathe calmly?' },
    { ex: 'insteplift', ready: 'Do your knees lift easily?' },
    // both feet at once to the end: one at a time would halve the minutes of each. The ankle ends at bone one day, the middle of the foot goes on:
    // the higher the knees and the lighter the hands, the more it bends
    { ex: 'instephigh', first: 'insteplift', grow: [45, 60, 60], ready: '' },
  ] },

  // ── only for somebody who adds them ────────────────────────────────────────
  { id: 'shoulders', title: 'Shoulders and chest', goal: 'backbends', extra: true, levels: [
    { ex: 'puppy', ready: 'Does your forehead rest on the floor with straight arms?' },
    { ex: 'puppychin', ready: 'Do your chest and chin rest easily?' },
    // once the chest lies on the floor, the floor ends the stretch: the hands go up, and the chest sinks further
    { ex: 'chesthang', first: 'puppychin', ready: '' },
  ] },
  { id: 'twist', title: 'Twist', goal: 'backbends', extra: true, levels: [{ ex: 'twist', ready: '' }] },
  { id: 'back', title: 'Backbend', goal: 'backbends', extra: true, levels: [
    // the arms only hang: nothing for the wrists to get ready for yet
    { ex: 'chestedge', ready: 'Do your arms hang past your ears without any pinching?' },
    // the hang over the edge stays as the first set. The first push-up starts from there: feet high, hands on the floor, the easy way for stiff shoulders
    { ex: 'bridgeup', prep: 'wrists', first: 'chestedge', sets: 2, ready: 'Are your arms straight, with your shoulders above your hands?' },
    { ex: 'bridge', prep: 'wrists', first: 'chestedge', sets: 2, ready: 'Can you breathe calmly on straight arms?' },
    { ex: 'bridgelong', prep: 'wrists', first: 'chestedge', sets: 2, ready: 'Do your arms point straight up from the floor?' },
    { ex: 'bridgeclose', prep: 'wrists', first: 'chestedge', sets: 3, ready: 'Can you walk your hands in once more?' },
    // from here on a bridge comes first: it keeps what was won and warms the back
    { ex: 'scorpion', prep: 'wrists', open: 'chestedge', first: 'bridgeclose', sets: 2, grow: [15, 20, 25], ready: 'Do your toes come closer to your head, without low back pain?' },
    // feet to head goes on in the turns between
    { ex: 'wallwalk', prep: 'wrists', first: 'bridgeclose', sets: 2, rest: 'scorpion', turns: true, ready: 'Can you walk down and up calmly?' },
    { ex: 'dropback', prep: 'wrists', first: 'bridgeclose', sets: 2, rest: 'scorpion', turns: true, choice: 'This is strength and balance more than stretching.', ready: 'Can you reach the bed softly and push back up?' },
    { ex: 'standup', prep: 'wrists', first: 'bridgeclose', sets: 2, rest: 'scorpion', turns: true, choice: 'This is strength and balance more than stretching.', ready: 'Can you land softly and stand up again?' },
    { ex: 'standscorpion', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', turns: true, ready: 'Can you hold your foot steadily?' },
    { ex: 'needle', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', turns: true, ready: '' },
  ] },
  // a while right there first: it is the lower half of a chest stand, and the feet only leave the floor after a yes
  { id: 'stand', title: 'Chest stand', goal: 'the chest stand', extra: true, levels: [
    { ex: 'puppychin', prep: 'chinlift', ready: 'Do chin and chest stay down easily, with a quiet neck?' },
    { ex: 'cheststandwall', prep: 'chinlift', grow: [15, 20, 30], rest: 'puppychin', ready: 'Can your feet leave the wall for a breath?' },
    { ex: 'cheststand', prep: 'chinlift', grow: [10, 10, 15], rest: 'puppychin', ready: 'Have you had four calm weeks up there, without neck pain?' },
    { ex: 'cheststandfloor', prep: 'chinlift', sets: 3, grow: [10, 10, 10], rest: 'cheststandwall', turns: true, ready: 'Do your feet rest on the floor, without neck pain?' },
    // balance on the forearms is only needed for the last picture, so it comes right before that one
    { ex: 'forearmstand', grow: [15, 20, 30], rest: 'cheststandwall', turns: true, quiet: CHESTSTAND, ready: 'Can you stay up calmly, with your head off the floor?' },
    { ex: 'forearmscorpion', grow: [10, 10, 15], rest: 'cheststandwall', turns: true, quiet: CHESTSTAND, ready: '' },
  ] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

/** What still fits under the pelvis, from high to flat, and about how many centimetres that is. */
export const LOWS: Low[] = ['higher', 'forearm', 'handfist', 'hand', 'fist', 'fingers', 'flat']
/** The step of both splits this belongs to: she then looks like oneself. From three fingers on a leg goes up; and past that only flat goes on. */
export const STEP: Record<Low, number> = { higher: 0, forearm: 1, handfist: 1, hand: 2, fist: 3, fingers: 4, flat: 4 }
/** Centimetres under each foot on a step: nothing on the floor, one towel shared by both where only one leg is up, and then one more each time. */
export const liftOn = (track: string, rung: number) => { const last = TRACKS[track].levels.length - 1; return rung < STEP.flat ? 0 : rung < last ? TOWEL / 2 : (rung - last + 1) * TOWEL }

const once: Stages = [1, 1, 1]
/** one set in the first three sessions, then two */
const later: Stages = [1, 2, 2]
const twice: Stages = [2, 2, 2]
/** three goes at every split from the first day on; what grows is how long it stays */
const three: Stages = [3, 3, 3]
/** the time of a round back grows with the weeks: it is the slowest part of all */
const slow: Stages = [60, 60, 90]
const hold: Stages = [60, 90, 90]
const long: Stages = [60, 120, 120]

const line = (track: string, ex: string | undefined, sets: Stages, seconds: BedSlot['seconds'], short?: BedSlot['short']): BedSlot => ({ track, ex, sets, seconds, short })

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    // the backs of the legs: one minute here, and one for each leg right before the split. It stays past flat, too: the front leg should not go
    // up cold, and the same muscles hold back the mouth on its way to the pelvis
    // In the short version, too: nobody slides into a front split with cold hamstrings
    { track: 'fold', sets: once, press: true, short: { seconds: 30, sets: 1 } },
    // the front of the hip is what somebody who sits a lot has least of: a third set until the split has its long holds.
    // Past flat it is this side that stops, so two stay for good
    { track: 'hipflex', sets: [2, 3, 2], keep: true, press: true, short: { seconds: 30, sets: 1 } },
    // the way into the split: the same leg in front, the hips still high. Past flat the split on the floor leads into the raised one by itself
    { track: 'half', sets: once, seconds: [45, 60, 60], press: true, until: ['front', 4] },
    // 75 in between: in a hold of 90 there is a second press, and time and presses should not both jump on the same day
    { track: 'front', sets: three, seconds: [45, 60, 90], step: 75, press: true, short: { seconds: 'hold', sets: 1 } },
    // then the back rounds, sitting first, and lying down for the rest. Always with the soles together: the backs of the legs are slack, and it is one of the places to arrive at
    { track: 'round', sets: once, most: 0, seconds: slow, until: ['knot', 2], short: { seconds: 60, sets: 1 } },
    // once the knot comes on this day, the arms go under the knees: the same round back, and the hips are open before a leg goes behind
    { track: 'round', sets: once, most: 1, seconds: slow, from: ['knot', 2] },
    { track: 'lying', sets: later },
    // the easy day of one leg: always the pigeon, never behind the neck. Once the knot closes, the knot itself on this day, too
    { track: 'hips', sets: once, most: 0, until: ['knot', 2], press: true },
    { track: 'knot', sets: three, from: ['knot', 2] },
    { track: 'shoulders', sets: once, press: true },
    { track: 'back', sets: once },
    { track: 'stand', sets: once },
    { track: 'instep', sets: twice, between: 'airpoint' },
  ], bed: [
    // one long hold instead of two short ones: nobody wants to turn over again and again in bed
    line('round', 'roundsit', twice, hold, { seconds: 60, sets: 1 }),
    line('hipflex', 'lungelong', once, long),
    line('hipflex', 'sidequad', once, long, { seconds: 90, sets: 1 }),
    line('lying', 'lyingcurl', once, hold),
    line('instep', 'heelsit', twice, 60),
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    // first the bent knees, then the straight ones, then the split: nobody goes into it cold.
    // Close to the floor one set is enough, on the day of the split machine too. It leaves once the hips lie on the floor with both legs up
    { track: 'frog', sets: twice, less: ['middle', 3], until: ['middle', 5], press: true, short: { seconds: 60, sets: 1 } },
    { track: 'straddle', sets: once },
    { track: 'middle', sets: three, seconds: [60, 75, 90], press: 3, short: { seconds: 'hold', sets: 1 } },
    // the front of the hips on this day, too: of everything a split needs it gets the fewest minutes, and a day later the front split is due
    { track: 'hipflex', sets: once, press: true },
    // the round back right before the legs: every bit it rounds, the hip has to bend less. Twice, because this is the shorter day
    { track: 'round', sets: twice, less: ['knot', 2], seconds: slow, short: { seconds: 60, sets: 1 } },
    // with bent knees and the trunk hanging between them, until the hips go over the head (`easy`): right before the legs go behind
    { track: 'lying', sets: once, most: 2 },
    { track: 'twist', sets: once, seconds: [30, 30, 30] },
    // one leg, until both go behind the back: from then on it is the first set of that
    { track: 'hips', sets: later, until: ['knot', 2], press: true },
    { track: 'knot', sets: three },
    { track: 'instep', sets: twice, between: 'airpoint' },
  ], bed: [
    line('frog', 'frog', [2, 3, 3], hold, { seconds: 90, sets: 2 }),
    line('straddle', 'straddle', once, long),
    // the rungs of the ladder, but nobody should fall asleep with a leg behind the head
    { track: 'hips', most: 2, sets: once, seconds: long },
    line('round', 'roundsit', once, long, { seconds: 60, sets: 1 }),
    line('instep', 'heelsit', twice, 60),
  ] },
]

/** The four goals, most important first: the ladders whose pictures lead to it, and what helps on the way. */
export const GOALS: { id: string; title: string; way: string[]; help: string[]; picture: string; /** what it is, where the title does not say it */ is?: string }[] = [
  { id: 'front', title: 'Front oversplit', way: ['front'], help: ['hipflex', 'half', 'fold'], picture: 'oversplitboth' },
  { id: 'middle', title: 'Middle oversplit', way: ['middle'], help: ['frog', 'straddle'], picture: 'middleover' },
  { id: 'knot', title: 'Knot and reach', way: ['round', 'lying', 'hips', 'knot'], help: [], picture: 'knot', is: 'The knot: both legs crossed behind your back. The reach: your face all the way to your pelvis.' },
  { id: 'feet', title: 'Point and arch', way: ['instep'], help: [], picture: 'insteplift' },
]

/** What serves none of the goals, for the page with every stretch. */
export const ALSO: (typeof GOALS)[number] = { id: 'back', title: 'Backbends', way: ['back', 'stand', 'shoulders', 'twist'], help: [], picture: 'cheststandfloor' }

/** Growth of a hold where a rung has its own seconds: after three times on it, after six, and so on. */
export const growth = (g: Grow, n: number) => g[Math.min(Math.floor(n / 3), g.length - 1)]

/** What gives way when a session gets too long, one set after the other: first what serves none of the goals, then what helps, then one leg, then the knot.
    The split itself, its raised holds and the feet never do. The half split goes first and all of it: the split says the same. */
export const GIVES: Record<string, string[]> = { A: ['shoulders', 'open', 'back', 'stand', 'half', 'fold', 'lying', 'knot', 'hips', 'hipflex'], B: ['twist', 'frog', 'round', 'hips', 'knot'] }
