import { useRef } from 'react'
import { motion } from 'motion/react'
import { ChevronRight, Settings2 } from 'lucide-react'
import { Stage } from '@/stage/Stage'
import { Dots } from '@/components/Dots'
import { Pic } from '@/components/Pic'
import { Segmented } from '@/components/Segmented'
import { Title } from '@/components/Title'
import type { Plan } from '@/engine/plan'
import type { Exercise, Place } from '@/engine/types'

interface Props {
  plan: Plan
  shortMinutes: number
  hero: Exercise
  /** days trained so far */
  days: number
  week: string[]
  today: string
  trained: Set<string>
  place: Place
  /** is the session in bed a different one today? */
  places: boolean
  /** a session was left in the middle */
  open: boolean
  onPlace: (p: Place) => void
  onStart: (short: boolean) => void
  onContinue: () => void
  onProgress: () => void
  onSettings: () => void
  onList: () => void
}

export function Today({ plan, shortMinutes, hero, days, week, today, trained, place, places, open, onPlace, onStart, onContinue, onProgress, onSettings, onList }: Props) {
  const heat = useRef(0.35)
  const done = trained.has(today) && !open
  const list = [...new Map(plan.items.map((i) => [i.ex.id, i.ex])).values()]
  const note = done ? 'Done for today. Next time:' : plan.easy === 'week' ? 'Easy week' : plan.easy === 'back' ? 'Welcome back' : ''
  return (
    <motion.div className="absolute inset-0 flex flex-col side:grid side:grid-cols-2 side:grid-rows-[auto_minmax(0,1fr)] side:gap-x-6 side:px-safe" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <header className="pt-safe z-10 flex items-center justify-between px-6 side:col-start-2 side:px-0">
        <button className="press -ml-1 flex h-12 items-center gap-3 px-1" onClick={onProgress} aria-label={`Day ${days}. See your progress`}>
          <span className="text-[1.0625rem] font-medium text-ivory">Day {days}</span>
          {trained.size > 0 && <Dots days={week} done={trained} today={today} />}
          <ChevronRight size={18} className="text-ash" />
        </button>
        <button className="press -mr-3 grid size-12 place-items-center text-ash" onClick={onSettings} aria-label="Settings"><Settings2 size={22} /></button>
      </header>

      <Stage key={hero.id} id={hero.id} mode="show" settled heat={heat} label={hero.name} className="mx-auto aspect-square min-h-0 w-full max-w-[min(100vw,46vh)] shrink side:col-start-1 side:row-start-1 side:row-span-2 side:aspect-auto side:h-full side:max-w-none" />

      <section className="flex flex-1 flex-col px-6 side:col-start-2 side:overflow-y-auto side:px-0">
        {note && <p className="text-[1.0625rem] text-ash">{note}</p>}
        <Title key={plan.session.id}>{plan.session.title}</Title>
        <button className="press mt-4 flex w-full items-center gap-3 text-left side:mt-2" onClick={onList} aria-label={`${list.length} exercises, ${plan.minutes} minutes. See them`}>
          <span className="flex min-w-0 shrink -space-x-3 overflow-hidden">
            {list.slice(0, 6).map((e) => <Pic key={e.id} id={e.id} className="size-11 shrink-0 rounded-full bg-lamp object-cover ring-2 ring-night" />)}
          </span>
          <span className="shrink-0 text-[1.0625rem] text-ivory">{plan.minutes} min</span>
          <ChevronRight size={18} className="ml-auto shrink-0 text-ash" />
        </button>
        <div className="pb-safe mt-auto flex flex-col gap-1 pt-4">
          {open ? (
            <>
              <button className="press h-16 w-full rounded-full bg-ivory text-xl font-semibold text-night" onClick={onContinue}>Continue</button>
              <button className="press h-12 w-full text-[1.0625rem] font-medium text-ash" onClick={() => onStart(false)}>Start over</button>
            </>
          ) : (
            <>
              {places
                ? <div className="mb-3 side:mb-1"><Segmented label="Where are you?" value={place} onChange={onPlace} options={[['floor', 'On the floor'], ['bed', 'In bed']]} /></div>
                : <p className="mb-3 text-center text-[1.0625rem] text-ash side:mb-1">Works in bed too</p>}
              <button className={`press h-16 w-full shrink-0 rounded-full text-xl font-semibold side:h-14 ${done ? 'bg-lamp-2 text-ivory' : 'bg-ivory text-night'}`} onClick={() => onStart(false)}>{done ? 'Do another' : 'Start'}</button>
              <button className="press h-12 w-full text-[1.0625rem] font-medium text-ash" onClick={() => onStart(true)}>Or just {shortMinutes} minutes</button>
            </>
          )}
        </div>
      </section>
    </motion.div>
  )
}