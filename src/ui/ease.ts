/* How things move here: quick to answer a finger, soft to a stop, never a bounce that calls for attention. */
export const SOFT = [0.2, 0.8, 0.2, 1] as const
export const TURN = [0.62, 0.02, 0.18, 1] as const

/** What is new comes in gently, what is old is gone at once: two texts never lie on top of each other. */
export const fresh = (delay = 0.08) => ({ initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, transition: { duration: 0.08 } }, transition: { duration: 0.32, delay, ease: SOFT } })
