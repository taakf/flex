import { useEffect, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from 'cn'
import { ABOVE, BUTTON, GUIDE, SQUARE, TUCK } from '@/engine/guide'
import type { Exercise } from '@/engine/types'
import { PRESSING } from '@/engine/view'
import { her } from '@/stage/women'
import { Pic } from './bits'
import { SOFT } from './ease'
import { Close, Tick } from './icons'
import { Panel } from './Panel'
import { aboveOf, cutFile, cutOf, wrongOf } from './photos'
import { useSize } from './size'
import { warm } from './Stage'
import { comes, Steps, walks } from './Steps'

/* How it is done right, for whoever wants to know: her picture, the steps, what one should feel, and what usually goes wrong. It comes up from below, and is gone with a finger. */

export function How({ ex, side, open, onOpen }: { ex: Exercise; /** which leg is in front: the drawing shows the same one */ side?: 'left' | 'right'; open: boolean; onOpen: (yes: boolean) => void }) {
  const s = useSize(), g = GUIDE[ex.id], moves = walks(ex.id)
  // she who does the steps is made while nothing moves
  useEffect(() => { if (!moves || open) return; const t = setTimeout(() => warm(true), 1200); return () => clearTimeout(t) }, [moves, open])
  if (!g) return null
  const n = g.steps.length, shown = g.steps.includes(BUTTON), rows: [string, ReactNode][] = [['Toes', g.toes], ['Feel', g.feel], ...(ex.press ? [['Press', PRESSING] as [string, string]] : []), ...(wrongOf(ex.id) ? [] : [['Mistake', g.wrong], ['Fix', g.fix]] as [string, string][])], mirror = !!ex.sides && !!side && (side === 'right') !== !!ex.sides.flip
  return (
    <Panel name="how" title={ex.name} about="How to do it right, step by step" open={open} onOpen={onOpen} tall>
      <div data-how={ex.id} className="pb-4">
        <Steps id={ex.id} mirror={mirror} steps={g.steps} below={(x) => (x === BUTTON ? <Hips side={side} /> : x === TUCK ? <Tuck /> : null)} still={!s.land && <Pic id={ex.id} large eager className="h-[190px] rounded-[20px]!" mirror={mirror} />} />
        <Above id={ex.id} name={ex.name} side={side} high={s.H - s.st} />
        {g.square && <motion.section className="card tint mt-6 p-5!" data-square {...comes(n)}>
          <h3 data-line className="t-section">{SQUARE.title}</h3>
          {!shown && <><p data-line className="mt-1 text-pretty">{SQUARE.what}</p><Hips side={side} /></>}
          <p data-line className={cn('text-pretty', shown ? 'mt-1' : 'mt-4')}>{SQUARE.check}</p>
          <p data-line className="mt-2 text-pretty text-muted">{SQUARE.fix}</p>
          <p data-line className="mt-2 text-pretty">{SQUARE.touch}</p>
        </motion.section>}
        <motion.dl className="mt-6" {...comes(n + 1)}>
          {rows.map(([k, x]) => <div key={k} data-line data-row={k} className={cn('grid grid-cols-[82px_1fr]', k === 'Fix' ? '-mt-[7px] pb-[13px]' : 'border-t border-line py-[13px]')}><dt className="text-muted">{k}</dt><dd className="text-pretty">{x}</dd></div>)}
        </motion.dl>
        <Beside id={ex.id} name={ex.name} mirror={mirror} wrong={g.wrong} fix={g.fix} />
      </div>
    </Panel>
  )
}

/** The mistake most people make and how it should be, next to each other: taken by the same camera, so both are shown just as large, and what differs is only what she does. */
function Beside({ id, name, mirror, wrong, fix }: { id: string; name: string; mirror: boolean; wrong: string; fix: string }) {
  const bad = wrongOf(id), good = { src: cutFile(id), cut: cutOf(id) }
  if (!bad) return null
  const l = Math.min(bad.cut[0], good.cut[0]), t = Math.min(bad.cut[1], good.cut[1]), w = Math.max(...[bad, good].map(({ cut }) => cut[0] + cut[2])) - l, h = Math.max(...[bad, good].map(({ cut }) => cut[1] + cut[3])) - t
  return (
    <motion.dl key={her().id} data-pair={id} className="grid grid-cols-2 gap-x-3 border-t border-line pt-[18px]" {...comes(4)}>
      {([[bad, 'Mistake', 'Not like this', wrong], [good, 'Fix', 'Like this', fix]] as const).map(([{ src, cut: [x, y, cw, ch] }, k, title, words]) => (
        <div key={k} data-line data-row={k} className="min-w-0">
          <dt className={cn('t-strong flex items-center gap-[7px]', k === 'Mistake' && 'text-muted')}><span className={cn('grid size-[22px] flex-none place-items-center rounded-full text-[13px]', k === 'Fix' ? 'bg-accent text-on-accent' : 'bg-tint')}>{k === 'Fix' ? <Tick /> : <Close />}</span>{title}</dt>
          <dd>
            <span className="mt-[10px] block rounded-[16px] bg-tint p-[10px]" style={k === 'Fix' ? { boxShadow: 'inset 0 0 0 2px var(--accent)' } : undefined}>
              <svg viewBox={`0 0 ${w * 1000} ${h * 1500}`} role="img" aria-label={`${name}, ${title.toLowerCase()}`} className="block max-h-[190px] w-full" style={mirror ? { transform: 'scaleX(-1)' } : undefined}><image href={src} x={(x - l) * 1000} y={(y - t) * 1500} width={cw * 1000} height={ch * 1500} preserveAspectRatio="none" /></svg>
            </span>
            <span className={cn('mt-[10px] block text-pretty', k === 'Mistake' && 'text-muted')}>{words}</span>
          </dd>
        </div>
      ))}
    </motion.dl>
  )
}

/** She from above, with the one line one should look at: the picture behind the sheet shows her from the side. */
const TALL = 214
function Above({ id, name, side, high }: { id: string; name: string; side?: 'left' | 'right'; /** of the sheet: on a small phone she has to be smaller, too */ high: number }) {
  const a = aboveOf(id), see = ABOVE[id]
  if (!a || !see) return null
  const at = ([x, y]: number[]) => [x * 100, y * a.h * 100] as const, [hl, hr, kl, kr, al, ar] = [a.hipL, a.hipR, a.kneeL, a.kneeR, a.ankleL, a.ankleR].map(at)
  /** from one point to the other, and so much further at both ends */
  const line = ([x, y]: readonly [number, number], [u, v]: readonly [number, number], more: number) => { const n = Math.hypot(u - x, v - y), dx = ((u - x) / n) * more, dy = ((v - y) / n) * more; return `M${x - dx} ${y - dy}L${u + dx} ${v + dy}` }
  const lines = see.line === 'hips' ? [line(hl, hr, 9)] : see.line === 'legs' ? [line(al, ar, 0)] : see.line === 'shins' ? [line(kl, al, 2), line(kr, ar, 2)] : []
  return (
    <motion.figure data-above={id} className="mt-7" {...comes(3)}>
      <div className="relative mx-auto" style={{ width: `min(100%, ${Math.round(Math.min(TALL, Math.max(high - TALL, 120)) / a.h)}px)`, aspectRatio: `1 / ${a.h}`, transform: side === 'right' ? 'scaleX(-1)' : undefined }}>
        <img key={her().id} src={a.src} alt={`${name} from above`} className="absolute inset-0 size-full" draggable={false} />
        <svg aria-hidden viewBox={`0 0 100 ${a.h * 100}`} className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
          {lines.map((d, i) => <g key={d}>
            <motion.path d={d} stroke="var(--canvas)" strokeOpacity="0.8" strokeWidth="2" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.55 + i * 0.15, ease: SOFT }} />
            <motion.path d={d} stroke="var(--focus)" strokeWidth="0.900" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.55 + i * 0.15, ease: SOFT }} />
          </g>)}
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-pretty text-muted"><span className="sr-only">From above. </span>{see.say}</figcaption>
    </motion.figure>
  )
}

