import { motion } from 'motion/react'
import { large } from '@/stage/figure'
import { Dots } from '@/components/Dots'
import { Pic } from '@/components/Pic'
import { Title } from '@/components/Title'
import type { Exercise } from '@/engine/types'

export interface News {
  ex: Exercise
  /** what the user notices when it is time for it */
  ready: string
  /** needs a clear yes */
  sure: boolean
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
  const big = 'press h-16 w-full rounded-full text-xl font-semibold'
  return (
    <motion.div className="absolute inset-0 flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <img src={large('rest')} alt="" className="mx-auto aspect-square min-h-0 w-full max-w-[min(100vw,44vh)] shrink object-contain" />
      <section className="flex flex-1 flex-col px-6">
        <Title>Day {days}</Title>
        <div className="mt-6"><Dots days={week} done={trained} today={today} letters fill /></div>

        {news && (
          <motion.div className="mt-8 flex items-center gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 0.4 }}>
            <Pic id={news.ex.id} className="size-24 shrink-0 rounded-3xl bg-lamp object-cover" />
            <div className="min-w-0 flex-1">
              <p className="text-[1.0625rem] text-ash">{news.sure ? 'Ready for this?' : 'New next time'}</p>
              <p className="text-xl font-semibold">{news.ex.name}</p>
              <p className="mt-0.5 text-[1.0625rem] leading-snug text-ash">{news.sure ? 'Yes, if' : 'If'} {news.ready.charAt(0).toLowerCase() + news.ready.slice(1)}</p>
            </div>
          </motion.div>
        )}

        <div className="pb-safe mt-auto pt-4">
          {news?.sure ? (
            <div className="grid grid-cols-2 gap-3">
              <button className={`${big} bg-lamp-2 text-ivory`} onClick={() => say(false)}>Not yet</button>
              <button className={`${big} bg-ivory text-night`} onClick={() => say(true)}>Yes</button>
            </div>
          ) : <button className={`${big} bg-ivory text-night`} onClick={onClose}>Done</button>}
          {news && !news.sure && <button className="press h-12 w-full text-[1.0625rem] font-medium text-ash" onClick={() => say(false)}>Not yet</button>}
        </div>
      </section>
    </motion.div>
  )
}