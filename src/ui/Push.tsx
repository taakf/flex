import type { ReactNode } from 'react'
import { motion, useDragControls } from 'motion/react'
import { Round } from './bits'
import { Back } from './icons'
import { useSize } from './size'

/** A page that lies on top of the one it came from: in from the right, and back with the button or a finger from the left edge. */
export function Push({ name, onBack, children, foot }: { name: string; onBack: () => void; children: ReactNode; /** stays at the bottom */ foot?: ReactNode }) {
  const s = useSize(), drag = useDragControls()
  return (
    <motion.section aria-label={name} data-page={name} className="absolute inset-0 z-20 overflow-hidden bg-bg shadow-[-20px_0_60px_rgb(0_0_0/0.5)]" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', duration: 0.5, bounce: 0 }}
      drag="x" dragControls={drag} dragListener={false} dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0, right: 1 }} onDragEnd={(_, i) => { if (i.offset.x > s.W * 0.3 || i.velocity.x > 500) onBack() }}>
      {children}
      {foot && <><i className="edge z-10" /><div className="absolute z-10" style={{ left: Math.max(s.sl, 24), right: s.land ? s.W - s.fx : 24, bottom: Math.max(s.sb, 20) }}>{foot}</div></>}
      <Round label="Back" glass data-do="back" className="absolute z-20" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={onBack}><Back /></Round>
      <i className="absolute inset-y-0 left-0 z-10 w-5 touch-none" onPointerDown={(e) => drag.start(e)} />
    </motion.section>
  )
}