/** The hips from above, once turned to the side of the back leg and once square: what one cannot see on oneself. */
function Hips({ side = 'left' }: { side?: 'left' | 'right' }) {
  return (
    <figure data-line className="col-span-2 mt-3 mb-1 font-normal">
      <svg viewBox="0 0 330 188" className="block w-full" role="img" aria-label="Hips from above. Turned: the button looks to the side. Square: the button looks straight ahead.">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--focus)" stopOpacity="0.85" /><stop offset="1" stopColor="var(--focus)" stopOpacity="0" /></linearGradient>
          <linearGradient id="beam-off" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--ink)" stopOpacity="0.4" /><stop offset="1" stopColor="var(--ink)" stopOpacity="0" /></linearGradient>
        </defs>
        <Body x={82} flip={side === 'left'} />
        <Body x={248} flip={side === 'left'} good />
        <g fontSize="17" textAnchor="middle"><text x="82" y="182" fill="var(--muted)">Turned</text><text x="248" y="182" fill="var(--ink)" fontWeight="600">Square</text></g>
      </svg>
      <figcaption className="t-cap mt-1 text-center text-muted">From above, {side} leg in front</figcaption>
    </figure>
  )
}

/** A lunge from the side: with a hollow back the hip hardly opens, with a flat one it pulls there. The body tips on its own hip, so one sees what the butt does. */
function Tuck() {
  return (
    <figure data-line className="col-span-2 mt-3 mb-1 font-normal">
      <svg viewBox="-7 0 340 206" className="block w-full" role="img" aria-label="A lunge from the side. Hollow: the low back bends in and nothing pulls. Flat: the butt is tight, the low back is flat, and it pulls at the front of the hip.">
        <defs><radialGradient id="pull"><stop offset="0" stopColor="var(--focus)" stopOpacity="0.95" /><stop offset="0.45" stopColor="var(--focus)" stopOpacity="0.45" /><stop offset="1" stopColor="var(--focus)" stopOpacity="0" /></radialGradient></defs>
        <Lunge x={0} />
        <Lunge x={168} good />
        <g fontSize="17" textAnchor="middle"><text x="80" y="200" fill="var(--muted)">Hollow</text><text x="248" y="200" fill="var(--ink)" fontWeight="600">Flat</text></g>
      </svg>
      <figcaption className="t-cap mt-1 text-center text-muted">From the side. It pulls where the color is.</figcaption>
    </figure>
  )
}

