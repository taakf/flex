import { cmOf, HIGHEST } from '@/engine/plan'
import type { Exercise } from '@/engine/types'
import list from './clips.json'

/* The recorded voice: one small file for each sentence, made once with one and the same voice, Eve (scripts/voice.py).
   A sentence without a recording is only read. */

const { v, have } = list as { v: string; have: string[] }
const there = new Set(have)

/** Sentences that are newer than the recordings, by the name their file would have: until they are recorded an older sentence with the same
    meaning is said in their place, and '' = this one is only read. When a recording is there, its line here goes. */
const SAYS: Record<string, string> = {
  'front-heel-off-the-mat-slide-slowly': '', 'feet-off-the-mat-slide-slowly': '',
  'is-somebody-there-to-help-you-q': '',
  ...Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`round-${n}`, 'once-more'])),
  ...Object.fromEntries(Array.from({ length: HIGHEST }, (_, i) => [`${cmOf(i + 1)}-cm-under-each-leg-sink-slowly`, ''])),
  'come-up-a-little-breathe-sink-deeper': 'up-a-little-breathe-sink-deeper', 
  'squat-hold-your-ankles-chest-on-thighs': 'hold-your-ankles-chest-on-thighs-hips-up',
  'hurts-under-your-butt-or-foot-tingles-q': 'hurts-high-up-under-your-butt-q',
  'low-back-pinches-thigh-tingles-q': 'low-back-pinches-q',
  'knee-hurts-or-groin-pinches-q': 'knee-hurts-q',
  'toes-up-go-less-deep': 'pull-your-toes-up-go-less-deep',
  'knee-or-groin-hurts-neck-or-arm-tingles-q': 'knee-hurts-neck-or-arm-tingles-q',
  'less-deep-butt-tight': 'squeeze-your-butt-go-less-deep',
  'only-one-side-q': '', 'stop-today': '',
  'hard-on-the-hip-joint': 'can-wear-the-hip-joint', 'deep-splits-are-hard-on-the-hip': 'deep-splits-can-wear-the-hip-joint',
  // easier, in the words of the exercise
  ...Object.fromEntries(['bend-your-knees-more-chest-stays-on', 'come-higher-both-hands-on-your-knee', 'come-up-more-weight-on-your-hands', 'hands-wider-chest-higher', 'slide-back-less-over-the-edge', 'one-foot-down-push-the-floor-away', 'knees-closer-hips-a-little-forward', 'feet-closer-more-weight-on-your-hands', 'hands-on-your-thighs-back-flat', 'come-higher-chest-up-a-little', 'lean-forward-less-weight-on-your-feet'].map((x) => [x, ''])),
  'ankle-hurts-q': 'ankle-hurts-front-or-back-q',
  'lift-your-hips': 'lift-your-hips-a-little',
  'still-pinches-q': '', 'skip-it': '',
  // plainer words for the clock
  'rock-slowly-in-and-out': 'slowly-in-and-out', 'now-hold-still': 'now-stay', 'now-hold-still-toes-long': 'now-stay-toes-long',
  'relax-hips-forward': 'let-go-hips-forward',
  'relax-chest-forward': 'let-go-chest-forward',
  'relax-sink': 'let-go-sink',
  'relax-grow-tall': 'let-go-grow-tall',
  'relax-sink-back': 'let-go-sink-back',
  'relax-sink-wider': 'let-go-sink-wider',
  'relax-get-heavy': 'let-go-get-heavy',
  'relax-belly-forward': 'let-go-belly-forward',
  'relax-sink-lower': 'let-go-sink-lower',
  'relax-pull-closer': 'let-go-pull-closer',
  'hurts-under-butt-or-groin-q': 'groin-pinch-q',
  'groin-pinches-q': '', 
  'tip-your-hips-belly-on-thighs-then-chest': 'belly-on-your-thighs-then-chest',
  'numb-tingling-knee-pulls-or-hip-pinches-q': 'knee-pulls-inside-or-hip-pinches-q',
  'turn-it-back-now': 'turn-it-back',
  'pull-got-weaker-q': '', 'turn-the-wheel-a-little': '',
  // the new exercises and words of the tenth version
  'long-lunge': '', 'butt-tight-first-then-hips-sink-forward': 'butt-tight-hips-forward', 'butt-tight-back-flat': '',
  'back-shin-on-folded-towels-hips-face-forward': 'back-shin-on-something-low-hips-sink', 'front-calf-on-folded-towels-hips-face-forward': 'front-calf-on-something-low-hips-sink',
  'both-legs-up-hips-face-forward-sink': 'both-legs-up-hands-carry-you-sink', 'leg-tight-toes-pointed': 'toes-pointed', 'legs-tight-toes-pointed': 'toes-pointed',
  'round-fold-soles-together': 'round-fold', 'soles-together-sit-back-pull-your-feet': 'head-down-pull-in', 'come-higher-pull-less': 'pull-less', 'face-toward-your-pelvis': 'head-down-pull-in',
  'low-back-or-groin-hurts-q': 'low-back-or-butt-hurts-q', 'long-breath-out-pull-a-little-closer': 'let-go-pull-closer', 'long-breath-out-let-your-knees-sink': 'let-go-sink', 'long-breath-out-sink-deeper': 'let-go-sink',
  'long-breath-out-round-your-back': 'let-go-pull-closer', 'lying-curl': '', 'on-your-back-pull-your-feet-over-you': 'head-down-pull-your-legs-over-you', 'pull-less-tailbone-lower': 'pull-less',
  'tailbone-up-feet-closer': 'knees-closer-tailbone-up', 'knees-wider': '', 'neck-feels-it-q': 'neck-pinches-q', 'roll-back-less': '', 'feel-it-in-your-back-and-hips': '', 'feel-it-in-your-back-and-shoulders': '',
  'practise-getting-out-first': '', 'lift-your-arches-toes-long': '', 'lift-your-front-arch-toes-long': '', 'let-go-butt-back': 'butt-back-back-flat',
  // the pigeon, and the points in the pause
  'pigeon': '', 'front-shin-across-back-leg-long-chest-down': '', 'stay-up-on-your-hands': 'come-higher', 'chest-heavy-hips-level': 'let-your-chest-sink', 'feel-it-deep-in-your-butt-not-knee': 'feel-it-deep-in-your-hip-not-knee',
  'left-leg-in-front': 'left-foot-in-front', 'right-leg-in-front': 'right-foot-in-front', 'press-your-shin-down': 'press-your-legs-down', 'let-go-chest-lower': 'let-go-sink-lower', 'front-foot-closer-to-your-hip': '',
  'points-in-the-air': '', 'sit-legs-long-feet-free': '', 'point-hard-toes-long': 'toes-pointed', 'let-go-slowly': '', 'foot-or-calf-cramps-q': '', 'pull-your-toes-up': '', 'holds-the-point-without-weight': '',
  // the deep squat, and the front of the thigh lying on the back
  'foot-under-your-butt-lie-back-slowly': '', 'stay-up-on-your-elbows': '', 'tailbone-down-knee-heavy': '', 'roll-to-the-other-side-free-your-foot': '', 'left-foot-under-your-butt': '', 'right-foot-under-your-butt': '', 'shoulders-on-firm-towels-feet-on-the-bed': '', 'shoulders-on-firm-towels-knees-sink-down': 'shoulders-on-folded-towels-knees-sink-down', 'deep-squat': '', 'squat-knees-wide-chest-sinks-between-them': '', 'hold-on-to-something-come-higher': '', 'head-heavy-back-round': '', 'hands-behind-you-sit-down': '', 'long-breath-out-let-your-chest-sink': 'let-your-chest-sink',
  // up and down in one's own rhythm
  'slowly-down': 'chin-to-your-chest-lower-slowly', 'push-up-legs-straight': 'push-up-and-stay', 'push-up-hands-closer': 'push-up-and-stay', 'walk-down-slowly': 'slowly-down-and-up',
  'walk-back-up': '', 'hips-forward-reach-back': '', 'push-back-up': '', 'stand-up': '', 'a-little-lower': '', 'bend-it-again': '', 
  // the new exercise of the eighth version
  'chest-hang': '', 'hands-on-the-bed-chest-sinks-below-them': '',
  // the new exercises of the seventh version
  'bend-it-a-little': 'bend-that-knee',
  'tortoise-knees-bent': 'tortoise',
  'arms-under-your-knees-round-your-whole-back': 'arms-under-your-knees-chest-sinks',
  'toes-pointed-knees-higher': 'toes-pointed-knees-up', 'knees-higher-lighter-hands': 'hands-behind-you-lift-your-knees', 'heels-together-lighter-hands': 'heels-together-knees-up', 'ankle-or-toes-hurt-q': 'ankle-hurts-front-or-back-q',
  'press-your-legs-inward': '', 'relax-turn-it-a-little': 'let-go-sink-wider',
  'low-back-aches-or-foot-tingles-q': 'low-back-or-butt-hurts-q',
  'tortoise-hands-together': 'tortoise',
  'arm-foot-tingles-or-knee-hurts-q': 'knee-hurts-neck-or-arm-tingles-q',
  'point-your-toes': 'toes-pointed', 'flex-your-feet': '', 'now-hold-still-toes-pointed': 'now-stay-toes-long', 'now-hold-still-feet-flexed': 'now-stay',
  'half-frog': '', 'one-leg-straight-to-the-side-sink-back': '', 
  'turn-your-arms-back-hold-hands-behind-you': '',
  'hold-a-t-shirt': '', 'arms-forward-again': '', 'free-your-hands-first-then-your-arms': '', 'other-leg-on-top-this-time': '',
  'shin-behind-your-back-foot-under-other-armpit': '', 'arm-over-shin-breathe': '', 'arm-off-first-then-lift-your-leg-off': '',
  'free-your-arms-first-then-each-foot': '', 'legs-crossed-behind-back': '',
}
export const standsIn = Object.entries(SAYS)

