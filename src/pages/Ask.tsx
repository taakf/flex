import type { Asking } from '@/engine/view'
import { Main } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { pictureOf } from '@/ui/photos'
import { motion } from 'motion/react'

/** The question of the day, right after its exercise; the clock stands. The new picture, what to look for, yes or not yet. */
export function Ask({ ask, bed, onAnswer }: { ask: Asking; bed: boolean; onAnswer: (yes: boolean) => void }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="ask" data-ex={ask.ex.id}>
      <Film id={pictureOf(ask.ex.id, bed)} label={ask.ex.name} />
      <motion.div className="block-low px-6" {...fresh(0.1)}>
        <p className="text-acc">{ask.head}</p>
        <h2 className="t1 mt-1">{ask.title}</h2>
        <div className="mt-4 rounded-3xl bg-fill px-5 py-4">
          {ask.signs && <p className="s13 text-ink2">You are ready when this is true</p>}
          <p className={ask.signs ? 'mt-1' : ''}>{ask.text}</p>
        </div>
        <Main data-do="yes" className="mt-5" onClick={() => onAnswer(true)}>{ask.yes}</Main>
        <Main quiet data-do="no" className="mt-[10px]" onClick={() => onAnswer(false)}>{ask.no}</Main>
      </motion.div>
    </div>
  )
}
