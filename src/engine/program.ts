import type { BedSlot, Grow, Session, Stages, Track } from './types'

/* The program. Two sessions take turns; the next one is always the next one, whatever the day.
   Nine independent readers each wrote a program of their own, five judges compared all ten without knowing which
   was which, and this one is built from what won: the splits themselves from the first day in small steps, the stretches that open them right before them, and more
   time in the splits as the weeks go by. Every ladder starts at its first picture and ends at the goal.
   Reasons, sources and what nobody knows: docs/PROGRAM.md */

const tracks: Track[] = [
  // ── front split day ────────────────────────────────────────────────────────
  { id: 'fold', title: 'Forward fold', goal: 'the deep front fold', levels: [
    { ex: 'jackknife', ready: 'Your knees are almost straight, chest still on your thighs.' },
    { ex: 'pikefold', ready: 'Your belly rests on your thighs.' },
    { ex: 'foldthrough', sets: 3, grow: [20, 20, 30], rest: 'pikefold', ready: '' },
  ] },
  // `shift`: foot to head and the raised split take turns, the front of the hip gets only one of them in a session
  { id: 'hipflex', title: 'Front of the hips', goal: 'the front split', cold: 0, shift: 1, levels: [
    { ex: 'lungereach', ready: 'You lean over without arching your low back.' },
    // the plain lunge stays as the first set: in the split the back knee is straight
    { ex: 'heelpull', first: 'lungereach', ready: 'You kneel tall with your heel at your butt.' },
    { ex: 'reachback', first: 'heelpull', rest: 'heelpull', ready: 'Your fingers reach your foot.', needs: [['back', 3]] },
    { ex: 'lungehead', first: 'heelpull', rest: 'heelpull', grow: [20, 30, 45], ready: '', needs: [['front', 4]] },
  ] },
  // the split itself from the first day on: hands on the floor, and lower step by step
  { id: 'front', title: 'Front split', goal: 'the front split', cold: 4, levels: [
    { ex: 'splitfloor', step: 'Hands on the floor', ask: 3, again: 2, twice: true, ready: 'Your hands carry little, your chest comes up.' },
    { ex: 'splitmid', step: 'Chest rising', ask: 3, again: 2, twice: true, ready: 'Your chest is up, fingertips touch the floor.' },
    { ex: 'splithalf', step: 'Half way down', ask: 3, again: 2, twice: true, ready: 'Only a fist fits under your front thigh.' },
    { ex: 'splitlow', step: 'A fist off the floor', ask: 3, again: 2, twice: true, ready: 'Only a flat hand fits under your front thigh.' },
    // not only when it is flat: a raised leg is what closes the last gap
    { ex: 'split', step: 'Flat', ask: 3, again: 2, twice: true, ready: 'Two fingers from the floor, no pinch in your groin.' },
    { ex: 'oversplitback', step: 'Back foot up', first: 'split', last: 'split', sets: 3, grow: [10, 20, 30], rest: 'split', ask: 6, ready: 'Your hips touch the floor, no pinch in your groin.' },
    { ex: 'oversplit', step: 'Front foot up', first: 'split', last: 'split', sets: 3, grow: [10, 20, 30], rest: 'split', ask: 6, ready: 'Your hips touch down, knee and groin feel nothing.' },
    { ex: 'oversplitboth', step: 'Both feet up', first: 'split', last: 'split', sets: 3, grow: [10, 20, 30], rest: 'split', ask: 6, ready: 'Your hips touch the floor again, no pinch in your groin.',
      higher: { ask: 'One layer higher', how: '# layers under each leg, sink slowly' } },
  ] },
  { id: 'shoulders', title: 'Shoulders and chest', goal: 'backbends', levels: [
    { ex: 'puppy', ready: 'Your forehead rests on the floor, arms straight.' },
    { ex: 'puppychin', ready: '' },
  ] },
  { id: 'back', title: 'Backbend', goal: 'backbends', levels: [
    { ex: 'chestpillow', ready: 'Your head rests on the floor, nothing pinches.' },
    { ex: 'chestedge', prep: 'wrists', ask: 6, ready: 'Your hands reach the floor, nothing pinches.' },
    // the hang over the edge stays as the first set. The first push-up starts from there: feet high, hands on the floor, the easy way for stiff shoulders
    { ex: 'bridgeup', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'Your arms are straight, shoulders above your hands.' },
    { ex: 'bridge', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'You breathe calmly on straight arms.' },
    { ex: 'bridgelong', prep: 'wrists', first: 'chestedge', sets: 2, ask: 6, ready: 'Your arms point straight up from the floor.' },
    { ex: 'elbowbridge', prep: 'wrists', sets: 3, grow: [10, 10, 15], rest: 'bridgelong', ask: 6, ready: 'Both elbows rest, you breathe calmly.' },
    { ex: 'bridgeclose', prep: 'wrists', sets: 2, ask: 8, again: 4, ready: 'You can walk your hands in once more.' },
    // a stretch, so it comes before the standing ones, which are half strength. From here on a bridge comes first: it keeps what was won and warms the back
    { ex: 'scorpion', prep: 'wrists', first: 'bridgeclose', sets: 2, grow: [15, 20, 25], ask: 8, again: 4, ready: 'Your toes come closer to your head, low back quiet.' },
    // feet to head goes on in the turns between
    { ex: 'wallwalk', prep: 'wrists', rest: 'scorpion', ask: 6, ready: 'You walk down and up calmly.' },
    { ex: 'dropback', prep: 'wrists', rest: 'scorpion', ask: 6, choice: 'This is strength and balance more than stretching.', ready: 'You reach the bed softly and push back up.' },
    { ex: 'standup', prep: 'wrists', rest: 'scorpion', ask: 6, choice: 'This is strength and balance more than stretching.', ready: 'You land softly and stand up again.' },
    // the standing one needs the split too
    { ex: 'standscorpion', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', ask: 6, ready: 'You hold your foot steadily.', needs: [['hipflex', 3]] },
    { ex: 'needle', prep: 'wrists', first: 'bridgeclose', sets: 1, grow: [60, 60, 60], rest: 'scorpion', ready: '' },
  ] },
  // joins after the bridge, with the forearm stand: the legs are up, but nothing is on the neck yet
  { id: 'stand', title: 'Chest stand', goal: 'the chest stand', levels: [
    { ex: 'forearmstand', grow: [15, 20, 30], ask: 8, again: 4, ready: 'In Chest to floor your chest and chin rest easily.', needs: [['back', 4]] },
    { ex: 'cheststandwall', prep: 'chinlift', grow: [15, 20, 30], ask: 8, again: 4, ready: 'Your feet leave the wall for a breath.', needs: [['shoulders', 1]] },
    { ex: 'cheststand', prep: 'chinlift', grow: [10, 10, 15], ask: 14, again: 4, ready: 'Four calm weeks up there, neck quiet.' },
    { ex: 'cheststandfloor', prep: 'chinlift', sets: 3, grow: [10, 10, 10], rest: 'cheststandwall', ask: 6, ready: 'Your feet rest on the floor, neck quiet.' },
    { ex: 'forearmscorpion', grow: [10, 10, 15], ready: '' },
  ] },

  // ── middle split day ───────────────────────────────────────────────────────
  { id: 'squat', title: 'Ankles', goal: 'your ankles', levels: [
    { ex: 'kneeover', ready: 'Your knee goes a hand past your toes, heel down.' },
    { ex: 'squat', ask: 2, again: 2, twice: true, ready: 'Sixty seconds hands free, heels flat.' },
  ] },
  { id: 'frog', title: 'Frog', goal: 'the middle split', levels: [{ ex: 'frog', ready: '' }] },
  { id: 'middle', title: 'Middle split', goal: 'the middle split', cold: 4, levels: [
    { ex: 'middlefloor', step: 'Hands on the floor', ask: 3, again: 2, twice: true, ready: 'Your forearms reach the floor.' },
    { ex: 'middlemid', step: 'On your forearms', ask: 3, again: 2, twice: true, ready: 'You lie on your forearms and breathe calmly.' },
    { ex: 'middlehalf', step: 'Half way down', ask: 3, again: 2, twice: true, ready: 'Only a fist fits under your hips.' },
    { ex: 'middlelow', step: 'A fist off the floor', ask: 3, again: 2, twice: true, ready: 'Only a flat hand fits under your hips.' },
    // the legs have to be named: whoever sits upright has the hips on the floor at any width
    { ex: 'middle', step: 'Flat', ask: 3, again: 2, twice: true, ready: 'Legs in one line, hips two fingers from the floor.' },
    { ex: 'middleoverhalf', step: 'One leg up, one bent', first: 'middle', last: 'middle', sets: 2, grow: [20, 25, 30], rest: 'middle', ask: 6, ready: 'Your hips touch the floor, no pinch in your groin.' },
    { ex: 'middleover1', step: 'One leg up', first: 'middle', last: 'middle', sets: 2, grow: [20, 25, 30], rest: 'middle', ask: 6, ready: 'Your hips touch down, knee and groin feel nothing.' },
    { ex: 'middleover', step: 'Both legs up', first: 'middle', last: 'middle', sets: 3, grow: [20, 25, 30], rest: 'middle', ask: 6, ready: 'Your hips touch the floor again, no pinch in your groin.',
      higher: { ask: 'One layer higher', how: '# layers under each leg, sink slowly' } },
  ] },
  { id: 'straddle', title: 'Wide fold', goal: 'the middle split', levels: [
    { ex: 'widestand', ready: 'Your hands reach the floor with a flat back.' },
    { ex: 'straddle', ready: 'Your elbows reach the floor.' },
    { ex: 'pancake', ready: 'Your belly touches the floor.' },
    { ex: 'pancakeflat', ready: '' },
  ] },
  { id: 'side', title: 'Side bend', goal: 'full-body contortion', levels: [{ ex: 'straddleside', ready: '', needs: [['straddle', 2]] }] },
  // `shift`: a leg behind the head and the plough never meet in one session, the neck carries only one of them
  { id: 'lying', title: 'Lying fold', goal: 'the deep front fold', shift: 1, levels: [
    { ex: 'lyingpike', prep: 'headpress', ready: 'Your feet reach past your head, even with bent knees.', needs: [['fold', 1]] },
    { ex: 'ploughbed', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'It feels light and your neck is quiet.' },
    { ex: 'plough', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'Your toes rest and you breathe easily.' },
    { ex: 'kneesears', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [20, 30, 45], rest: 'lyingpike', ask: 6, ready: 'Your shins rest on the floor.' },
    { ex: 'frontbend', prep: 'headpress', first: 'lyingpike', sets: 2, grow: [15, 20, 30], rest: 'lyingpike', ready: '' },
  ] },
  { id: 'hips', title: 'Legs behind the head', goal: 'legs behind the head', levels: [
    { ex: 'figure4', ready: 'It feels easy and your knee feels nothing.' },
    { ex: 'cradlelying', ready: 'Your shin is level, tailbone stays on the floor.' },
    { ex: 'cradle', ready: 'Your shin is level and close to your chest.' },
    { ex: 'foottoface', ready: 'Your foot comes close to your forehead.' },
    { ex: 'legtoshoulder', ready: 'Your knee stays hooked by itself.' },
    { ex: 'tortoise', ready: 'Your shoulders lie under your knees, chest near the floor.' },
    { ex: 'lbhlying', prep: 'headpress', first: 'cradle', sets: 2, grow: [10, 15, 30], rest: 'cradle', ask: 6, ready: 'The leg stays low on your neck without hands.', needs: [['fold', 1]] },
    { ex: 'lbh', prep: 'headpress', first: 'cradle', sets: 2, grow: [10, 20, 30], rest: 'cradle', ask: 6, ready: 'You sit tall with free hands.' },
    { ex: 'lbh2', prep: 'headpress', first: 'cradle', sets: 2, grow: [10, 20, 30], rest: 'cradle', ask: 6, ready: 'You breathe calmly, neck quiet.' },
    // takes turns with both legs behind the head
    { ex: 'lbback', swap: 'lbh2', prep: 'headpress', first: 'cradle', sets: 2, grow: [10, 15, 20], rest: 'cradle', ready: '' },
  ] },

  // ── both days ──────────────────────────────────────────────────────────────
  { id: 'toes', title: 'Toes', goal: 'flexible feet', levels: [{ ex: 'toesit', ready: '' }] },
  { id: 'instep', title: 'Top of the feet', goal: 'pointed feet', levels: [
    { ex: 'heelsit', ask: 12, again: 6, ready: 'You sit all the way down and breathe calmly.' },
    { ex: 'insteplift', grow: [30, 45, 60], ask: 12, again: 6, ready: 'Your knees lift easily.' },
    // half a minute for both feet, then half a minute for each: every foot keeps its minute. Every second time only the first
    { ex: 'kneelpoint', prep: 'insteplift', rest: 'insteplift', grow: [30, 30, 30], ready: '' },
  ] },
]

export const TRACKS: Record<string, Track> = Object.fromEntries(tracks.map((t) => [t.id, t]))

const once: Stages = [1, 1, 1]
/** one set in the first seven sessions, then two */
const twice: Stages = [1, 2, 2]
const hold: Stages = [60, 90, 90]
const long: Stages = [60, 120, 120]

const line = (track: string, ex: string | undefined, sets: Stages, seconds: BedSlot['seconds'], short?: BedSlot['short']): BedSlot => ({ track, ex, sets, seconds, short })

export const SESSIONS: Session[] = [
  { id: 'A', title: 'Front split', hero: 'front', slots: [
    // the backs of the legs; once the split is nearly flat, it does that work itself
    { track: 'fold', sets: twice, press: true, fewer: ['front', 5, 1] },
    { track: 'hipflex', sets: twice, press: true, short: { seconds: 45, sets: 1 } },
    { track: 'front', sets: [2, 2, 3], seconds: hold, press: true, short: { seconds: 'hold', sets: 1 } },
    { track: 'toes', sets: once, grows: { after: 4, ex: 'toesitarms' } },
    { track: 'instep', sets: once },
    { track: 'shoulders', sets: twice, press: true },
    { track: 'back', sets: once },
    { track: 'stand', sets: once },
  ], bed: [
    // one long hold instead of two short ones: nobody wants to turn over again and again in bed
    line('fold', 'roundfold', once, long, { seconds: 60, sets: 1 }),
    line('hipflex', 'lungereach', once, long),
    line('hipflex', 'sidequad', once, long, { seconds: 90, sets: 1 }),
    line('instep', 'heelsit', once, 60),
    line('shoulders', 'puppy', twice, 60),
    line('back', 'chestpillow', once, 60),
  ] },
  { id: 'B', title: 'Middle split', hero: 'middle', slots: [
    // one ankle after the other, so one long hold instead of two
    { track: 'squat', sets: once, seconds: hold, until: ['squat', 'end'] },
    // the time of the frog goes to the raised split later
    { track: 'frog', sets: twice, press: true, until: ['middle', 4], short: { seconds: 60, sets: 1 } },
    { track: 'middle', sets: [2, 2, 3], seconds: hold, press: 3, short: { seconds: 'hold', sets: 2 } },
    { track: 'straddle', sets: [1, 1, 2], press: 2 },
    { track: 'side', sets: once, seconds: [30, 30, 30] },
    { track: 'toes', sets: once, grows: { after: 4, ex: 'toesittwist', seconds: 30 } },
    { track: 'instep', sets: once },
    { track: 'lying', sets: [2, 2, 2] },
    // the minutes of the squat go to the hips
    { track: 'hips', sets: twice, press: true, after: ['squat', 3] },
  ], bed: [
    line('frog', 'frog', [2, 3, 3], hold, { seconds: 90, sets: 2 }),
    line('straddle', 'straddle', once, long),
    line('instep', 'heelsit', once, 60),
    line('side', 'twist', once, 30),
    // the rung of the ladder, but nobody should fall asleep with a leg behind the head
    { track: 'hips', most: 4, sets: once, seconds: long },
  ] },
]

/** The six goals, most important first: the ladders whose pictures lead to it, and what helps on the way. */
export const GOALS: { id: string; title: string; way: string[]; help: string[]; picture: string }[] = [
  { id: 'front', title: 'Front split', way: ['front'], help: ['hipflex'], picture: 'oversplitboth' },
  { id: 'middle', title: 'Middle split', way: ['middle'], help: ['straddle'], picture: 'middleover' },
  { id: 'hips', title: 'Legs behind the head', way: ['hips'], help: [], picture: 'lbh2' },
  { id: 'feet', title: 'Feet', way: ['instep'], help: [], picture: 'kneelpoint' },
  { id: 'fold', title: 'Deep front fold', way: ['fold', 'lying'], help: [], picture: 'frontbend' },
  { id: 'back', title: 'Backbends', way: ['back', 'stand'], help: ['shoulders'], picture: 'cheststandfloor' },
]

/** Growth of a hold where a rung has its own seconds: after three times on it, and after six. */
export const growth = (g: Grow, n: number) => g[Math.min(Math.floor(n / 3), 2)]
