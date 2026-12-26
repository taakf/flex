import type { Need } from '@/engine/types'

/* Things that some exercises need. */

/** One word for it, on the first page. */
export const THING: Record<Need, string> = { roll: 'Rolled towel', towel: 'T-shirt or towel', towels: 'Two folded towels', wall: 'Free wall', bed: 'Bed or sofa', lift: 'Folded blanket' }
/** "I don't have it", in the middle of a session. */
export const NONE_WORDS: Record<Need, string> = { roll: 'No towel here', towel: 'No towel here', towels: 'No towels here', wall: 'No free wall', bed: 'No bed here', lift: 'No blanket here' }
