import type { Need } from '@/engine/types'

/* Things that some exercises need. */

/** "What do you have?", on the first page. */
export const THING: Record<Need, string> = { roll: 'A rolled towel', towel: 'A T-shirt or towel', towels: 'Two folded towels for your shoulders', wall: 'A free wall', bed: 'Edge of a bed or sofa', lift: 'Towels to raise your feet' }
/** In the list of a day, after how long it takes. */
export const WITH: Record<Need, string> = { roll: 'rolled towel', towel: 'T-shirt or towel', towels: 'folded towels', wall: 'at a wall', bed: 'edge of a bed', lift: 'folded towels' }
/** "I don't have it", in the middle of a session. */
export const NONE_WORDS: Record<Need, string> = { roll: 'No towel here', towel: 'No towel here', towels: 'No towels here', wall: 'No free wall', bed: 'No bed here', lift: 'No towels here' }
