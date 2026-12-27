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
  'feel-the-back-of-your-front-leg': 'feel-it-behind-your-front-thigh', 'front-heel-off-the-mat-slide-slowly': '', 'feet-off-the-mat-slide-slowly': '',
  'is-somebody-there-to-help-you-q': '',
  ...Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`round-${n}`, 'once-more'])),
  ...Object.fromEntries(Array.from({ length: HIGHEST }, (_, i) => [`${cmOf(i + 1)}-cm-under-each-leg-sink-slowly`, ''])),
  'come-up-a-little-breathe-sink-deeper': 'up-a-little-breathe-sink-deeper', 'straighten-your-legs-bend-repeat': 'slowly-in-and-out', 'hips-forward-reach-up-lean-over': 'butt-tight-hips-forward-reach-up-lean-over',
  'squat-hold-your-ankles-chest-on-thighs': 'hold-your-ankles-chest-on-thighs-hips-up',
  'back-kneecap-down-sink': 'dont-twist-sink',
  'hurts-under-your-butt-or-foot-tingles-q': 'hurts-high-up-under-your-butt-q',
  'low-back-pinches-thigh-tingles-q': 'low-back-pinches-q',
  'do-it-standing': 'stand-and-pull-your-heel',
  'knee-hurts-thigh-tingles-q': 'knee-hurts-q',
  'knee-hurts-or-groin-pinches-q': 'knee-hurts-q',
  'toes-up-go-less-deep': 'pull-your-toes-up-go-less-deep',
  'knee-or-groin-hurts-q': 'knee-hurts-q',
  'knee-or-groin-hurts-neck-or-arm-tingles-q': 'knee-hurts-neck-or-arm-tingles-q',
  'less-deep-butt-tight': 'squeeze-your-butt-go-less-deep',
  'only-one-side-q': '', 'stop-today': '',
  'hard-on-the-hip-joint': 'can-wear-the-hip-joint', 'deep-splits-are-hard-on-the-hip': 'deep-splits-can-wear-the-hip-joint',
  // easier, in the words of the exercise
  ...Object.fromEntries(['bend-your-knees-more-chest-stays-on', 'come-higher-both-hands-on-your-knee', 'come-up-more-weight-on-your-hands', 'hands-wider-chest-higher', 'slide-back-less-over-the-edge', 'one-foot-down-push-the-floor-away',
    'knees-closer-hips-a-little-forward', 'feet-closer-more-weight-on-your-hands', 'hands-on-your-thighs-back-flat', 'bend-your-knees-pull-less', 'hips-higher-arms-straight', 'pull-less-let-your-leg-down-a-little', 'come-higher-chest-up-a-little',
    'lean-forward-less-weight-on-your-feet'].map((x) => [x, ''])),
  'ankle-hurts-q': 'ankle-hurts-front-or-back-q',
  'lift-your-hips': 'lift-your-hips-a-little',
  'still-pinches-q': '', 'skip-it': '',
  // plainer words for the clock
  'rock-slowly-in-and-out': 'slowly-in-and-out', 'now-hold-still': 'now-stay', 'now-hold-still-toes-long': 'now-stay-toes-long',
  'relax-hips-forward': 'let-go-hips-forward',
  'relax-reach-back': 'let-go-reach-back',
  'relax-chest-forward': 'let-go-chest-forward',
  'relax-sink': 'let-go-sink',
  'relax-grow-tall': 'let-go-grow-tall',
  'relax-sink-back': 'let-go-sink-back',
  'relax-sink-wider': 'let-go-sink-wider',
  'relax-get-heavy': 'let-go-get-heavy',
  'relax-belly-forward': 'let-go-belly-forward',
  'relax-hips-higher': 'let-go-hips-higher',
  'relax-sink-lower': 'let-go-sink-lower',
  'relax-pull-closer': 'let-go-pull-closer',
  'relax-hug-closer': 'let-go-hug-closer',
  'hurts-under-butt-or-groin-q': 'groin-pinch-q',
  'butt-hurts-or-foot-tingles-q': 'hurts-high-up-under-your-butt-q',
  'groin-pinches-q': '', 'legs-apart': '',
  'back-shin-on-folded-towels-hips-sink': 'back-shin-on-something-low-hips-sink',
  'front-calf-on-folded-towels-hips-sink': 'front-calf-on-something-low-hips-sink',
  'one-knee-bent-other-calf-on-towels': 'one-knee-bent-other-calf-on-something-low',
  'one-calf-on-folded-towels-hips-sink': 'one-calf-on-something-low-hips-sink',
  'tip-your-hips-belly-on-thighs-then-chest': 'belly-on-your-thighs-then-chest',
  'numb-tingling-knee-pulls-or-hip-pinches-q': 'knee-pulls-inside-or-hip-pinches-q',
  'turn-it-back-now': 'turn-it-back',
  'open-a-little-then-turn-it-back-once': '', 'breathe-out-turn-the-wheel-a-little': '',
  // up and down in one's own rhythm
  'slowly-down': 'chin-to-your-chest-lower-slowly', 'push-up-legs-straight': 'push-up-and-stay', 'push-up-hands-closer': 'push-up-and-stay', 'walk-down-slowly': 'slowly-down-and-up',
  'walk-back-up': '', 'hips-forward-reach-back': '', 'push-back-up': '', 'stand-up': '', 'a-little-lower': '', 'bend-it-again': '', 'left-foot-behind': 'left-foot', 'right-foot-behind': 'right-foot',
  'low-lunge-on-your-fists-or-forearms': '',
  // the new exercise of the eighth version
  'chest-hang': '', 'hands-on-the-bed-chest-sinks-below-them': '',
  // the new exercises of the seventh version
  'bend-it-a-little': 'bend-that-knee',
  'knee-out-chest-sinks': 'let-your-chest-sink',
  'feel-it-deep-in-your-front-hip': 'feel-it-deep-in-your-hip-not-knee',
  'hip-pinches-in-front-q': 'hip-pinches-q',
  'knee-further-out-hips-higher': 'come-higher',
  'shoulder-under-your-knee-hand-behind-your-heel': 'push-your-shoulder-under-your-knee',
  'shoulder-under-hips-sink': 'hips-down-sink',
  'knee-twists-or-hip-pinches-q': 'knee-pulls-inside-or-hip-pinches-q',
  'turn-your-whole-leg-out-higher': 'come-higher',
  'tortoise-knees-bent': 'tortoise',
  'arms-under-your-knees-let-your-chest-sink': 'arms-under-your-knees-chest-sinks',
  'knees-wide-chest-sinks': 'let-your-chest-sink',
  'feel-it-deep-in-your-hips': 'feel-it-deep-in-your-hip-not-knee',
  'low-back-aches-or-foot-tingles-q': 'low-back-or-butt-hurts-q',
  'tortoise-hands-together': 'tortoise',
  'chest-sinks-hands-hold': 'let-your-chest-sink',
  'first-with-somebody-there': 'learn-it-with-a-helper',
  'arm-foot-tingles-or-knee-hurts-q': 'knee-hurts-neck-or-arm-tingles-q',
  'arm-or-foot-tingles-knee-or-neck-hurts-q': 'knee-hurts-neck-or-arm-tingles-q',
  'half-frog': '', 'one-leg-straight-to-the-side-sink-back': '', 'lizard': '', 'low-lunge-both-hands-inside-your-front-foot': '', 'lizard-forearms-down': '',
  'forearms-down-inside-your-foot-chest-low': '', 'lizard-shoulder-under': '', 'turn-your-arms-back-hold-hands-behind-you': '',
  'feel-it-in-your-hips-and-shoulders': '', 'hold-a-t-shirt': '', 'arms-forward-again': '', 'free-your-hands-first-then-your-arms': '', 'other-leg-on-top-this-time': '',
  'shoulders-on-folded-towels-feet-on-the-bed': 'shoulders-on-folded-towels-shins-on-the-bed',
  'shin-behind-your-back-foot-under-other-armpit': '', 'arm-over-shin-breathe': '', 'arm-off-first-then-lift-your-leg-off': '', 'knot-with-a-towel': '',
  'one-leg-behind-towel-pulls-the-second-leg': '', 'lean-back-breathe': '', 'arms-over-shins-breathe': '', 'free-your-arms-first-then-each-foot': '', 'legs-crossed-behind-back': '',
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
  [e.name, e.how, e.ease, e.hold, e.back, e.mind, e.feel, e.risk, e.first, e.out, e.why && upper(e.why), ...(e.press ?? []), e.deeper, ...(e.sides?.say ?? [])].filter((x): x is string => !!x)

/** What is said in every session, whatever is in it. */
export const COMMON = [
  'Switch sides', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Round 6', 'Rock slowly in and out', 'Straighten your legs, bend, repeat', 'Now hold still', 'Now hold still, toes long', 'Point, hold three seconds, flex', 'Point and flex, keep moving',
  'Come up a little, breathe, sink deeper', 'Come higher, softer', 'Is somebody there to help you?', 'One question', 'Done',
]

/** The highest oversplits say how high the legs lie. */
export const LAYERS = Array.from({ length: HIGHEST }, (_, i) => `${cmOf(i + 1)} cm under each leg, sink slowly`)

const filesOf = (texts: string[]) => [...new Set(texts.flatMap(sentences).flatMap((x) => recorded(x) ?? []))]

/** The files to fetch ahead of time for these exercises. */
export const clipsFor = (exercises: Exercise[]) => filesOf([...COMMON, ...exercises.flatMap(wordsOf)])
export const everyClip = () => have.map(urlOf)
