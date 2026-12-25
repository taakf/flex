import type { Exercise } from '@/engine/types'
import list from './clips.json'

/* The recorded voice: one small file for each sentence, made once with a free speaking program (scripts/voice.py).
   A sentence without a recording is said by the voice of the phone, so nothing is ever missing. */

const { v, have } = list as { v: string; have: string[] }
const there = new Set(have)

/** Sentences that are newer than the recordings, by the name their file would have: until they are recorded an older sentence with the same
    meaning is said in their place, and '' = this one is only read. When a recording is there, its line here goes. */
const SAYS: Record<string, string> = {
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
  'ankle-hurts-q': 'ankle-hurts-front-or-back-q',
  'lift-your-hips': 'lift-your-hips-a-little',
  'still-pinches-behind-q': '', 'tap-it-hurts': '',
  'hurts-under-butt-or-groin-q': 'groin-pinch-q',
  'butt-hurts-or-foot-tingles-q': 'hurts-high-up-under-your-butt-q',
  'groin-pinches-q': '', 'legs-apart': '',
  'back-shin-on-a-folded-blanket-hips-sink': 'back-shin-on-something-low-hips-sink',
  'front-calf-on-a-folded-blanket-hips-sink': 'front-calf-on-something-low-hips-sink',
  'one-knee-bent-other-calf-on-a-blanket': 'one-knee-bent-other-calf-on-something-low',
  'one-calf-on-a-folded-blanket-hips-sink': 'one-calf-on-something-low-hips-sink',
  'tip-your-hips-belly-on-thighs-then-chest': 'belly-on-your-thighs-then-chest',
  'numb-tingling-knee-pulls-or-hip-pinches-q': 'knee-pulls-inside-or-hip-pinches-q',
  'turn-it-back-now': 'turn-it-back',
  'open-a-little-then-turn-it-back-once': '', 'breathe-out-turn-the-wheel-a-little': '',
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
  [e.name, e.how, e.hold, e.mind, e.feel, e.risk, e.first, e.out, e.why && upper(e.why), ...(e.press ?? []), e.deeper, ...(e.sides?.say ?? [])].filter((x): x is string => !!x)

/** What is said in every session, whatever is in it. */
export const COMMON = [
  'Switch sides', 'Once more', 'Slowly in and out', 'Now stay', 'Now stay, toes long', 'Point, hold three seconds, flex', 'Point and flex, keep moving',
  'Medium strong, no pain', 'Strong, but you could smile', 'Up a little, breathe, sink deeper', 'Come higher, softer', 'Tap when you are ready', 'One question', 'Done',
]

/** The highest oversplits count the folded layers. */
export const LAYERS = Array.from({ length: 24 }, (_, i) => `${i + 2} layers under each leg, sink slowly`)

const filesOf = (texts: string[]) => [...new Set(texts.flatMap(sentences).flatMap((x) => recorded(x) ?? []))]

/** The files to fetch ahead of time for these exercises. */
export const clipsFor = (exercises: Exercise[]) => filesOf([...COMMON, ...exercises.flatMap(wordsOf)])
export const everyClip = () => have.map(urlOf)
