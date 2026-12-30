import type { State } from '@/engine/types'

/* What helps a split that stands still, and the side that is behind: the words for it, in one place. */

export type What = NonNullable<NonNullable<State['stall']>['what']>
export const SPLIT: Record<string, string> = { front: 'front split', middle: 'middle split' }
/** What stops a split that has stood still for eight weeks. */
export const STOPS: Record<string, [What, string][]> = {
  front: [['front', 'The hip of my back leg'], ['back', 'The thigh of my front leg'], ['pinch', 'A pinch in the hip'], ['unsure', 'I can’t tell']],
  // bone on bone stops hard; turned a little, the leg gets past it
  middle: [['inner', 'My inner thighs'], ['pinch', 'A pinch or a hard stop'], ['unsure', 'I can’t tell']],
}
const LEGS = 'your legs hold you in the last 20 seconds of one round', MORE = `For four weeks: one more stretch for it, and ${LEGS}.`
const HELP: Record<What, string> = { front: MORE, back: MORE, inner: MORE, pinch: 'Stay a little higher, just before it pinches.', unsure: `For four weeks ${LEGS}.` }
export const helpFor = (track: string, w: What) => (track === 'middle' && w === 'pinch' ? 'Stay a little higher, turn your knees up a little.' : HELP[w])
export const MOREFOR = 'It goes first now. For four weeks it gets 45 seconds more.'
/** By the leg in front, as it is said in the session. */
export const LEG = ['Left foot in front', 'Right foot in front']
