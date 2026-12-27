import { useLayoutEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BUTTON, GUIDE, SQUARE } from '@/engine/guide'
import type { Exercise } from '@/engine/types'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Round } from './bits'
import { SOFT } from './ease'
import { Close } from './icons'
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
          <ol className="grid gap-[14px]">
            {g.steps.map((x, i) => <motion.li key={x} data-line className="grid grid-cols-[30px_1fr] text-[20px] leading-[26px] font-medium text-pretty" {...comes(i)}><span aria-hidden className="tn text-ink3">{i + 1}</span><span>{x}</span>{x === BUTTON && <Hips side={side} />}</motion.li>)}
          </ol>
          {g.square && <motion.section className="mt-8" data-square {...comes(n)}>
            <h3 data-line className="t22">{SQUARE.title}</h3>
            {!shown && <><p data-line className="mt-1 text-pretty">{SQUARE.what}</p><Hips side={side} /></>}
            <p data-line className={cn('text-pretty', shown ? 'mt-1' : 'mt-4')}>{SQUARE.check}</p>
            <p data-line className="mt-2 text-pretty text-ink2">{SQUARE.fix}</p>
          </motion.section>}
          <motion.dl className="mt-7" {...comes(n + 1)}>
            {([['Toes', g.toes], ['Feel', g.feel], ['Mistake', g.wrong], ['Fix', g.fix]] as const).map(([k, x]) => <div key={k} data-line data-row={k} className={cn('grid grid-cols-[82px_1fr]', k === 'Fix' ? '-mt-[7px] pb-[13px]' : 'border-t-[0.5px] border-line py-[13px]')}><dt className="text-ink2">{k}</dt><dd className="text-pretty">{x}</dd></div>)}
          </motion.dl>
        </div>
      </DrawerContent>
    </Drawer>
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
