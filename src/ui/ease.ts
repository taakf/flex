/* How things move here: quick to answer a finger, soft to a stop, never a bounce that calls for attention. */
export const SOFT = [0.2, 0.8, 0.2, 1] as const

/** A page that moves by itself: for whoever asked the phone for less motion it is simply there. */
export const glide = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

/** What is new comes in gently, what is old is gone at once: two texts never lie on top of each other. */
export const fresh = (delay = 0.1, time = 0.28) => ({ initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: time, delay, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.1 } } })
/** The words of a whole page: the old ones are gone before the new ones come. The room behind them stays. */
export const page = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.28, delay: 0.12, ease: SOFT } }, exit: { opacity: 0, transition: { duration: 0.12 } } }
