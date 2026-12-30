import { useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { depthName, markName, MARKS, place, settled, type Depth } from '@/engine/depth'
import { dateName, daysBetween } from '@/lib/day'
import { capital } from '@/app/words'
import { SOFT } from './ease'

/* A split, sinking. The floor is the one bright line, the marks above it are one's own forearm, hand and fist, and what lies below it is past flat. */

const LEFT = 70, RIGHT = 10
/** So many days at least from edge to edge: the first two evenings are no steep fall. */
const SPAN = 28

type P = [number, number]
/** A soft line through all points that never swings past one of them. */
function soft(p: P[]): string {
  if (p.length < 2) return ''
  const d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0] || 1))
  const m = p.map((_, i) => (i === 0 ? d[0] : i === p.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])))
  const n = (x: number) => x.toFixed(1)
  return p.slice(1).reduce((s, q, i) => { const h = (q[0] - p[i][0]) / 3; return `${s}C${n(p[i][0] + h)} ${n(p[i][1] + m[i] * h)} ${n(q[0] - h)} ${n(q[1] - m[i + 1] * h)} ${n(q[0])} ${n(q[1])}` }, `M${n(p[0][0])} ${n(p[0][1])}`)
}

/** `drop`: the last reading has just been made, and falls to its place. `reach`: from the mouth to the pelvis. A day with turned hips is an empty ring: the line goes on without it. */
export function DepthLine({ all, today, w, h, drop, reach, onSee }: { all: Depth[]; today: string; w: number; h: number; drop?: boolean; reach?: boolean; /** a finger lies on one of the days */ onSee?: (x?: Depth) => void }) {
  const id = useId(), box = useRef<SVGSVGElement>(null), [seen, setSeen] = useState<number>()
  const line = settled(all), first = all[0].d, span = Math.max(daysBetween(first, all.at(-1)!.d), SPAN)
  const at = all.map((x) => place(x.cm)), low = Math.max(...at)
  // from a little above the highest reading to a little below the floor, or below the deepest one
  const from = Math.max(Math.min(...at) - 0.35, 0), to = Math.max(5.45, low + 0.7), y = (cm: number) => 8 + ((place(cm) - from) / (to - from)) * (h - 16), x = (d: string) => LEFT + (daysBetween(first, d) / span) * (w - LEFT - RIGHT)
  const dots = all.map((v): P => [x(v.d), y(v.cm)]), path = line.map((v): P => [x(v.d), y(v.cm)]), end = path.at(-1), marks = MARKS.filter(([, name], i) => name && i >= from && i <= to)
  const see = (e: PointerEvent) => {
    if (!onSee) return
    const px = e.clientX - box.current!.getBoundingClientRect().left, i = dots.reduce((b, p, k) => (Math.abs(p[0] - px) < Math.abs(dots[b][0] - px) ? k : b), 0)
    setSeen(i); onSee(all[i])
  }
  const leave = () => { setSeen(undefined); onSee?.() }
  return (
    <svg ref={box} width={w} height={h} role="img" aria-label={`${capital(depthName((line.at(-1) ?? all.at(-1)!).cm, reach))}. ${all.length > 1 ? `On ${dateName(first, today)}: ${depthName(all[0].cm, reach)}.` : ''}`} className="touch-pan-y overflow-visible select-none" data-depth={all.length}
      onPointerDown={see} onPointerMove={(e) => { if (seen !== undefined || e.pointerType === 'mouse') see(e) }} onPointerUp={leave} onPointerLeave={leave} onPointerCancel={leave}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={LEFT} x2={Math.max(end?.[0] ?? 0, LEFT + 1)} y1="0" y2="0"><stop stopColor="var(--focus)" stopOpacity=".35" /><stop offset="1" stopColor="var(--focus)" /></linearGradient></defs>
      {marks.map(([cm, name]) => <g key={cm}>
        <line x1={LEFT} x2={w} y1={y(cm)} y2={y(cm)} stroke="var(--ink)" strokeOpacity={cm ? 0.12 : 0.6} strokeWidth={cm ? 1 : 1.5} />
        <text x="0" y={y(cm) + 4.5} fontSize="13" fontWeight={cm ? 400 : 600} fill={cm ? 'var(--muted)' : 'var(--ink)'}>{markName(name, reach)}</text>
      </g>)}
      {path.length > 1 && <motion.path d={soft(path)} fill="none" stroke={`url(#${id})`} strokeWidth="3" strokeLinecap="round" initial={{ pathLength: drop ? 0.6 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: drop ? 0.7 : 1.1, ease: SOFT, delay: 0.1 }} />}
      {dots.map((p, i) => all[i].turned ? <circle key={i} data-turned cx={p[0]} cy={p[1]} r={seen === i ? 5.5 : 4} fill="var(--surface)" stroke="var(--ink)" strokeOpacity={seen === i ? 1 : 0.6} strokeWidth="1.5" />
        : all.length > 2 && <circle key={i} cx={p[0]} cy={p[1]} r={seen === i ? 5 : 1.75} fill="var(--ink)" fillOpacity={seen === i ? 1 : all.length > 30 ? 0.22 : 0.4} />)}
      {seen !== undefined && <line x1={dots[seen][0]} x2={dots[seen][0]} y1="0" y2={h} stroke="var(--ink)" strokeOpacity=".3" />}
      {end && <motion.g key={path.length} initial={drop ? { y: 8 - end[1], opacity: 0 } : { opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: drop ? 0.8 : 0.3, ease: SOFT, delay: drop ? 0.05 : 0.9 }}>
        <circle cx={end[0]} cy={end[1]} r="13" fill="var(--focus)" fillOpacity=".18" /><circle cx={end[0]} cy={end[1]} r="6" fill="var(--focus)" />
      </motion.g>}
    </svg>
  )
}

/** As wide as there is room. */
export function Wide({ children }: { children: (w: number) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0)
  useLayoutEffect(() => { const see = () => setW(box.current!.offsetWidth); see(); const o = new ResizeObserver(see); o.observe(box.current!); return () => o.disconnect() }, [])
  return <div ref={box}>{w > 0 && children(w)}</div>
}

/** On the page of a goal: where one stands in words, where one began, and the way between. */
export function DepthCard({ all, today, reach }: { all: Depth[]; today: string; reach?: boolean }) {
  const [seen, setSeen] = useState<Depth>(), now = settled(all).at(-1) ?? all.at(-1)!, weeks = Math.round(daysBetween(all[0].d, today) / 7)
  return (
    <section className="card mt-5 p-5!" data-card={reach ? 'reach' : 'depth'}>
      <p className="t-label text-muted">{reach ? 'Mouth to pelvis, sitting' : 'How low you get'}</p>
      <p className="t-section mt-[2px]">{capital(depthName((seen ?? now).cm, reach))}</p>
      <p className="t-label tn mb-4 text-muted">{seen ? `${dateName(seen.d, today)}${seen.turned ? ', hips turned' : ''}` : all.length < 2 || weeks < 1 ? 'Now' : `${weeks} ${weeks > 1 ? 'weeks' : 'week'} ago: ${depthName(all[0].cm, reach)}`}</p>
      <Wide>{(w) => <DepthLine all={all} today={today} w={w} h={196} reach={reach} onSee={setSeen} />}</Wide>
    </section>
  )
}
