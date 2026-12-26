import type { Need } from '@/engine/types'

/* Things that some exercises need. */

/** "What do you have?", on the first page. */
export const THING: Record<Need, string> = { roll: 'A rolled towel', towel: 'A T-shirt or towel', towels: 'Two folded towels', wall: 'A free wall', bed: 'Bed or sofa nearby', lift: 'Folded towels or blanket' }
/** "I don't have it", in the middle of a session. */
export const NONE_WORDS: Record<Need, string> = { roll: 'No towel here', towel: 'No towel here', towels: 'No towels here', wall: 'No free wall', bed: 'No bed here', lift: 'No towels here' }
