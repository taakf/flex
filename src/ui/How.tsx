import { useLayoutEffect, useState } from 'react'
import { motion } from 'motion/react'
import { ABOVE, BUTTON, GUIDE, SQUARE, TUCK } from '@/engine/guide'
import type { Exercise } from '@/engine/types'
import { PRESSING } from '@/engine/view'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Round } from './bits'
import { SOFT } from './ease'
import { Close } from './icons'
import { aboveOf } from './photos'
import { useSize } from './size'
import { cn } from 'cn'

/* How it is done right, for whoever wants to know. It comes up from below and ends at her floor, so that one reads a step and looks at her;
   on its side it lies over the words. Down with a finger, and it is gone. */

const comes = (n: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.42, delay: 0.12 + n * 0.05, ease: SOFT } })

export function How({ ex, side, open, onOpen }: { ex: Exercise; /** which leg is in front: the drawing shows the same one */ side?: 'left' | 'right'; open: boolean; onOpen: (yes: boolean) => void }) {
  const s = useSize(), g = GUIDE[ex.id], [box, setBox] = useState<HTMLDivElement | null>(null), [cut, setCut] = useState(0)
  // the lower edge always goes through a line: so one sees that there is more, without a word about it
  useLayoutEffect(() => {
    if (!box) return
    const top = box.getBoundingClientRect().top - box.scrollTop, h = box.clientHeight + cut, rows = [...box.querySelectorAll('[data-line]')].map((e) => e.getBoundingClientRect()).map((r) => [r.top - top, r.bottom - top])
    const through = box.scrollHeight <= h + 4 || rows.some(([a, z]) => a + 26 <= h && z - 14 >= h), last = rows.filter(([a]) => a + 34 <= h).at(-1)
    setCut(through || !last ? 0 : h - last[0] - 34)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measured once for each size and stretch, not again after its own change
  }, [box, s, ex.id])
  if (!g) return null
  // her floor stays in sight above it
  const high = s.land ? s.H - s.st - 16 : Math.max(s.H - s.by + 6, 330), n = g.steps.length, shown = g.steps.includes(BUTTON)
  return (
    <Drawer open={open} onOpenChange={onOpen}>
      <DrawerContent data-page="how" data-how={ex.id} className="[--drawer-bleed-background:transparent] [--drawer-content-max-height:none]! [--drawer-inset:8px] sheet rounded-[47px]! border-0! after:hidden" style={{ maxHeight: high - cut, ...(s.land ? { left: s.bx, right: 'auto', width: Math.max(s.bw, 320) } : {}) }}>
        <i aria-hidden className="mx-auto mt-[9px] block h-[5px] w-9 flex-none rounded-full bg-fill2" />
        <div className="flex flex-none items-center justify-between gap-3 px-6 pt-[10px] pb-2">
          <DrawerTitle render={<h2 />} className="min-w-0 text-balance" style={{ fontSize: 28, lineHeight: '34px', fontWeight: 700, letterSpacing: '-0.018em' }}>{ex.name}</DrawerTitle>
          <Round label="Close" data-do="how-shut" onClick={() => onOpen(false)}><Close /></Round>
        </div>
        <DrawerDescription className="sr-only">How to do it right, step by step</DrawerDescription>
        <div ref={setBox} className="soft min-h-0 overflow-y-auto overscroll-contain px-6 pt-2 pb-9 text-[17px] leading-[23px] [scrollbar-width:none]">
          <Above id={ex.id} name={ex.name} side={side} high={high} />
          <ol className="grid gap-[14px]">
            {g.steps.map((x, i) => <motion.li key={x} data-line className="grid grid-cols-[30px_1fr] text-[20px] leading-[26px] font-medium text-pretty" {...comes(i)}><span aria-hidden className="tn text-ink3">{i + 1}</span><span>{x}</span>{x === BUTTON && <Hips side={side} />}{x === TUCK && <Tuck />}</motion.li>)}
          </ol>
          {g.square && <motion.section className="mt-8" data-square {...comes(n)}>
            <h3 data-line className="t22">{SQUARE.title}</h3>
            {!shown && <><p data-line className="mt-1 text-pretty">{SQUARE.what}</p><Hips side={side} /></>}
            <p data-line className={cn('text-pretty', shown ? 'mt-1' : 'mt-4')}>{SQUARE.check}</p>
            <p data-line className="mt-2 text-pretty text-ink2">{SQUARE.fix}</p>
            <p data-line className="mt-2 text-pretty">{SQUARE.touch}</p>
          </motion.section>}
          <motion.dl className="mt-7" {...comes(n + 1)}>
            {([['Toes', g.toes], ['Feel', g.feel], ...(ex.press ? [['Press', PRESSING]] : []), ['Mistake', g.wrong], ['Fix', g.fix]] as [string, string][]).map(([k, x]) => <div key={k} data-line data-row={k} className={cn('grid grid-cols-[82px_1fr]', k === 'Fix' ? '-mt-[7px] pb-[13px]' : 'border-t-[0.5px] border-line py-[13px]')}><dt className="text-ink2">{k}</dt><dd className="text-pretty">{x}</dd></div>)}
          </motion.dl>
        </div>
      </DrawerContent>
    </Drawer>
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
    <motion.figure data-above={id} className="mb-6" {...comes(0)}>
      <div className="relative mx-auto" style={{ width: `min(100%, ${Math.round(Math.min(TALL, Math.max(high - TALL, 120)) / a.h)}px)`, aspectRatio: `1 / ${a.h}`, transform: side === 'right' ? 'scaleX(-1)' : undefined }}>
        <img src={a.src} alt={`${name} from above`} className="absolute inset-0 size-full" draggable={false} />
        <svg aria-hidden viewBox={`0 0 100 ${a.h * 100}`} className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round">
          {lines.map((d, i) => <g key={d}>
            <motion.path d={d} stroke="#000" strokeOpacity="0.45" strokeWidth="1.700" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.55 + i * 0.15, ease: SOFT }} />
            <motion.path d={d} stroke="var(--ink)" strokeWidth="0.650" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.55 + i * 0.15, ease: SOFT }} />
          </g>)}
        </svg>
      </div>
      <figcaption className="mt-3 text-center text-pretty text-ink2"><span className="sr-only">From above. </span>{see.say}</figcaption>
    </motion.figure>
  )
}

