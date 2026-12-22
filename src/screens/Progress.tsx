import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { Look } from '@/components/Look'
import { Pic } from '@/components/Pic'
import { Drawer, DrawerContent } from '@/components/ui/drawer'
import { EX } from '@/engine/exercises'
import { GOALS, TRACKS } from '@/engine/program'
import { exerciseOf, isTop, levelOf, open, rungOf, trains } from '@/engine/plan'
import type { State, Track } from '@/engine/types'

const slide = { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' }, transition: { type: 'spring' as const, bounce: 0, duration: 0.35 } }

function Bar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="pt-safe flex shrink-0 items-center gap-1 px-3 side:px-safe">
      <button className="press grid size-12 place-items-center" onClick={onBack} aria-label="Back"><ChevronLeft size={26} /></button>
      <h1 className="text-xl font-semibold">{title}</h1>
    </header>
  )
}

/** `lv` -1: a ladder that joins later */
function Row({ track, lv, onOpen, big }: { track: Track; lv: number; onOpen: () => void; big?: boolean }) {
  const now = EX[track.levels[Math.max(lv, 0)].ex]
  const goal = EX[track.levels[track.levels.length - 1].ex]
  return (
    <button className="press flex w-full items-center gap-3 py-3 text-left min-[390px]:gap-4" onClick={onOpen} aria-label={lv < 0 ? `${track.title}, later` : `${track.title}: ${now.name}, step ${lv + 1} of ${track.levels.length}`}>
      <Pic id={now.id} lazy className={`${big ? 'size-[4.5rem] rounded-[1.25rem]' : 'size-14 rounded-2xl'} shrink-0 object-cover ${lv < 0 ? 'opacity-55 grayscale' : 'bg-lamp'}`} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${big ? 'text-xl font-semibold' : 'text-[1.0625rem] font-medium'} ${lv < 0 ? 'text-ash' : ''}`}>{track.title}</span>
        {big && <span className="block truncate text-[1.0625rem] text-ash">{now.name}</span>}
        {track.levels.length > 1 && lv >= 0 && (
          <span className="mt-2 flex gap-1">
            {track.levels.map((l, i) => <span key={l.ex} className={`h-[3px] flex-1 rounded-full ${i <= lv ? 'bg-ivory' : 'bg-lamp-2'}`} />)}
          </span>
        )}
      </span>
      {big && goal.id !== now.id && <Pic id={goal.id} lazy className="size-14 shrink-0 object-cover opacity-80 min-[390px]:size-16" />}
    </button>
  )
}

export function Progress({ state, onBack, onLevel }: { state: State; onBack: () => void; onLevel: (track: string, lv: number) => void }) {
  const [track, setTrack] = useState<string | null>(null)
  const [rung, setRung] = useState<number | null>(null)
  const others = Object.values(TRACKS).filter((t) => !GOALS.includes(t.id))
  const isIn = (id: string) => trains(state, id)
  const t = track ? TRACKS[track] : null
  const lv = track ? (isIn(track) ? levelOf(state, track) : -1) : 0
  const seen = t && rung !== null ? t.levels[rung] : null
  const more = track && lv >= 0 ? rungOf(state, track) - lv : 0
  const missing = track && rung !== null && !open(state, track, rung)
    ? (TRACKS[track].levels[rung].needs ?? []).filter(([k, min]) => levelOf(state, k) < min).map(([k, min]) => EX[TRACKS[k].levels[min].ex].name.toLowerCase())
    : []

  return (
    <motion.div className="absolute inset-0 z-20 flex flex-col bg-night" {...slide}>
      <Bar title="Progress" onBack={onBack} />
      <div className="px-safe min-h-0 flex-1 overflow-y-auto overscroll-contain pb-10 side:min-[760px]:grid side:min-[760px]:grid-cols-2 side:min-[760px]:content-start side:min-[760px]:gap-x-10">
        {GOALS.map((g) => <Row key={g} big track={TRACKS[g]} lv={levelOf(state, g)} onOpen={() => setTrack(g)} />)}
        <h2 className="mt-6 mb-1 text-[1.0625rem] text-ash side:col-span-2">These help</h2>
        {others.filter((o) => isIn(o.id) && o.levels.length > 1).map((o) => <Row key={o.id} track={o} lv={levelOf(state, o.id)} onOpen={() => setTrack(o.id)} />)}
        {others.some((o) => !isIn(o.id)) && <h2 className="mt-6 mb-1 text-[1.0625rem] text-ash side:col-span-2">Joins later</h2>}
        {others.filter((o) => !isIn(o.id)).map((o) => <Row key={o.id} track={o} lv={-1} onOpen={() => setTrack(o.id)} />)}
      </div>

      <AnimatePresence>
        {t && track && (
          <motion.div key={track} className="absolute inset-0 z-10 flex flex-col bg-night" {...slide}>
            <Bar title={t.title} onBack={() => setTrack(null)} />
            <ol className="px-safe min-h-0 flex-1 overflow-y-auto overscroll-contain pb-10">
              {t.levels.map((l, i) => (
                <li key={l.ex}>
                  <button className="press flex w-full items-center gap-5 py-2.5 text-left" onClick={() => setRung(i)} aria-current={i === lv ? 'step' : undefined}>
                    <Pic id={l.ex} lazy className={`size-24 shrink-0 rounded-3xl object-cover ${i === lv ? 'bg-lamp-2' : i < lv ? 'bg-lamp' : 'opacity-55 grayscale'}`} />
                    <span className="min-w-0">
                      <span className={`block text-xl font-semibold ${i > lv ? 'text-ash' : ''}`}>{EX[l.ex].name}</span>
                      {i === lv && <span className="text-[1.0625rem] text-ash">You are here{more > 0 && `, ${more + 1} blankets`}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>

      <Drawer open={rung !== null} onOpenChange={(o) => { if (!o) setRung(null) }}>
        <DrawerContent>
          {seen && track && rung !== null && (
            <Look ex={rung === lv ? exerciseOf(state, track) : EX[seen.ex]}>
              {rung === lv && seen.ready && !isTop(state, track) && <p className="text-center text-[1.0625rem] leading-snug text-balance text-ash">Next step when<br />{seen.ready.charAt(0).toLowerCase() + seen.ready.slice(1)}</p>}
              {missing.length > 0 && <p className="text-center text-[1.0625rem] leading-snug text-balance text-ash">Better after {missing.join(' and ')}</p>}
              {lv < 0 && missing.length === 0 && <p className="text-center text-[1.0625rem] leading-snug text-ash">Joins after about 4 months</p>}
              {rung !== lv && <button className="press mt-4 h-16 w-full rounded-full bg-ivory text-xl font-semibold text-night" onClick={() => { onLevel(track, rung); setRung(null) }}>Train this one</button>}
            </Look>
          )}
        </DrawerContent>
      </Drawer>
    </motion.div>
  )
}