/** "Front split. Left leg forward." is two sentences, and each is recorded once. */
export const sentences = (text: string) => (text.match(/[^.?!]+[.?!]*/g) ?? []).map((x) => x.trim()).filter(Boolean)

/** The name of the file: "Knee hurts?" and "Knee hurts." sound different. */
export const clipOf = (sentence: string) =>
  sentence.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + (/\?\s*$/.test(sentence) ? '-q' : '')

export const urlOf = (clip: string) => `${import.meta.env.BASE_URL}voice/${clip}.mp3?v=${v}`

/** Where the recording of a sentence is, if there is one. */
export const recorded = (sentence: string) => { const c = clipOf(sentence), x = there.has(c) ? c : SAYS[c]; return x ? urlOf(x) : undefined }
/** Only read, never said. */
export const silent = (sentence: string) => { const c = clipOf(sentence); return !there.has(c) && SAYS[c] === '' }

const upper = (x: string) => x.replace(/^./, (c) => c.toUpperCase())

/** Everything that can be said about an exercise. */
export const wordsOf = (e: Exercise) =>
  [e.name, e.how, e.ease, e.hold, e.back, e.mind, e.feel, e.risk, e.first, e.out, e.why && upper(e.why), ...(e.press ?? []), ...(e.arch ?? []), e.deeper, ...(e.sides?.say ?? [])].filter((x): x is string => !!x)

/** What is said in every session, whatever is in it. */
export const COMMON = [
  'Switch sides', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Round 6', 'Rock slowly in and out', 'Now hold still', 'Now hold still, toes long', 'Now hold still, toes pointed', 'Now hold still, feet flexed', 'Point your toes', 'Flex your feet', 'Point, hold three seconds, flex', 'Point and flex, keep moving',
  'Come up a little, breathe, sink deeper', 'Come higher, softer', 'Is somebody there to help you?', 'One question', 'Done',
]

/** The highest oversplits say how high the legs lie. */
export const LAYERS = Array.from({ length: HIGHEST }, (_, i) => `${cmOf(i + 1)} cm under each leg, sink slowly`)

const filesOf = (texts: string[]) => [...new Set(texts.flatMap(sentences).flatMap((x) => recorded(x) ?? []))]

/** The files to fetch ahead of time for these exercises. */
export const clipsFor = (exercises: Exercise[]) => filesOf([...COMMON, ...exercises.flatMap(wordsOf)])
export const everyClip = () => have.map(urlOf)
