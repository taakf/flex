import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Look } from '@/components/Look'
import { Pic } from '@/components/Pic'
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui/drawer'
import type { Plan } from '@/engine/plan'
import { TRACKS } from '@/engine/program'
import type { Exercise } from '@/engine/types'

/** The exercises of a session, in order, each with the goal it is for. Tap one to see it move. */
export function List({ plan, open, onOpenChange }: { plan: Plan; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [look, setLook] = useState<{ ex: Exercise; why: string } | null>(null)
  const rows = [...new Map(plan.items.map((i) => [i.ex.id, i])).values()].map((i) => {
    const mine = plan.items.filter((x) => x.ex.id === i.ex.id)
    const sets = i.side ? mine.length / 2 : mine.length
    return { ex: i.ex, why: i.ex.why ?? `for ${TRACKS[i.track].goal}`, text: `${sets > 1 ? `${sets} × ` : ''}${i.seconds} s` }
  })
  return (
    <Drawer open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setLook(null) }}>
      <DrawerContent>
        {look ? (
          <>
            <button className="press absolute top-3 left-3 z-10 grid size-12 place-items-center" onClick={() => setLook(null)} aria-label="Back"><ChevronLeft size={26} /></button>
            <Look ex={look.ex} why={look.why} />
          </>
        ) : (
          <div className="overflow-y-auto overscroll-contain px-6 pt-6" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
            <DrawerTitle className="mb-2 text-xl font-semibold">{plan.session.title}, {plan.minutes} min</DrawerTitle>
            {rows.map((r) => (
              <button key={r.ex.id} className="press flex w-full items-center gap-4 py-2 text-left" onClick={() => setLook(r)}>
                <Pic id={r.ex.id} className="size-16 shrink-0 rounded-2xl bg-night object-cover" />
                <span className="min-w-0 flex-1 text-[1.0625rem] leading-snug">
                  <span className="block font-medium">{r.ex.name}</span>
                  <span className="block text-ash">{r.why}</span>
                </span>
                <span className="shrink-0 text-[1.0625rem] text-ash">{r.text}</span>
              </button>
            ))}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}