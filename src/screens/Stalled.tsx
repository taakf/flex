import { useState } from 'react'
import { exerciseOf } from '@/engine/plan'
import type { State } from '@/engine/types'
import { put, useGeo } from '@/look/geo'
import { Door, Line, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { asFirst } from '@/look/hang'
import { fresh } from '@/look/ease'
import { motion } from 'motion/react'

/* A split has stood still for six weeks. What stops it gets one more set for a while. */

type What = NonNullable<NonNullable<State['stall']>['what']>
const WHAT: Record<string, [What, string][]> = {
  front: [['front', 'The hip of my back leg'], ['back', 'The thigh of my front leg'], ['pinch', 'A pinch in the hip'], ['unsure', 'I can’t tell']],
  // bone on bone stops hard; turned a little, the leg gets past it
  middle: [['inner', 'My inner thighs'], ['pinch', 'A pinch or a hard stop'], ['unsure', 'I can’t tell']],
}
const THEN: Record<What, string> = { front: 'One more set there, for four weeks.', back: 'One more set there, for four weeks.', inner: 'One more set there, for four weeks.', pinch: 'Stay a little higher, just before it pinches.', unsure: 'Go on as before.' }
const then = (track: string, w: What) => (track === 'middle' && w === 'pinch' ? 'Stay a little higher, turn your knees up a little.' : THEN[w])

export function Stalled({ state, track, onPick, onBack }: { state: State; track: string; onPick: (w: What) => void; onBack: () => void }) {
  const g = useGeo(), k = g.k, [said, setSaid] = useState<What>(), ex = exerciseOf(state, track), list = WHAT[track] ?? WHAT.front
  const mat = g.st + g.lg * 1.95 + (g.small ? 170 : 236 * k), top = mat + (g.small ? 4 : 18 * k)
  return (
    <Page g={g} name="stalled" floor={mat - 42 * k} hero={put(ex.id, { x: 14, w: g.W - 28, bottom: mat, h: mat - g.st - g.lg * 1.95 - 8, of: 'end', mirror: asFirst(ex) })} data-track={track}>
      <Title g={g} lines={['What', 'stops you?']} />
      {said ? <motion.div {...fresh(0.05)}><Line b={top + g.how * 1.4} size={g.how} left={g.m} right={g.m} className="text-left whitespace-normal" lh={1.16}>{then(track, said)}</Line></motion.div>
        : <div className="absolute flex flex-col items-start" style={{ left: g.m, top, fontSize: g.how }}>{list.map(([w, t]) => <Word key={w} data-what={w} onClick={() => { setSaid(w); onPick(w) }}>{t}</Word>)}</div>}
      <Door g={g} label="Back" onClick={onBack} />
    </Page>
  )
}
