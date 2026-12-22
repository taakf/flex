import { motion } from 'motion/react'

/** The one big line of a screen. It stretches when it appears. */
export function Title({ children }: { children: React.ReactNode }) {
  return (
    <motion.h1 className="text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.02em]"
      initial={{ fontStretch: '78%' }} animate={{ fontStretch: '116%' }} transition={{ duration: 1.5, ease: [0.22, 0.8, 0.24, 1], delay: 0.25 }}>{children}</motion.h1>
  )
}