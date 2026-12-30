import { FEET } from '@/engine/guide'
import { SAY } from '@/engine/hurt'
import { POSES } from '@/engine/photo'
import { TRACKS } from '@/engine/program'
import type { Exercise } from '@/engine/types'
import { CLOSE, HOWLOW, LIGHTER, LOOKLOW, SQUARED } from '@/engine/plan'
import { BEHIND, HALF, PULLS, STRENGTH, TEN } from '@/engine/view'
import list from './clips.json'

/* The recorded voice: one small file for each sentence, made once with one and the same voice, Eve (scripts/voice.py).
   A sentence without a recording is only read. */

const { v, have } = list as { v: string; have: string[] }
const there = new Set(have)

/** Sentences that are newer than the recordings, by the name their file would have: until they are recorded an older sentence with the same
    meaning is said in their place, and '' = this one is only read. When a recording is there, its line here goes. */
const SAYS: Record<string, string> = {}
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
  [e.name, e.how, e.ease, e.hold, e.tip, e.back, e.mind, e.feel, e.risk, e.first, e.out, e.why && upper(e.why), ...(e.press ?? []), ...(e.arch ?? []), e.deeper, ...(e.sides?.say ?? [])].filter((x): x is string => !!x)

/** What is said in every session, whatever is in it. */
export const COMMON = [
  'Switch sides', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Round 6', 'Rock slowly in and out', 'Now hold still', 'Now hold still, feet loose', 'Now hold still, toes pointed', 'Now hold still, feet flexed', 'Point your toes', 'Flex your feet', 'Point, hold three seconds, flex', 'Point and flex, keep moving', ...FEET,
  'Come up a little, breathe, sink deeper', 'Come higher, softer', 'Higher and softer', 'Is somebody there to help you?', 'One question', 'Done', HOWLOW, LOOKLOW, LIGHTER, SQUARED, CLOSE, HALF, TEN, STRENGTH, BEHIND, ...PULLS,
]

/** Before a photo that is taken on its own: how to stand or sit for it. */
export const ACTS = [...new Set(Object.values(POSES).map((p) => p.act))]

/** Past the last picture: how high the legs lie, how far away the heels are. */
export const LAYERS = [...new Set(Object.values(TRACKS).flatMap((t) => t.levels.at(-1)!.higher ?? []).flatMap((h) => h.marks.slice(1).map((m) => h.how.replace('#', m))))]

/** Said in place of the usual words while something hurts. */
const OTHER = Object.values(SAY).flatMap((x) => Object.values(x)).flatMap((w) => [w.how, w.hold])

const filesOf = (texts: string[]) => [...new Set(texts.flatMap(sentences).flatMap((x) => recorded(x) ?? []))]

/** The files to fetch ahead of time for these exercises. */
export const clipsFor = (exercises: Exercise[]) => filesOf([...COMMON, ...ACTS, ...LAYERS, ...OTHER, ...exercises.flatMap(wordsOf)])
export const everyClip = () => have.map(urlOf)
