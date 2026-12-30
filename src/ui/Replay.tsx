import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { GUIDE } from '@/engine/guide'
import type { Exercise } from '@/engine/types'
import type { Facing } from '@/lib/camera'
import { wakeSound } from '@/lib/sound'
import { Main, Pic, Round } from './bits'
import { fresh, SOFT } from './ease'
import { footOf, frameOf, wordsOf } from './Frame'
import { Close } from './icons'
import { useSize } from './size'

/* The last seconds of the split, seen once: oneself in the frame where she stands otherwise, she beside the words, and what usually goes wrong in this one.
   From the mat nobody has to touch the phone: it goes on by itself. The film is nowhere but here, and gone with this page. */

/** Nothing in it yet: the phone is still finishing it. */
export interface Film { ex: Exercise; side?: 0 | 1; facing: Facing; url?: string }

/** Seconds until it goes on: the film, and a moment to think about it. */
const SEE = 15

export function Replay({ film, onOver }: { film: Film; onOver: () => void }) {
  const s = useSize(), g = GUIDE[film.ex.id], video = useRef<HTMLVideoElement>(null), [left, setLeft] = useState(SEE), [stands, setStands] = useState(false), [seen, setSeen] = useState(false), over = useRef(onOver)
  useEffect(() => { over.current = onOver })
  // with the camera on the back one has to walk to the phone first: then it waits
  const waits = film.facing === 'environment' || stands
  useEffect(() => {
    if (!film.url || waits) return
    const t = setTimeout(() => { if (left > 1) setLeft(left - 1); else over.current() }, 1000)
    return () => clearTimeout(t)
  }, [film.url, waits, left])
  // the app was left: the sound of the phone sleeps now, and only a tap wakes it
  useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') setStands(true) }
    document.addEventListener('visibilitychange', away)
    return () => document.removeEventListener('visibilitychange', away)
  }, [])
  // a phone that saves power plays nothing by itself: then it waits for a tap
  const play = () => { const v = video.current; if (!v) return; v.currentTime = 0; v.play().then(() => setStands(false), () => setStands(true)) }
  return (
    <motion.div className="training absolute inset-0 z-20" data-replay={film.url ? 'plays' : 'comes'} {...fresh(0.05)}>
      {/* cut twice: else some browsers leave out the room where the film would go on */}
      <motion.div className="frame" style={{ ...frameOf(s), clipPath: 'inset(0 round 24px)' }} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: seen ? 1 : 0, scale: 1 }} transition={{ duration: 0.4, ease: SOFT }}>
        {film.url && <video ref={video} src={film.url} autoPlay playsInline muted className="absolute inset-0 size-full object-cover" onLoadedData={() => { setSeen(true); play() }} onError={() => over.current()} />}
      </motion.div>
      <div className="absolute flex items-start gap-4" style={wordsOf(s)}>
        <Pic id={film.ex.id} className="aspect-[4/3] w-[34%] max-w-[150px]" />
        <div className="min-w-0"><h1 className="t-section">You and her</h1>{g && <p className="mt-1 text-pretty text-muted">{MISTAKE} {g.wrong[0].toLowerCase() + g.wrong.slice(1)}</p>}</div>
      </div>
      <div className="absolute grid gap-2" style={footOf(s)}>
        <Main data-do="replay-on" right={waits || !film.url ? undefined : `${left} s`} onClick={() => over.current()}>{waits || !film.url ? 'Go on' : 'Goes on in'}</Main>
        <Main data-do="replay-again" quiet disabled={!film.url} onClick={() => { wakeSound(); setLeft(SEE); play() }}>{stands ? 'Play' : 'Once more'}</Main>
      </div>
      <div className="at-top"><Round label="Close" data-do="replay-shut" className="-ml-[11px]" onClick={() => over.current()}><Close /></Round></div>
    </motion.div>
  )
}
const MISTAKE = 'The usual mistake:'
