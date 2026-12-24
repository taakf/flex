import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Hurt, Spot } from '@/engine/types'
import { fit, put, type Geo, useGeo, on } from '@/look/geo'
import { Pic } from '@/look/Her'
import { Broken, Door, Title, Word } from '@/look/bits'
import { Page } from '@/look/Page'
import { tie, tieAbove, Thread, type TieSpec } from '@/look/Tie'
import { fresh } from '@/look/ease'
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
  hurt?: Hurt
  sore?: boolean
  onSore?: (yes: boolean) => void
  onGone?: () => void
  onUndo?: () => void
}

export function Hurts({ onBack, onPick, hurt, sore, onSore, onGone, onUndo }: Props) {
  const g = useGeo(), k = g.k
  const [spot, setSpot] = useState<Spot>()
  const [now, setNow] = useState(false)
  const chosen = spot ?? hurt?.spot
  const top = g.st + 8 + g.lg * (g.small ? 1.02 : 2.02), bottom = g.H - g.low - (g.small ? 118 : 158 * k)
  const p = put('body', { x: g.m + 60 * k, w: g.W - 2 * g.m - 120 * k, bottom, h: bottom - top })
  const ties = useMemo(() => SPOTS.map((s) => { const o = spec(g, on(p, s.at), s); return { s, t: s.dir === 'up' ? tieAbove(g, p, o, false, top) : tie(g, o) } }), [g, p.s, p.L, p.T]) // eslint-disable-line react-hooks/exhaustive-deps

  const said = spot ? { text: 'Did it come suddenly, or with a pop?', acts: [['No', 'slow', () => pick(false)], ['Yes', 'sudden', () => pick(true)]] as const }
    : hurt ? { text: `Until ${dayName(hurt.until, dayKey())} without what pulls there.`, acts: [['It is gone', 'gone', onGone!], ...(now ? [['Undo', 'undo', () => { setNow(false); onUndo!() }] as const] : [])] as const }
      : sore ? { text: 'Today everything is softer.', acts: [['Undo', 'unsore', () => onSore!(false)]] as const }
        : onSore ? { text: '', acts: [['Only sore', 'sore', () => onSore(true)]] as const } : undefined
  function pick(sudden: boolean) { const s = spot!; setSpot(undefined); setNow(true); onPick(s, sudden) }
  const t = said?.text ? fit(said.text, { width: g.W - 2 * g.m, size: g.how, lines: 2 }) : undefined

  return (
    <Page g={g} name="hurts" floor={bottom - 42 * k} data-spot={chosen}>
      <Title g={g} lines={g.small ? ['Where?'] : ['Where does', 'it hurt?']} />
      <Pic p={p} />
      <svg className="pointer-events-none absolute inset-0 overflow-visible" width={g.W} height={g.H} aria-hidden>
        {ties.map(({ s, t: x }) => { const [cx, cy] = on(p, s.at), off = !!chosen && chosen !== s.id; return <g key={s.id}><Thread d={x.d} quiet={off} /><circle cx={cx} cy={cy} r={3} fill={off ? 'var(--quiet)' : 'var(--ink)'} stroke="var(--page)" strokeOpacity={0.45} /></g> })}
      </svg>
      {ties.map(({ s, t: x }) => (
        <button key={s.id} data-spot={s.id} aria-pressed={chosen === s.id} onClick={() => setSpot(s.id)}
          className={`press absolute flex min-h-11 min-w-16 flex-col justify-end leading-[1.16] whitespace-nowrap ${s.dir === 'right' ? 'items-end' : ''} ${chosen && chosen !== s.id ? 'text-quiet' : ''}`}
          style={{ left: x.style.left, right: x.style.right, bottom: g.H - x.box[3] + 3, fontSize: x.size }}>
          {x.lines.map((l) => <span key={l} className="block">{l}</span>)}
        </button>
      ))}
      <AnimatePresence mode="wait" initial={false}>
        {said && (
          <motion.div key={said.text} className="absolute" style={{ left: g.m, bottom: g.low + 2 }} {...fresh(0.05)} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
            {t && <p className="whitespace-nowrap" style={{ fontSize: t.size, lineHeight: 1.16 }}><Broken lines={t.lines} /></p>}
            <div className="flex" style={{ gap: 30 * k, fontSize: g.tx }}>{said.acts.map(([label, name, f]) => <Word key={name} data-do={name} onClick={f}>{label}</Word>)}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <Door g={g} label="Back" onClick={() => (spot ? setSpot(undefined) : onBack())} />
    </Page>
  )
}

const spec = (g: Geo, at: [number, number], s: (typeof SPOTS)[number]): TieSpec => ({ at, say: s.say, dir: s.dir, ...(s.dir === 'up' ? {} : { len: s.dir === 'left' ? at[0] - g.m : g.W - g.m - at[0] }), size: g.sm * 1.06 })
