import { useEffect, useState } from 'react'
import { animate, AnimatePresence, motion } from 'motion/react'
import type { Flex } from '@/app/useFlex'
import type { Felt } from '@/engine/types'
import { exerciseOf, rungOf } from '@/engine/plan'
import { mayStep, onceLine } from '@/engine/session'
import { answerText, stepName } from '@/engine/view'
import { Main, Pill, Round, Thumb } from '@/ui/bits'
import { Dial } from '@/ui/Dial'
import { fresh, SOFT } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { Close, Go } from '@/ui/icons'
import { pictureOf } from '@/ui/photos'
import { useSize } from '@/ui/size'
import { Week } from '@/ui/Week'

/* The end: the arc closes, the dot of today joins the week, and one question that really changes the next time. */

const HOW: [Felt, string][] = [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']]
const THEN: Record<Felt, string> = { easy: 'Then go a little deeper next time.', right: 'Good. More of the same.', hard: 'Then stay a little higher next time.' }
const SPLIT: Record<string, string> = { front: 'front split', middle: 'middle split' }

export function Done({ flex, onClose }: { flex: Flex; onClose: (read?: string) => void }) {
  const s = useSize(), { ended, state, today } = flex
  const [felt, setFelt] = useState<Felt>()
  const [shown, setShown] = useState(0)
  const all = ended?.minutes ?? 0
  useEffect(() => {
    const a = animate(0, 1, { duration: 1.5, delay: 0.25, ease: SOFT, onUpdate: setShown })
    return () => a.stop()
  }, [])
  if (!ended) return null

  // the picture of what was done: the split of the day as it stood on its ladder
  const last = ended.before.log.at(-1), was = exerciseOf(ended.before, last?.s === 'B' ? 'middle' : 'front')
  const { answers, before } = ended, up = (t: string) => rungOf(state, t) > rungOf(before, t)
  const answer = answers.find((a) => a.yes && up(a.q.track)) ?? answers.find((a) => a.yes) ?? answers[0], track = answer?.q.track, moved = !!track && up(track)
  const step = felt === 'easy' ? mayStep(ended) : undefined, asks = !!ended.hero && !felt
  const hint = answer || asks || step ? undefined : onceLine(state)

  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="done">
      <Film id={pictureOf(was.id, !!last?.bed)} dim label={was.name} className={s.land ? '' : '-translate-y-[46px]'} />
      <div className="absolute flex items-start justify-between" style={{ left: Math.max(s.sl, 24), right: s.land ? s.W - s.fx - 24 : 20, top: s.st + 3 }}>
        <Week state={state} today={today} grow className="pt-[3px]" />
        <Round label="Close" glass data-do="cross" onClick={() => onClose(hint?.id)}><Close /></Round>
      </div>
      <motion.div className="block-low" style={{ '--u': `${s.k * (s.land ? 0.82 : 0.94)}px` } as object} {...fresh(0.1)}>
        <h1 className="t2">Done for today</h1>
        <p className="mt-0.5 text-ink2">Tomorrow: {ended.next.title.toLowerCase()}</p>
        <Dial all={60} over={shown <= 0 ? 0 : shown * 60} num={Math.round(all * shown)} hint={undefined} />
        <p className="s15 -mt-3 text-ink2">{all > 1 ? 'minutes' : 'minute'}</p>
        <div className="mx-auto mt-4 grid min-h-[92px] max-w-[420px] content-start px-6">
          <AnimatePresence mode="wait" initial={false}>
            {asks ? (
              <motion.div key="ask" {...fresh()}>
                <p className="font-medium">How was the {SPLIT[ended.hero!]}?</p>
                <div className="mt-3 flex justify-center gap-2">{HOW.map(([id, text]) => <Pill key={id} data-felt={id} className="px-4" onClick={() => { flex.rate(id); setFelt(id) }}>{text}</Pill>)}</div>
              </motion.div>
            ) : step ? (
              <motion.div key="step" data-step={step.next} {...fresh()}>
                <p className="s15 text-ink2">Ready for the next step?</p>
                <p className="mt-0.5 leading-[21px] font-medium text-balance">{step.ready}</p>
                <div className="mt-3 flex justify-center gap-2"><Pill data-do="yes" onClick={() => flex.stepUp(step, true)}>Yes, that is true</Pill><Pill data-do="no" onClick={() => flex.stepUp(step, false)}>Not yet</Pill></div>
              </motion.div>
            ) : moved && track ? (
              <motion.div key="moved" className="flex items-center gap-3 rounded-3xl bg-fill p-[10px] pr-4 text-left" data-moved={track} {...fresh()}>
                <Thumb id={exerciseOf(before, track).id} className="opacity-60" /><span className="-mx-1 text-ink3"><Go /></span><Thumb id={exerciseOf(state, track).id} />
                <span className="min-w-0 flex-1"><span className="s13 block text-acc">New step</span><span className="s15 block font-medium">{stepName(track, exerciseOf(state, track))}</span></span>
                <button type="button" data-do="takeback" className="press s15 h-11 px-1 text-ink2" onClick={() => flex.takeBack(track)}>Undo</button>
              </motion.div>
            ) : (
              <motion.p key="said" className="text-balance text-ink2" {...fresh()}>
                {answer ? answerText(before, state, answer.q, answer.yes) : felt ? THEN[felt] : hint?.say}
                {answer?.yes && <button type="button" data-do="takeback" className="press ml-2 h-11 text-ink" onClick={() => flex.takeBack(answer.q.track)}>Undo</button>}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-3 px-6"><Main data-do="close" onClick={() => onClose(hint?.id)}>Close</Main></div>
      </motion.div>
    </div>
  )
}