/** One body in the lunge, looking to the right. The line behind her is her back: that is what the two differ in. */
function Lunge({ x, good }: { x: number; good?: boolean }) {
  const back = good ? 'M64 112C62 96 63 70 68 38' : 'M58 104C82 92 80 66 60 38', trunk = good ? 'M76 106C75 88 77 66 80 42' : 'M75 106C93 88 90 66 73 42'
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M4 176H156" stroke="var(--ink)" strokeOpacity="0.14" strokeWidth="1.500" />
      {/* one body, not limbs that lie over each other */}
      <g opacity="0.17" fill="none" stroke="var(--ink)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M76 112L32 164L8 168" strokeWidth="17" />
        <path d="M78 112L124 116L120 166" strokeWidth="17" />
        <path d={trunk} strokeWidth="25" />
        <circle cx={good ? 84 : 66} cy="17" r="11.500" fill="var(--ink)" stroke="none" />
      </g>
      {good && <circle cx="84" cy="122" r="27" fill="url(#pull)" />}
      <motion.path d={back} fill="none" stroke={good ? 'var(--ink)' : 'var(--muted)'} strokeWidth="3.500" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: 1 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: 0.8, delay: 0.45, ease: SOFT, opacity: { duration: 0.1, delay: 0.45 } }} />
    </g>
  )
}

/** One pelvis with its two legs, the right one in front: that one goes up the page, the other one down. The button looks where the hips look. */
function Body({ x, good, flip }: { x: number; good?: boolean; flip?: boolean }) {
  const y = 98, w = 26, turn = good ? 0 : -42, a = (turn * Math.PI) / 180, end = (k: number) => [x + k * w * Math.cos(a), y + k * w * Math.sin(a)] as const, [fx, fy] = end(1), [bx, by] = end(-1)
  return (
    <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <g opacity="0.17" fill="none" stroke="var(--ink)" strokeWidth="19" strokeLinecap="round"><path d={`M${fx} ${fy}L${x + w + 1} 14`} /><path d={`M${bx} ${by}L${x - w - 1} 156`} /></g>
      <motion.g initial={{ rotate: good ? -42 : turn }} whileInView={{ rotate: turn }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: 0.9, delay: 0.5, ease: SOFT }}>
        {/* it turns around the middle of its box: this makes that the middle of the hips */}
        <rect x={x - 100} y={y - 100} width="200" height="200" fill="none" />
        <path d={`M${x - 5} ${y - 10}L${x - 21} ${y - 92}H${x + 21}L${x + 5} ${y - 10}Z`} fill={`url(#${good ? 'beam' : 'beam-off'})`} />
        <rect x={x - 40} y={y - 14} width="80" height="28" rx="14" fill="var(--canvas)" stroke="var(--ink)" strokeOpacity={good ? 0.9 : 0.5} strokeWidth="2" />
        <circle cx={x} cy={y - 7.5} r="4.500" fill={good ? 'var(--focus)' : 'var(--muted)'} />
      </motion.g>
    </g>
  )
}