/** The hips from above, once turned to the side of the back leg and once square: what one cannot see on oneself. */
function Hips({ side = 'left' }: { side?: 'left' | 'right' }) {
  return (
    <figure data-line className="col-span-2 mt-3 mb-1 font-normal">
      <svg viewBox="0 0 330 188" className="block w-full" role="img" aria-label="Hips from above. Turned: the button looks to the side. Square: the button looks straight ahead.">
        <defs>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--acc)" stopOpacity="0.85" /><stop offset="1" stopColor="var(--acc)" stopOpacity="0" /></linearGradient>
          <linearGradient id="beam-off" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--ink)" stopOpacity="0.4" /><stop offset="1" stopColor="var(--ink)" stopOpacity="0" /></linearGradient>
        </defs>
        <Body x={82} flip={side === 'left'} />
        <Body x={248} flip={side === 'left'} good />
        <g fontSize="17" textAnchor="middle"><text x="82" y="182" fill="var(--ink2)">Turned</text><text x="248" y="182" fill="var(--ink)" fontWeight="600">Square</text></g>
      </svg>
      <figcaption className="s13 mt-1 text-center text-ink2">From above, {side} leg in front</figcaption>
    </figure>
  )
}

/** A lunge from the side: with a hollow back the hip hardly opens, with a flat one it pulls there. The body tips on its own hip, so one sees what the butt does. */
function Tuck() {
  return (
    <figure data-line className="col-span-2 mt-3 mb-1 font-normal">
      <svg viewBox="0 0 330 206" className="block w-full" role="img" aria-label="A lunge from the side. Hollow: the low back bends in and nothing pulls. Flat: the butt is tight, the low back is flat, and it pulls at the front of the hip.">
        <defs><radialGradient id="pull"><stop offset="0" stopColor="var(--acc)" stopOpacity="0.95" /><stop offset="0.45" stopColor="var(--acc)" stopOpacity="0.45" /><stop offset="1" stopColor="var(--acc)" stopOpacity="0" /></radialGradient></defs>
        <Lunge x={0} />
        <Lunge x={168} good />
        <g fontSize="17" textAnchor="middle"><text x="80" y="200" fill="var(--ink2)">Hollow</text><text x="248" y="200" fill="var(--ink)" fontWeight="600">Flat</text></g>
      </svg>
      <figcaption className="s13 mt-1 text-center text-ink2">From the side. It pulls where the light is.</figcaption>
    </figure>
  )
}

