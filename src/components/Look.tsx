import { useRef } from 'react'
import { Stage } from '@/stage/Stage'
import { DrawerTitle } from '@/components/ui/drawer'
import type { Exercise } from '@/engine/types'

/** One exercise, moving, with its name and its one line. */
export function Look({ ex, children }: { ex: Exercise; children?: React.ReactNode }) {
  const heat = useRef(0.35)
  return (
    <div className="px-6 pt-3" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
      <Stage id={ex.id} mode={ex.tempo ? 'reps' : 'show'} tempo={ex.tempo} stay={ex.stay} settled heat={heat} label={ex.name} className="mx-auto aspect-square w-full max-w-[min(100%,44vh)]" />
      <DrawerTitle className="wide text-center text-[1.75rem] leading-tight font-semibold">{ex.name}</DrawerTitle>
      <p className="mt-1.5 mb-3 text-center text-[1.25rem] leading-snug text-balance">{ex.cue}</p>
      {ex.risk && <p className="mb-3 text-center text-[1.0625rem] leading-snug text-balance text-ash">{ex.risk}</p>}
      {children}
    </div>
  )
}