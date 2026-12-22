import { motion } from 'motion/react'
import { large } from '@/stage/figure'
import { Dots } from '@/components/Dots'
import { Pic } from '@/components/Pic'
import { Title } from '@/components/Title'
import type { Exercise } from '@/engine/types'

export interface News {
  ex: Exercise
  name: string
  /** what the user notices when it is time for it */
  ready: string
}

interface Props {
  days: number
  week: string[]
  today: string
  trained: Set<string>
  news?: News
  onAnswer: (yes: boolean) => void
  onClose: () => void
}

export function Done({ days, week, today, trained, news, onAnswer, onClose }: Props) {
  const say = (yes: boolean) => { onAnswer(yes); onClose() }
  const big = 'press h-16 w-full rounded-full text-xl font-semibold side:h-14'
  return (
    <motion.div className="absolute inset-0 flex flex-col side:grid side:grid-cols-2 side:grid-rows-1 side:gap-x-6 side:px-safe" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <img src={large('rest')} alt="" className="min-h-0 w-full flex-1 object-contain side:h-full" />
      <section className="flex shrink-0 flex-col px-6 side:min-h-0 side:overflow-y-auto side:px-0 side:pt-5">
        <Title>Day {days}</Title>
        <div className="mt-6 side:mt-3"><Dots days={week} done={trained} today={today} letters fill /></div>

        {news && (
          <motion.div className="mt-8 flex items-center gap-4 side:mt-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.4 }}>
            <Pic id={news.ex.id} className="size-24 shrink-0 rounded-3xl bg-lamp object-cover side:size-20" />
            <div className="min-w-0 flex-1">
              <p className="text-[1.0625rem] text-ash">Ready for this?</p>
              <p className="text-xl font-semibold">{news.name}</p>
              <p className="mt-0.5 text-[1.0625rem] leading-snug text-pretty text-ash">Yes, if {news.ready.charAt(0).toLowerCase() + news.ready.slice(1)}</p>
            </div>
          </motion.div>
        )}

        <div className="pb-safe pt-8 side:mt-auto side:pt-3">
          {news ? (
            <div className="grid grid-cols-2 gap-3">
              <button className={`${big} bg-lamp-2 text-ivory`} onClick={() => say(false)}>Not yet</button>
              <button className={`${big} bg-ivory text-night`} onClick={() => say(true)}>Yes</button>
            </div>
          ) : <button className={`${big} bg-ivory text-night`} onClick={onClose}>Done</button>}
        </div>
      </section>
    </motion.div>
  )
}