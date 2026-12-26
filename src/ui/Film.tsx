import { memo, useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { filmOf, loadTape } from '@/stage/film'
import { breath, type StageMode } from '@/stage/move'
import { canPlay, Reel } from '@/stage/reel'
import { poseOf } from '@/stage/score'
import { drawn, heatOf, large, small } from './photos'

/* She, in her room. The photograph is there at once; where there is a film it comes up over it, in exactly the same place.
   The light in the muscle is a layer of its own, so it is as soft over a film as over a photograph. */

const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** seconds in which one moment melts into another one that looks nearly the same */
const MELT = 0.24
/** seconds in which the film comes up over the photograph: it is a touch lighter, and that must not be seen as a blink */
const RISE = 0.32
/** seconds until the light is there, and until it is gone */
const LIGHT = 0.8

interface Props {
  id: string
  mirror?: boolean
  mode?: StageMode
  /** the muscle is lit, and how strong: 0 to 1, read every frame */
  lit?: boolean
  heat?: RefObject<number>
  dim?: boolean
  still?: boolean
  label?: string
  className?: string
  children?: ReactNode
}

export function Film({ id, mirror = false, dim, label, className, children, ...shot }: Props) {
  return (
    <div className={`film ${className ?? ''}`} data-dim={dim || undefined} role={label ? 'img' : undefined} aria-label={label}>
      {/* the old one stays below until the new one is there: the room never goes dark in between */}
      <AnimatePresence initial={false}>
        <motion.div key={`${id}${mirror}`} className="shot" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.42, ease: 'linear' } }} exit={{ opacity: 0, transition: { duration: 0.01, delay: 0.42 } }}>
          <Shot id={id} mirror={mirror} {...shot} />
        </motion.div>
      </AnimatePresence>
      <i className="low-shade" /><i className="top-shade" />
      {children}
    </div>
  )
}

const Shot = memo(function Shot({ id, mirror, mode = 'hold', lit = false, heat, still }: Omit<Props, 'dim' | 'label' | 'className' | 'children'>) {
  const f = still ? undefined : filmOf(id), map = heatOf(id)
  const box = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null), glow = useRef<HTMLElement>(null), deep = useRef<HTMLElement>(null), reel = useRef<Reel>(undefined), live = useRef({ mode, lit })
  useEffect(() => {
    live.current = { mode, lit }
    if (!calm) reel.current?.turn(mode)
  })

  const runs = !!f || lit
  useEffect(() => {
    if (!runs) return
    let raf = 0, last = performance.now(), clock = 0, on = Number(glow.current?.dataset.at ?? 0), pose = 1, stop = false, melt = 1, first = true, up = 0
    const photo = img.current
    const canvas = f && canPlay() ? document.createElement('canvas') : undefined, before = canvas && document.createElement('canvas'), pen = canvas?.getContext('2d', { alpha: false }), old = before?.getContext('2d', { alpha: false })
    let frame: VideoFrame | undefined
    if (canvas && before && f) {
      canvas.width = before.width = f.size[0]
      canvas.height = before.height = f.size[1]
      canvas.style.opacity = '0'
      photo?.after(canvas)
    }
    const tick = (now: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.1), r = reel.current
      last = now
      clock += dt
      if (r && f && canvas && pen && before && old && !(calm && up === 1)) {
        const due = r.tick(calm ? 1 / f.fps : dt)
        if (due) {
          // a jump: what was there stays below and the new moment melts into it
          if (due.cut && !first) { old.drawImage(canvas, 0, 0); melt = 0 }
          frame?.close()
          frame = due.frame
          pose = poseOf(f, due.src)
          canvas.dataset.src = String(due.src)
          canvas.dataset.late = String(r.late)
        }
        if (frame && (due || melt < 1)) {
          melt = Math.min(melt + dt / MELT, 1)
          if (melt < 1) { pen.globalAlpha = 1; pen.drawImage(before, 0, 0) }
          pen.globalAlpha = melt * melt * (3 - 2 * melt)
          pen.drawImage(frame, 0, 0, canvas.width, canvas.height)
          first = false
        }
        if (!first && up < 1) { up = calm ? 1 : Math.min(up + dt / RISE, 1); canvas.style.opacity = (up * up * (3 - 2 * up)).toFixed(3) }
      }
      if (glow.current) {
        on = live.current.lit ? Math.min(on + dt / LIGHT, 1) : Math.max(on - dt / LIGHT, 0)
        const h = Math.min(Math.max((heat?.current ?? 0.75) + (calm ? 0 : 0.12 - breath(clock) * 0.24), 0), 1)
        glow.current.dataset.at = on.toFixed(3)
        const o = on * pose ** 3 * (0.25 + 0.75 * h)
        glow.current.style.opacity = o.toFixed(3)
        if (deep.current) deep.current.style.opacity = (o * 0.6).toFixed(3)
      }
    }
    raf = requestAnimationFrame(tick)
    if (canvas && f) {
      loadTape(id).then((tape) => {
        if (stop) return
        const m = live.current.mode
        reel.current = new Reel(tape, f, calm ? f.in : m === 'out' ? f.in + f.hold : m === 'hold' || m === 'press' ? f.in : 0, calm ? 'hold' : m)
      }).catch(() => { /* never loaded and no network: the photograph and the words still guide */ })
    }
    const shine = glow.current, below = deep.current
    return () => {
      stop = true
      cancelAnimationFrame(raf)
      reel.current?.close()
      reel.current = undefined
      frame?.close()
      canvas?.remove()
      if (shine) { shine.dataset.at = '0'; shine.style.opacity = '0' }
      if (below) below.style.opacity = '0'
    }
  }, [id, f, heat, runs])

  return (
    <div ref={box} className="absolute inset-0 size-full [&>*]:absolute [&>*]:inset-0 [&>*]:size-full" style={mirror ? { transform: 'scaleX(-1)' } : undefined} data-film={f ? id : undefined} data-photo={id}>
      {drawn(id) && <img ref={img} src={large(id)} alt="" draggable={false} decoding="async" style={{ backgroundImage: `url("${small(id)}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}
      {map && <><i ref={glow} className="heat" style={{ '--m': `url("${map}")` } as object} /><i ref={deep} className="heat deep" style={{ '--m': `url("${map}")` } as object} /></>}
    </div>
  )
})
