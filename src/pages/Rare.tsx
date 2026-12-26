import { Ellipsis, Share, SquarePlus } from 'lucide-react'
import { motion } from 'motion/react'
import { exerciseOf } from '@/engine/plan'
import type { State } from '@/engine/types'
import { Main, Pill, Round } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Film } from '@/ui/Film'
import { Back } from '@/ui/icons'
import { useSize } from '@/ui/size'
import { useState } from 'react'

/* The three pages that are seen only once or rarely: put it on the home screen, before the very first session, and when a split stands still. */

export function Install({ onHere }: { onHere: () => void }) {
  const s = useSize()
  const steps = [{ text: 'Tap Share', signs: [Ellipsis, Share] }, { text: 'Tap Add to Home Screen', hint: 'Not there? Tap More first.', signs: [SquarePlus] }, { text: 'Tap Add, then open it from there', signs: [] }]
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="install">
      {/* on a small phone the three lines need more room than there is below her */}
      <div className="absolute inset-0" style={s.H < 640 && !s.land ? { transform: 'translateY(-19%)' } : undefined}><Film id="split" /></div>
      <div className="block-low px-6 text-left!">
        <h1 className="t1">Put Flex on your home screen</h1>
        <ol className="mt-4">
          {steps.map((x, i) => (
            <li key={x.text} className="flex items-center gap-[14px] border-t-[0.5px] py-3 first:border-t-0">
              <em className="tn grid size-[26px] flex-none place-items-center rounded-full bg-fill2 text-[14px] leading-none font-[620] not-italic">{i + 1}</em>
              <span className="flex-1">{x.text}{x.hint && <span className="s13 block text-ink2">{x.hint}</span>}</span>
              <span className="flex gap-3">{x.signs.map((I, j) => <I key={j} size={23} strokeWidth={1.7} />)}</span>
            </li>
          ))}
        </ol>
        <Main quiet data-do="here" className="mt-4" onClick={onHere}>Use it here instead</Main>
      </div>
    </div>
  )
}

const FULL = { current: 1 }

/** Before the very first session: what the orange means, when to stop, and whether the phone should speak. The answer starts it. */
export function Intro({ onStart, onBack }: { onStart: (speak: boolean) => void; onBack: () => void }) {
  const s = useSize()
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="intro">
      <Film id="lungereach" lit heat={FULL} />
      <Round label="Back" glass data-do="close" className="absolute" style={{ left: Math.max(s.sl, 20), top: s.st + 1 }} onClick={onBack}><Back /></Round>
      <motion.div className="block-low px-6" {...fresh(0.15)}>
        <h1 className="t1">Orange is where it should pull</h1>
        <p className="mt-3 text-ink2">Strong, but you could smile.</p>
        <p className="text-ink2">Pinching or tingling: stop.</p>
        <p className="mt-8 font-medium">Shall I speak?</p>
        <Main data-do="speak" className="mt-3" onClick={() => onStart(true)}>Yes</Main>
        <Main quiet data-do="silent" className="mt-[10px]" onClick={() => onStart(false)}>No</Main>
      </motion.div>
    </div>
  )
}

type What = NonNullable<NonNullable<State['stall']>['what']>
const WHAT: Record<string, [What, string][]> = {
  front: [['front', 'The hip of my back leg'], ['back', 'The thigh of my front leg'], ['pinch', 'A pinch in the hip'], ['unsure', 'I can’t tell']],
  // bone on bone stops hard; turned a little, the leg gets past it
  middle: [['inner', 'My inner thighs'], ['pinch', 'A pinch or a hard stop'], ['unsure', 'I can’t tell']],
}
const THEN: Record<What, string> = { front: 'One more round there, for four weeks.', back: 'One more round there, for four weeks.', inner: 'One more round there, for four weeks.', pinch: 'Stay a little higher, just before it pinches.', unsure: 'Go on as before.' }
const then = (track: string, w: What) => (track === 'middle' && w === 'pinch' ? 'Stay a little higher, turn your knees up a little.' : THEN[w])

/** A split has stood still for six weeks. What stops it gets one more round for a while. */
export function Stalled({ state, track, onPick, onBack }: { state: State; track: string; onPick: (w: What) => void; onBack: () => void }) {
  const [said, setSaid] = useState<What>(), ex = exerciseOf(state, track)
  return (
    <div className="absolute inset-0 overflow-hidden bg-bg" data-screen="stalled" data-track={track}>
      <Film id={ex.id} label={ex.name} />
      <div className="block-low px-6">
        <h1 className="t1">What stops you?</h1>
        <div className="mt-5 min-h-[212px]">
          {said ? <motion.p className="t3 pt-4 text-balance" {...fresh(0.05)}>{then(track, said)}</motion.p> : <div className="grid gap-2">{(WHAT[track] ?? WHAT.front).map(([w, t]) => <Pill key={w} data-what={w} onClick={() => { setSaid(w); onPick(w) }}>{t}</Pill>)}</div>}
        </div>
        <Main quiet={!said} data-do="back" className="mt-4" onClick={onBack}>{said ? 'Good' : 'Not now'}</Main>
      </div>
    </div>
  )
}
