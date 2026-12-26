import { useRef } from 'react'
import { motion } from 'motion/react'
import type { Flex } from '@/app/useFlex'
import { answerText, stepName } from '@/engine/view'
import { exerciseOf, plan, rungOf } from '@/engine/plan'
import { fit, put, useGeo } from '@/look/geo'
import { Broken, Door, Line, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { Pic } from '@/look/Her'
import { placeOnPage, takeOff } from '@/look/Hero'
import { asFirst } from '@/look/hang'
import { Week } from '@/look/Week'
import { SETTLE } from '@/look/ease'
import { dayName } from '@/lib/day'
import { onceLine } from '@/engine/session'
import { coverOf } from './Today'

/* The line stays where the last second left it: above it is today, below it tomorrow. The mark of today joins the week, and whoever
   reached a new picture sees the old one and the new one side by side. */

export function Done({ flex, onClose }: { flex: Flex; onClose: (read?: string) => void }) {
  const g = useGeo(true), k = g.k, me = useRef<HTMLDivElement>(null), { ended, state, now, today } = flex
  if (!ended) return null
  const ex = coverOf(ended.next, plan({ ...state, bed: undefined }, now).items) ?? exerciseOf(state, ended.next.hero), mirror = asFirst(ex)
  // one answer is told: the yes that brought a new picture, else any yes
  const { answers, before } = ended, up = (t: string) => rungOf(state, t) > rungOf(before, t), answer = answers.find((a) => a.yes && up(a.q.track)) ?? answers.find((a) => a.yes) ?? answers[0]
  const said = answer && answerText(before, state, answer.q, answer.yes), track = answer?.q.track, moved = !!track && up(track)
  const hint = said ? undefined : onceLine(state)
  const note = said ?? hint?.say, undo = !!answer?.yes, right = g.land ? g.W - g.spine + 58 : g.m, t = note ? fit(note, { width: g.W - g.m - right - (undo ? 64 * k : 0), size: g.tx, lines: 2 }) : undefined
  const y = g.zero, note1 = t ? y - 14 * k - t.lines.length * t.size * 1.2 : y, w = g.small ? 128 : 150 * k, b2 = y + (g.small ? 28 : 44 * k) + g.how * 1.9
  const p = g.land ? put(ex.id, { x: g.spine - 40, w: 210 * k, bottom: y + 10, h: y - g.st - 20, of: 'mat', align: 'left', mirror }) : put(ex.id, { x: g.m, w, bottom: b2 + 8 * k, h: 90 * k, of: 'mat', align: 'left', mirror })
  // upright: the heading at the top, the week under it, then room for the two pictures
  const head = g.land ? note1 - g.lg * 1.14 + (t ? g.lg * 0.08 : 0) : g.st + 8 - g.lg * 0.15, week = g.st + 8 + g.lg * 0.95 + (g.small ? 10 : 20 * k)
  const from = week + 24 + (g.small ? 8 : 22 * k), to = note1 - (g.small ? 6 : 16 * k), room = to - from
  const old = moved ? exerciseOf(before, track) : undefined, since = moved ? before.tracks[track]?.since : undefined, next = moved ? exerciseOf(state, track) : ex
  const small = 104 * k, few = Math.min(56 * k, room * 0.2)
  return (
    <Page g={g} name="done" floor={g.land ? undefined : y} className="z-10">
      <i className="absolute inset-x-0 h-0.5 bg-ink" style={{ top: y }} />
      <h1 className="cut absolute whitespace-nowrap" style={{ left: g.m, top: head, fontSize: g.lg, lineHeight: 0.97 }}>Done for today</h1>
      {!g.land && <Week g={g} state={state} today={today} top={week} grow />}
      {!g.land && moved && old && room > 170 ? (
        <div role="img" aria-label={`${stepName(track, old)}, now ${stepName(track, next)}`}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.5 }}>
            <Pic p={put(old.id, { x: g.m, w: small, bottom: from + few, h: few, of: 'mat', align: 'left', mirror: asFirst(old) })} dim={0.65} tiny />
            <Line b={from + few - g.sm * 1.45} size={g.sm} left={g.m + small + 16 * k} quiet>{since ? `Since ${dayName(since, today)}` : 'Until today'}</Line>
            <Line b={from + few - g.sm * 0.2} size={g.sm} left={g.m + small + 16 * k} quiet>{stepName(track, old)}</Line>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1.3, ease: SETTLE }}>
            <Pic p={put(next.id, { x: g.m, w: g.W - 2 * g.m, bottom: to - g.md * 1.15, h: to - from - few - g.md * 1.15 - 8 * k, of: 'mat', mirror: asFirst(next) })} />
            <Line b={to - g.md * 0.25} size={fit(stepName(track, next), { width: g.W - 2 * g.m, size: g.md, lines: 1, voice: 'cut' }).size} left={g.m} lh={1} voice="cut">{stepName(track, next)}</Line>
          </motion.div>
        </div>
      ) : !g.land && room > 120 && (
        <motion.p className="cut absolute whitespace-nowrap" style={{ left: g.m, top: from + Math.max(0, room * 0.5 - g.xl * 0.62), fontSize: g.xl, lineHeight: 1 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }}>
          {ended.minutes}<span className="plain text-quiet" style={{ fontSize: g.how, marginLeft: 12 * k }}>{ended.minutes > 1 ? 'minutes' : 'minute'}</span>
        </motion.p>
      )}
      {t && <p className="absolute whitespace-nowrap" style={{ left: g.m, top: note1, fontSize: t.size, lineHeight: 1.2 }}><Broken lines={t.lines} /></p>}
      {undo && t && <div className="absolute" style={{ right, top: note1 + (t.lines.length - 1) * t.size * 1.2 + (t.size * 1.2 - 44) / 2, fontSize: g.sm }}><Word data-do="takeback" onClick={() => flex.takeBack(answer.q.track)}>Undo</Word></div>}
      <div ref={me}><Pic p={p} dim={0.8} /></div>
      <Line b={g.land ? y - 12 * k - g.how * 1.16 : b2 - g.how * 1.16} size={g.how} left={g.land ? g.spine - 40 + 226 * k : g.m + w + 20 * k} lh={1.16} quiet><Broken lines={['Tomorrow', ended.next.title]} /></Line>
      <Door g={g} label="Back" quiet onClick={() => { takeOff(placeOnPage(me.current?.querySelector('img'), ex.id, mirror)); onClose(hint?.id) }} />
    </Page>
  )
}
