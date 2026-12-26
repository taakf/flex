import { motion } from 'motion/react'
import type { Exercise, Need, PlayItem } from '@/engine/types'
import type { Player } from '@/app/usePlayer'
import { fit, put, type Geo, type Placed } from '@/look/geo'
import { goTop } from '@/look/Num'
import { Band, Broken, Line, Word } from '@/look/bits'
import { Pic, Turn } from '@/look/Her'
import { asFirst } from '@/look/hang'
import { metaOf, pictureOf } from '@/stage/figure'

/* Everything stands still at once, she moves up, then the words come. The seconds wait beside "Go on". */

/** Where her mat ends while it waits. */
export const pauseMat = (g: Geo) => (g.land ? goTop(g) - 26 : g.st + 2 + (g.small ? 168 : 238 * g.k))
export function pausedAt(g: Geo, id: string, mirror: boolean, of?: 'side'): Placed {
  const bottom = pauseMat(g)
  return put(id, { of, ...(g.land ? { x: g.spine + 20, w: g.W - g.spine - 40 - g.sr * 0.6 } : { x: g.bx, w: g.bw }), bottom, h: bottom - g.st - 2, mirror })
}

const NONE: Record<Need, string> = { roll: 'No towel here', towel: 'No towel here', towels: 'No towels here', wall: 'No free wall here', bed: 'No bed here', lift: 'No blanket here' }

interface Props {
  g: Geo
  item: PlayItem
  bed: boolean
  /** the picture that stands there now */
  id: string
  sound: boolean
  voice: boolean
  onSound: () => void
  onVoice: () => void
  player: Player
  onHurts: () => void
  onTurn: () => void
}

/** What is still to come: she, small, in every position that is left, all on one floor. Only where there is room for it. */
function Later({ g, from, to, bed, minutes, all }: { g: Geo; from: number; to: number; bed: boolean; minutes: number; all: Exercise[] }) {
  const room = to - from, h = Math.min(room - 46, 66 * g.k), most = 5, gap = 8 * g.k, w = (g.W - 2 * g.m - (most - 1) * gap) / most
  if (h < 34 || !all.length) return null
  const y = to - (room - h - 24) / 2
  return (
    <div role="img" aria-label={`${minutes} minutes left: ${all.map((e) => e.name).join(', ')}`}>
      <Line b={y - h - 8} size={g.sm} left={g.m} quiet>{minutes} {minutes > 1 ? 'minutes' : 'minute'} left</Line>
      <i className="absolute h-px bg-quiet opacity-40" style={{ left: g.m, right: g.m, top: y - 5 * g.k }} />
      {all.slice(0, most).map((e, i) => <Pic key={e.id} p={put(pictureOf(e.id, bed), { x: g.m + i * (w + gap), w, bottom: y, h: h - 4, of: 'mat', mirror: asFirst(e) })} tiny />)}
    </div>
  )
}

export function Paused({ g, item, bed, id, sound, voice, onSound, onVoice, player, onHurts, onTurn }: Props) {
  const { ex } = item, k = g.k, w = g.land ? g.spine - g.m : g.W - 2 * g.m
  const top = g.land ? g.st + 2 : pauseMat(g) + (g.small ? 18 : 32 * k)
  const t = fit(ex.risk ?? ex.how, { width: w, size: g.how, lines: 3 })
  const line = g.small || g.land ? 46 : 52 * k, row = { lineHeight: `${line}px` }
  const grid = top + t.lines.length * t.size * 1.16 + (g.small ? 8 : g.land ? 4 : 18 * k), below = grid + line * ((player.harder ? 4 : 3) + (ex.need ? 1 : 0))
  const act = (name: string, label: string, onClick: () => void) => <button data-do={name} className="press min-w-16 justify-self-start whitespace-nowrap" style={row} onClick={onClick}>{label}</button>
  return (
    <motion.div className="absolute inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
      {/* the whole upper page goes on too: whoever tapped by mistake taps again */}
      <button aria-label="Go on" data-do="resume-page" className="absolute inset-x-0 top-0" style={{ height: g.land ? 0 : top - 8 }} onClick={player.goOn} />
      {metaOf(id)?.b && <Turn x={g.land ? g.spine : 0} y={g.st} w={g.land ? g.W - g.spine : g.W} h={pauseMat(g) - g.st + (g.small || g.land ? 14 : 28 * k)} k={k} right={g.land ? g.sr + 12 : g.m} onClick={onTurn} />}
      <p className="absolute whitespace-nowrap" style={{ left: g.m, top, fontSize: t.size, lineHeight: 1.16 }}><Broken lines={t.lines} /></p>
      <div className="absolute grid grid-cols-2 items-baseline" style={{ left: g.m, width: w, top: grid, fontSize: g.tx }}>
        {act('back', 'One back', player.back)}
        {act('skip', 'Skip', player.skip)}
        {act('easier', 'Easier', player.easier)}
        {player.harder && act('harder', 'Too easy', player.harder)}
        {act('hurts', 'It hurts', onHurts)}
        {act('end', 'Leave', player.leave)}
        <span className="flex" style={{ fontSize: g.sm, gap: (g.W < 390 ? 14 : 18) * k }}>
          <Word data-do="sound" quiet={!sound} onClick={onSound}>{sound ? 'Sound on' : 'Sound off'}</Word>
          <Word data-do="voice" quiet={!voice} onClick={onVoice}>{voice ? 'Voice on' : 'Voice off'}</Word>
        </span>
        {ex.need && <span className="col-span-2">{act('nothere', NONE[ex.need], () => player.notHere(ex.need!))}</span>}
      </div>
      {!g.land && <Later g={g} from={below} to={goTop(g)} bed={bed} minutes={player.minutes} all={player.later} />}
      <Band g={g} y={goTop(g)} label="Go on" name="resume" onClick={player.goOn} />
    </motion.div>
  )
}
