import { useRef, useState } from 'react'
import { animate, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import type { Plan } from '@/engine/plan'
import { whatFor } from '@/engine/view'
import type { Exercise, PlayItem } from '@/engine/types'
import { metaOf, pictureOf, small } from '@/stage/figure'
import { Stage } from '@/stage/Stage'
import { fit, put, tall, useGeo, widthOf, type Geo, type Placed } from '@/look/geo'
import { Broken, Door, Line, Title } from '@/look/bits'
import { Page } from '@/look/Page'
import { Detail } from '@/look/Her'
import { asFirst } from '@/look/hang'
import { fresh, TURN } from '@/look/ease'

/* What comes today, in its order. Everybody stands on her own floor and the words stand on the same line. A tap makes one large, and she moves. */

interface Row { key: string; slot: number; ex: Exercise; track: string; items: PlayItem[] }
export function rowsOf(items: PlayItem[]): Row[] {
  const rows: Row[] = []
  for (const i of items) {
    const last = rows.at(-1)
    if (last?.slot === i.slot && last.ex.id === i.ex.id) last.items.push(i)
    else rows.push({ key: `${rows.length} ${i.ex.id}`, slot: i.slot, ex: i.ex, track: i.track, items: [i] })
  }
  return rows
}

/** Two of them look the same but for the toes: there the feet stand for the whole. */
const FEET: Record<string, readonly [number, number, number, number]> = { toesit: [0.54, 0.52, 0.92, 0.78], heelsit: [0.58, 0.55, 0.96, 0.81], kneelpoint: [0.58, 0.7, 0.96, 0.96] }

const time = (s: number) => (s >= 120 && s % 60 === 0 ? `${s / 60} min` : `${s} s`)
export const doseOf = ({ items, ex }: Row): string[] => {
  const sets = items.filter((i) => i.side !== 1).length
  return [`${sets > 1 ? `${sets} × ` : ''}${time(items.at(-1)!.seconds)}`, ...(ex.sides ? ['each side'] : [])]
}

export function List({ plan, onBack }: { plan: Plan; onBack: () => void }) {
  const g = useGeo(), k = g.k, box = useRef<HTMLDivElement>(null)
  // upright the five pages stand in the bar at the bottom; on its side the page scrolls and ends with the way back
  const low = g.read ? g.low : g.tabs
  const [open, setOpen] = useState(-1)
  const rows = rowsOf(plan.items), bed = plan.place === 'bed'
  const top = g.st + g.lg + 14, A = g.H - low - top, rh = Math.min(98 * Math.max(1, k), (A - 8) / Math.max(rows.length, 5)), least = Math.max(rh, 60)
  const text = g.md * 1.2 + g.tx * 2.4 + g.sm * 1.4 + (g.small ? 34 : 46 * k)
  const beside = Math.min(3, Math.max(0, Math.floor((A - text - (g.small ? 180 : 230 * k)) / least))), big = A - beside * least
  const page = tall(g, top + rows.length * least + (open < 0 ? 0 : big - least) + 8 + low)

  const toggle = (i: number) => {
    const to = open === i ? -1 : i, el = box.current
    setOpen(to)
    if (!el || to < 0 || g.read) return
    // the page always rests on the edge of a row
    const above = Math.min(beside, Math.max(0, Math.round((i * least - (open >= 0 && open < i ? 0 : el.scrollTop)) / least)))
    animate(el.scrollTop, Math.max(0, Math.min(rows.length - 1 - beside, i - above)) * least, { duration: 0.46, ease: TURN, onUpdate: (v) => { el.scrollTop = v } })
  }

  return (
    <Page g={page} name="list" floor={page.H - low}>
      <Title g={g} lines={['Exercises']} />
      <Line b={g.st + 8 + g.lg * 0.7} size={g.sm} right={g.m} quiet>{plan.minutes} minutes</Line>
      <div ref={box} className={g.read ? 'absolute inset-x-0' : 'rows absolute inset-x-0'} style={{ top, bottom: g.read ? undefined : low }}>
        {rows.map((r, i) => <One key={r.key} g={g} r={r} bed={bed} open={i === open} h={i === open ? big : least} rh={least} text={text} onClick={() => toggle(i)} />)}
      </div>
      {g.read && <Door g={page} label="Back" onClick={onBack} />}
    </Page>
  )
}

function One({ g, r, bed, open, h, rh, text, onClick }: { g: Geo; r: Row; bed: boolean; open: boolean; h: number; rh: number; text: number; onClick: () => void }) {
  const k = g.k, { ex } = r, id = pictureOf(ex.id, bed), mirror = asFirst(ex), feet = FEET[ex.id]
  const w = 112 * Math.min(k, rh / 78), y = rh - 11, b = y - (rh < 70 * k ? 6.5 : 10) * k, base = h - text
  const p = open ? put(id, { x: 14, w: g.W - 28, bottom: base + 8 * k, h: base - 6, of: 'way', mirror }) : put(id, { x: g.m, w, bottom: rh - 2, h: rh - 8, of: 'mat', mirror })
  const full = put(id, { x: 14, w: g.W - 28, bottom: 0, h: 460 * k, of: 'end', mirror }).s
  const dose = doseOf(r), free = g.W - 2 * g.m - w - 18 * k - Math.max(...dose.map((d) => widthOf(d))) * g.sm - 14 * k - 24
  // two lines of a name stay inside their own row
  const name = fit(ex.name, { width: free, size: g.tx }), tx = name.lines.length > 1 ? Math.min(name.size, (b - 0.5) / 1.8) : name.size, how = fit(ex.how, { width: g.W - 2 * g.m, size: g.tx }), goal = whatFor(ex, r.track)
  const b1 = base + (g.small ? 18 : 26 * k) + g.md * 0.72, b2 = b1 + g.md * 0.42 + g.tx * 1.2, b3 = b2 + how.lines.length * how.size * 1.2 + g.sm * 0.45
  return (
    <motion.button className="relative block w-full overflow-hidden" initial={false} animate={{ height: h }} transition={{ duration: 0.46, ease: TURN }} aria-expanded={open} data-ex={ex.id} data-row onClick={onClick}>
      {open ? <motion.i className="absolute inset-x-0 bottom-0 bg-field" style={{ top: base - 34 * k }} {...fresh(0.2)} /> : <i className="absolute inset-x-0 h-px bg-quiet opacity-20" style={{ top: y }} />}
      {feet && !open ? <Detail id={id} area={feet} x={g.m} bottom={y} h={Math.min(rh - 20, w * 0.7)} mirror={mirror} /> : <Walk p={p} sharp={full} open={open} ex={ex} />}
      {open ? (
        <motion.span className="absolute inset-0 block" {...fresh(0.28)}>
          <Line as="span" b={b1} size={g.md} left={g.m} voice="cut" lh={1.04}>{ex.name}</Line>
          <Line as="span" b={b2} size={how.size} left={g.m}><Broken lines={how.lines} /></Line>
          <Line as="span" b={b3} size={g.sm} left={g.m} quiet>{goal}</Line>
          <Line as="span" b={b3} size={g.sm} right={g.m} quiet>{dose.join(' ')}</Line>
        </motion.span>
      ) : (
        <span className="absolute inset-0 block">
          <Line as="span" b={b - (name.lines.length - 1) * tx * 1.04} size={tx} left={g.m + w + 18 * k} lh={1.04}><Broken lines={name.lines} /></Line>
          <Line as="span" b={b - (dose.length - 1) * g.sm * 1.2} size={g.sm} right={g.m + 24} quiet><Broken lines={dose} /></Line>
          <ChevronDown aria-hidden size={18} strokeWidth={2} className="absolute text-quiet" style={{ right: g.m - 2, top: b - 14 }} />
        </span>
      )}
    </motion.button>
  )
}

/** The small one becomes the large one; there she begins to move. */
function Walk({ p, sharp, open, ex }: { p: Placed; sharp: number; open: boolean; ex: Exercise }) {
  const b = metaOf(p.id)?.box ?? [0, 0, 1, 1], S = 1080 * sharp
  return (
    <motion.span className="her absolute top-0 left-0 block" style={{ width: S, transformOrigin: '0 0' }} initial={false} animate={{ x: p.L, y: p.T, scale: p.s / sharp }} transition={{ duration: 0.46, ease: TURN }}>
      {/* open: the stage brings its own picture, and this one would stand still behind her */}
      {!open && <img src={small(p.id)} alt="" className="absolute" style={{ left: (p.mirror ? 1 - b[0] - b[2] : b[0]) * S, top: b[1] * S, width: b[2] * S, transform: p.mirror ? 'scaleX(-1)' : undefined }} />}
      {open && <span className="absolute inset-0 block"><Stage id={p.id} mirror={p.mirror} mode="show" tempo={ex.tempo} stay={ex.stay} settled label={ex.name} /></span>}
    </motion.span>
  )
}
