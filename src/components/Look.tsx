import { useRef } from 'react'
import { Stage } from '@/stage/Stage'
import { Phrases } from '@/components/Phrases'
import { DrawerTitle } from '@/components/ui/drawer'
import type { Exercise } from '@/engine/types'

/** One exercise, moving, with its name, what it is for and its one line. */
export function Look({ ex, goal, children }: { ex: Exercise; goal?: string; children?: React.ReactNode }) {
  const heat = useRef(0.35)
  return (
    <div className="min-h-0 overflow-y-auto px-6 pt-3 side:grid side:grid-cols-2 side:items-center side:gap-x-6" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
      <div className="mb-4 overflow-hidden rounded-3xl bg-night side:mb-0">
        <Stage id={ex.id} mode={ex.tempo ? 'reps' : 'show'} tempo={ex.tempo} stay={ex.stay} settled heat={heat} label={ex.name} className="mx-auto aspect-square w-full max-w-[min(100%,44vh)] side:aspect-auto side:h-[72vh] side:max-w-none" />
      </div>
      <div>
      <DrawerTitle className="wide text-center text-[1.75rem] leading-tight font-semibold">{ex.name}</DrawerTitle>
      {goal && <p className="text-center text-[1.0625rem] leading-snug text-ash">for {goal}</p>}
      <p className="mt-1.5 mb-3 text-center text-[1.25rem] leading-snug text-balance"><Phrases text={ex.cue} /></p>
      {ex.risk && <p className="mb-3 text-center text-[1.0625rem] leading-snug text-balance text-ash"><Phrases text={ex.risk} /></p>}
      {children}
      </div>
    </div>
  )
}