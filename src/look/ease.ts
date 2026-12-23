/* How things move here: slow in, slow out, never a bounce. */
export const TURN = [0.62, 0.02, 0.18, 1] as const
export const SETTLE = [0.2, 0, 0.1, 1] as const
export const SOFT = [0.33, 1, 0.68, 1] as const

/** What is new comes in gently, what is old is gone at once: two texts never lie on top of each other. */
export const fresh = (delay = 0.12) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.22, delay } })

/** 0 → 1, fast at first */
export const easeOut = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3
