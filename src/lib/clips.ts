import type { Exercise } from '@/engine/types'
import list from './clips.json'

/* The recorded voice: one small file for each sentence, made once with a free speaking program (scripts/voice.py).
   A sentence without a recording is said by the voice of the phone, so nothing is ever missing. */

const { v, have } = list as { v: string; have: string[] }
const there = new Set(have)

/** "Front split. Left leg forward." is two sentences, and each is recorded once. */
export const sentences = (text: string) => (text.match(/[^.?!]+[.?!]*/g) ?? []).map((x) => x.trim()).filter(Boolean)

/** The name of the file: "Knee hurts?" and "Knee hurts." sound different. */
export const clipOf = (sentence: string) =>
  sentence.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + (/\?\s*$/.test(sentence) ? '-q' : '')

export const urlOf = (clip: string) => `${import.meta.env.BASE_URL}voice/${clip}.mp3?v=${v}`

/** Where the recording of a sentence is, if there is one. */
export const recorded = (sentence: string) => { const c = clipOf(sentence); return there.has(c) ? urlOf(c) : undefined }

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
