import { useRef } from 'react'
import type { Flex } from '@/app/useFlex'
import { answerText } from '@/engine/view'
import { exerciseOf, plan } from '@/engine/plan'
import { fit, put, useGeo } from '@/look/geo'
import { Broken, Door, Line, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { Pic } from '@/look/Her'
import { placeOnPage, takeOff } from '@/look/Hero'
import { asFirst } from '@/look/hang'
import { bedLine } from '@/engine/session'
import { coverOf } from './Today'

/* Everything has sunk to the floor. The line stays where the last second left it: above it is today, below it tomorrow. */

export function Done({ flex, onClose }: { flex: Flex; onClose: () => void }) {
  const g = useGeo(true), k = g.k, me = useRef<HTMLDivElement>(null), { ended, state, now } = flex
  if (!ended) return null
  const ex = coverOf(ended.next, plan({ ...state, bed: undefined }, now).items) ?? exerciseOf(state, ended.next.hero), mirror = asFirst(ex)
  const said = ended.answer && ended.before ? answerText(ended.before, state, ended.answer.q, ended.answer.yes) : undefined
  const hint = !said && bedLine(state) ? 'The floor builds the split, the bed keeps it.' : undefined
  const note = said ?? hint, undo = !!ended.answer?.yes, right = g.land ? g.W - g.spine + 58 : g.m, t = note ? fit(note, { width: g.W - g.m - right - (undo ? 64 * k : 0), size: g.tx, lines: 2 }) : undefined
  const y = g.zero, note1 = t ? y - 14 * k - t.lines.length * t.size * 1.2 : y, head = note1 - g.lg * (g.land ? 1.14 : 2.16) + (t ? g.lg * 0.08 : 0), w = g.small ? 128 : 150 * k, b2 = y + (g.small ? 28 : 44 * k) + g.how * 1.9
  const p = g.land ? put(ex.id, { x: g.spine - 40, w: 210 * k, bottom: y + 10, h: y - g.st - 20, of: 'mat', align: 'left', mirror }) : put(ex.id, { x: g.m, w, bottom: b2 + 8 * k, h: 90 * k, of: 'mat', align: 'left', mirror })
  return (
    <Page g={g} name="done" className="z-10">
      <i className="absolute inset-x-0 h-0.5 bg-ink" style={{ top: y }} />
      <h1 className="cut absolute whitespace-nowrap text-quiet" style={{ left: g.m, top: head, fontSize: g.lg, lineHeight: 0.97 }}>Done{g.land ? ' ' : <br />}for today</h1>
      {t && <p className="absolute whitespace-nowrap" style={{ left: g.m, top: note1, fontSize: t.size, lineHeight: 1.2 }}><Broken lines={t.lines} /></p>}
      {undo && t && <div className="absolute" style={{ right, top: note1 + (t.lines.length - 1) * t.size * 1.2 + (t.size * 1.2 - 44) / 2, fontSize: g.sm }}><Word data-do="takeback" onClick={flex.takeBack}>Undo</Word></div>}
      <div ref={me}><Pic p={p} dim={0.8} /></div>
      <Line b={g.land ? y - 12 * k - g.how * 1.16 : b2 - g.how * 1.16} size={g.how} left={g.land ? g.spine - 40 + 226 * k : g.m + w + 20 * k} lh={1.16} quiet><Broken lines={['Tomorrow', ended.next.title]} /></Line>
      <Door g={g} label="Back" quiet onClick={() => { takeOff(placeOnPage(me.current?.querySelector('img'), ex.id, mirror)); onClose() }} />
    </Page>
  )
}