/** One body in the lunge, looking to the right. The line behind her is her back: that is what the two differ in. */
function Lunge({ x, good }: { x: number; good?: boolean }) {
  const back = good ? 'M64 112C62 96 63 70 68 38' : 'M58 104C82 92 80 66 60 38', trunk = good ? 'M76 106C75 88 77 66 80 42' : 'M75 106C93 88 90 66 73 42'
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M4 176H156" stroke="var(--ink)" strokeOpacity="0.14" strokeWidth="1.500" />
      <g fill="none" stroke="var(--ink)" strokeOpacity="0.17" strokeLinecap="round" strokeLinejoin="round">
        <path d="M76 112L32 164L8 168" strokeWidth="17" />
        <path d="M78 112L124 116L120 166" strokeWidth="17" />
        <path d={trunk} strokeWidth="25" />
      </g>
      <circle cx={good ? 84 : 66} cy="17" r="11.500" fill="var(--ink)" fillOpacity="0.17" />
      {good && <circle cx="84" cy="122" r="27" fill="url(#pull)" />}
      <motion.path d={back} fill="none" stroke={good ? 'var(--ink)' : 'var(--ink3)'} strokeWidth="3.500" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: 0.8, delay: 0.45, ease: SOFT }} />
    </g>
  )
}

/** One pelvis with its two legs, the right one in front: that one goes up the page, the other one down. The button looks where the hips look. */
function Body({ x, good, flip }: { x: number; good?: boolean; flip?: boolean }) {
  const y = 98, w = 26, turn = good ? 0 : -42, a = (turn * Math.PI) / 180, end = (k: number) => [x + k * w * Math.cos(a), y + k * w * Math.sin(a)] as const, [fx, fy] = end(1), [bx, by] = end(-1)
  return (
    <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <g fill="none" stroke="var(--ink)" strokeOpacity="0.17" strokeWidth="19" strokeLinecap="round"><path d={`M${fx} ${fy}L${x + w + 1} 14`} /><path d={`M${bx} ${by}L${x - w - 1} 156`} /></g>
      <motion.g initial={{ rotate: good ? -42 : turn }} whileInView={{ rotate: turn }} viewport={{ once: true, amount: 0.45 }} transition={{ duration: 0.9, delay: 0.5, ease: SOFT }}>
        {/* it turns around the middle of its box: this makes that the middle of the hips */}
        <rect x={x - 100} y={y - 100} width="200" height="200" fill="none" />
        <path d={`M${x - 5} ${y - 10}L${x - 21} ${y - 92}H${x + 21}L${x + 5} ${y - 10}Z`} fill={`url(#${good ? 'beam' : 'beam-off'})`} />
        <rect x={x - 40} y={y - 14} width="80" height="28" rx="14" fill="var(--sheet)" stroke="var(--ink)" strokeOpacity={good ? 0.9 : 0.5} strokeWidth="2" />
        <circle cx={x} cy={y - 7.5} r="4.500" fill={good ? 'var(--acc)' : 'var(--ink3)'} />
      </motion.g>
    </g>
  )
}
