import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Hurt, Part, Spot } from '@/engine/types'
import { fit, put, type Geo, useGeo, on } from '@/look/geo'
import { Pic } from '@/look/Her'
import { Broken, Door, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { tie, tieAbove, Thread, type TieSpec } from '@/look/Tie'
import { fresh } from '@/look/ease'
import { PARTS } from '@/engine/hurt'
import { dayKey, dayName } from '@/lib/day'

/* Where does it hurt? One points at the body, not at a list. Then one more question, because something sudden needs longer. */

/** Places on the standing body, and to which side their word goes. */
const SPOTS: { id: Spot; say: string[]; at: [number, number]; dir: 'left' | 'right' | 'up' }[] = [
  { id: 'neck', say: ['Neck'], at: [0.5, 0.147], dir: 'right' },
  { id: 'shoulder', say: ['Shoulder'], at: [0.548, 0.216], dir: 'right' },
  { id: 'back', say: ['Low back'], at: [0.541, 0.346], dir: 'right' },
  { id: 'sitbone', say: ['High up', 'under the butt'], at: [0.576, 0.513], dir: 'right' },
  { id: 'foot', say: ['Foot'], at: [0.688, 0.85], dir: 'right' },
  { id: 'wrist', say: ['Wrist'], at: [0.378, 0.336], dir: 'up' },
  { id: 'hip', say: ['Front of the hip'], at: [0.436, 0.447], dir: 'left' },
  { id: 'groin', say: ['Inner thigh'], at: [0.463, 0.54], dir: 'left' },
  { id: 'knee', say: ['Knee'], at: [0.363, 0.604], dir: 'left' },
]

interface Props {
  onBack: () => void
  onPick: (spot: Spot, sudden: boolean) => void
  /** on the first screen: what is known already, and what else can be said */
  hurt?: Hurt[]
  sore?: boolean
  soreAt?: Part[]
  onSore?: (yes: boolean, where?: Part[]) => void
  onGone?: (spot: Spot) => void
  onUndo?: () => void
  /** one of the pages of the bar: the way back is there, until the second question is asked */
  tabbed?: boolean
  onAsk?: (asks: boolean) => void
}

export function Hurts({ onBack, onPick, hurt: all = [], sore, soreAt = [], onSore, onGone, onUndo, tabbed, onAsk }: Props) {
  const g = useGeo(), k = g.k
  const [spot, setSpot] = useState<Spot>()
  useEffect(() => { onAsk?.(!!spot); return () => onAsk?.(false) }, [spot]) // eslint-disable-line react-hooks/exhaustive-deps
  const [now, setNow] = useState(false)
  const [at, setAt] = useState<Spot>()
  // a place that rests already: a tap on it shows until when
  const hurt = all.find((x) => x.spot === at) ?? all[0], lit = (id: Spot) => (spot ? id === spot : all.some((x) => x.spot === id)), any = !!spot || !!all.length
  const chosen = spot ?? hurt?.spot
  const top = g.st + 8 + g.lg * (g.small ? 1.02 : 2.02), tiny = g.W < 350, bottom = g.H - g.low - (g.small ? (sore && !spot && !all.length ? (tiny ? 140 : 134) : 118) : 158 * k)
  const p = put('body', { x: g.m + 60 * k, w: g.W - 2 * g.m - 120 * k, bottom, h: bottom - top })
  const ties = useMemo(() => SPOTS.map((s) => { const o = spec(g, on(p, s.at), s); return { s, t: s.dir === 'up' ? tieAbove(g, p, o, false, top) : tie(g, o) } }), [g, p.s, p.L, p.T]) // eslint-disable-line react-hooks/exhaustive-deps

  const said = spot ? { text: 'Did it come suddenly, or with a pop?', acts: [['No', 'slow', () => pick(false)], ['Yes', 'sudden', () => pick(true)]] as const }
    : hurt ? { text: `${nameOf(hurt.spot)}: rests until ${dayName(hurt.until, dayKey())}.`, acts: [['It is gone', 'gone', () => onGone!(hurt.spot)], ...(now ? [['Undo', 'undo', () => { setNow(false); onUndo!() }] as const] : [])] as const }
      : sore ? { text: soreAt.length ? 'Softer there today.' : tiny ? '' : 'Sore where?', acts: [...PARTS.map((p) => [p.name, `sore-${p.id}`, () => onSore!(true, soreAt.includes(p.id) ? soreAt.filter((x) => x !== p.id) : [...soreAt, p.id])] as const), ['Undo', 'unsore', () => onSore!(false)]] as const }
        : onSore ? { text: '', acts: [["I'm only sore", 'sore', () => onSore(true)]] as const } : undefined
  function pick(sudden: boolean) { const s = spot!; setSpot(undefined); setNow(true); onPick(s, sudden) }
  const t = said?.text ? fit(said.text, { width: g.W - 2 * g.m, size: g.how, lines: 2 }) : undefined

  return (
    <Page g={g} name="hurts" floor={bottom - 42 * k} data-spot={chosen}>
      <Title g={g} lines={g.small ? ['Where?'] : ['Where does', 'it hurt?']} />
      <Pic p={p} />
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden>
        {ties.map(({ s, t: x }) => { const [cx, cy] = on(p, s.at), off = any && !lit(s.id); return <g key={s.id}><Thread d={x.d} quiet={off} /><circle cx={cx} cy={cy} r={3} fill={off ? 'var(--quiet)' : 'var(--ink)'} stroke="var(--page)" strokeOpacity={0.45} /></g> })}
      </svg>
      {ties.map(({ s, t: x }) => (
        <button key={s.id} data-spot={s.id} aria-pressed={lit(s.id)} onClick={() => { if (all.some((x) => x.spot === s.id) && !spot) setAt(s.id); else setSpot(s.id) }}
          className={`press absolute flex min-h-11 min-w-16 flex-col justify-end leading-[1.16] whitespace-nowrap ${s.dir === 'right' ? 'items-end' : ''} ${any && !lit(s.id) ? 'text-quiet' : ''}`}
          style={{ left: x.style.left, right: x.style.right, bottom: g.H - x.box[3] + 3, fontSize: x.size }}>
          {x.lines.map((l) => <span key={l} className="block">{l}</span>)}
        </button>
      ))}
      <AnimatePresence mode="wait" initial={false}>
        {said && (
          <motion.div key={sore && !spot && !hurt ? 'sore' : said.text} className="absolute" style={{ left: g.m, bottom: g.low + 2 }} {...fresh(0.05)} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            {t && <p className="whitespace-nowrap" style={{ fontSize: t.size, lineHeight: 1.16 }}><Broken lines={t.lines} /></p>}
            <div className="flex flex-wrap" style={{ columnGap: (sore && !spot && !hurt ? 22 : 30) * k, width: g.W - 2 * g.m, fontSize: sore && !spot && !hurt ? g.sm : g.tx }}>{said.acts.map(([label, name, f]) => <Word key={name} data-do={name} quiet={name === 'unsore'} on={soreAt.some((x) => name === `sore-${x}`) || undefined} onClick={f}>{label}</Word>)}</div>
          </motion.div>
        )}
      </AnimatePresence>
      {(!tabbed || g.read || !!spot) && <Door g={g} label="Back" onClick={() => (spot ? setSpot(undefined) : onBack())} />}
    </Page>
  )
}

const nameOf = (id: Spot) => SPOTS.find((x) => x.id === id)!.say.join(' ')
const spec = (g: Geo, at: [number, number], s: (typeof SPOTS)[number]): TieSpec => ({ at, say: s.say, dir: s.dir, ...(s.dir === 'up' ? {} : { len: s.dir === 'left' ? at[0] - g.m : g.W - g.m - at[0] }), size: g.sm * 1.06 })
