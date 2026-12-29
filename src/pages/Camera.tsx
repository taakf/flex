import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { isFoot, photoDone, POSES, SERIES, type Foot, type Pose } from '@/engine/photo'
import { update } from '@/engine/store'
import type { Goal } from '@/engine/types'
import { firstOf, keepPhoto, readAlbum, type Photo } from '@/lib/album'
import { fromFile, packed, type Facing, type Trouble } from '@/lib/camera'
import { dayKey } from '@/lib/day'
import { play, sleepSound, wakeSound } from '@/lib/sound'
import { hush, say } from '@/lib/voice'
import { keepAwake } from '@/lib/wake'
import { Main, Round, Seg } from '@/ui/bits'
import { fresh } from '@/ui/ease'
import { Frame, frameOf, SetUp, wordsOf, type Eye } from '@/ui/Frame'
import { Close, Turn } from '@/ui/icons'
import { useScene } from '@/ui/Room'
import { useSize } from '@/ui/size'
import { touch } from '@/ui/touch'

/* Photos that have no hold of their own: the feet and the round back. The phone is put down once, one tap, and then it counts and takes them by itself,
   one position after the other. Then one sees them, and keeps them or takes them once more. */

/** Seconds until the first picture, and until the next one of the same go. */
const FIRST = 10, THEN = 7

type Taken = { pose: Pose; canvas: HTMLCanvasElement; url: string; /** out of the library: when it was taken */ t?: number }
type Step = { is: 'set' } | { is: 'count'; at: number; left: number } | { is: 'look' }

/** The foot that has no photo yet; the right one when both or none have. */
const turnOf = (): Foot => (firstOf('point-left') || !firstOf('point-right') ? 'right' : 'left')

export function Camera({ goal, onClose }: { goal: Goal; /** `kept`: there are new ones */ onClose: (kept: boolean) => void }) {
  const s = useSize(), parts = SERIES[goal], feet = goal === 'feet'
  const [part, setPart] = useState(0), [step, setStep] = useState<Step>({ is: 'set' }), [taken, setTaken] = useState<Taken[]>([]), [seen, setSeen] = useState<Pose>()
  const [facing, setFacing] = useState<Facing>('user'), [ready, setReady] = useState(false), [trouble, setTrouble] = useState<Trouble>(), [full, setFull] = useState(false), [busy, setBusy] = useState(false)
  const [foot, setFoot] = useState<Foot>(turnOf), picked = useRef(false), kept = useRef(false), eye = useRef<Eye>(null), file = useRef<HTMLInputElement>(null)
  const poses = parts[part], pose = step.is === 'count' ? poses[step.at] : step.is === 'look' ? (seen ?? poses[0]) : poses[0], info = POSES[pose]
  const [ghosts, setGhosts] = useState<Record<string, Photo | undefined>>({}), ghost = ghosts[feet ? `${pose}-${foot}` : pose]
  // the room is empty: whoever is seen now stands in front of the phone
  useScene({ high: true })
  useEffect(() => { void readAlbum().then(() => { if (!picked.current) setFoot(turnOf()); setGhosts(Object.fromEntries(parts.flat().flatMap((p) => (isFoot(p) ? [`${p}-left`, `${p}-right`] : [p])).map((k) => [k, firstOf(k)]))) }) }, [parts])
  useEffect(() => { keepAwake(true); return () => { keepAwake(false); hush(); sleepSound(800) } }, [])
  // the phone was put away: from the beginning. Without a camera the library may lie over the page for a while
  useEffect(() => { if (trouble) return; const hide = () => { if (document.visibilityState === 'hidden') onClose(kept.current) }; document.addEventListener('visibilitychange', hide); return () => document.removeEventListener('visibilitychange', hide) }, [onClose, trouble])
  const drop = useRef<string[]>([])
  useEffect(() => () => drop.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const add = useCallback((p: Pose, canvas: HTMLCanvasElement, at?: number) => new Promise<void>((yes) => { canvas.toBlob((b) => { if (b) { const url = URL.createObjectURL(b); drop.current.push(url); setTaken((x) => [...x.filter((t) => t.pose !== p), { pose: p, canvas, url, t: at }]) } yes() }, 'image/jpeg', 0.9) }), [])
  const count = step.is === 'count' ? step : undefined
  useEffect(() => {
    if (!count) return
    if (count.left > 0) { if (count.left <= 3) play('tick'); const t = setTimeout(() => setStep({ ...count, left: count.left - 1 }), 1000); return () => clearTimeout(t) }
    const c = eye.current?.shot()
    // no picture in this very moment: said, instead of a count that stays at nothing
    if (!c) { const t = setTimeout(() => { setStep({ is: 'set' }); setTrouble('none') }, 700); return () => clearTimeout(t) }
    play('shot')
    touch()
    void add(poses[count.at], c)
    const next = count.at + 1
    const t = setTimeout(() => { if (next < poses.length) { say(POSES[poses[next]].act); setStep({ is: 'count', at: next, left: THEN }) } else { setSeen(undefined); setStep({ is: 'look' }) } }, 700)
    return () => clearTimeout(t)
  }, [count, poses, add])

  const keep = async () => {
    setBusy(true)
    try {
      for (const t of taken) { const { data, thumb } = await packed(t.canvas); await keepPhoto({ pose: t.pose, ...(isFoot(t.pose) ? { foot } : {}), d: dayKey(new Date(t.t ?? Date.now())), t: t.t ?? Date.now(), thumb }, data) }
      kept.current = true
      update((x) => photoDone(x, goal, dayKey()))
      if (part + 1 < parts.length) { setTaken([]); setPart(part + 1); setStep({ is: 'set' }); setReady(false) } else onClose(true)
    } catch { setFull(true) }
    setBusy(false)
  }
  // from outside one sees the right foot with its toes to the right, from inside to the left; and the front camera shows everything the other way round
  const left = pose === 'arch' ? foot === 'right' : foot === 'left', turn = facing === 'user' ? !left : left, picture = taken.find((t) => t.pose === pose), there = poses.filter((p) => taken.some((t) => t.pose === p)), place = frameOf(s), word = wordsOf(s)
  return (
    <div className="absolute inset-0" data-screen="camera" data-goal={goal} data-pose={pose} data-step={trouble ? 'trouble' : step.is} data-foot={feet ? foot : undefined}>
      {step.is !== 'look' && !trouble && <Frame key={`${facing}${part}`} size={s} facing={facing} ghost={ghost} foot={feet ? { pose: pose as 'point' | 'flex' | 'arch', turn } : undefined} eye={eye} onTrouble={setTrouble} onReady={() => setReady(true)} />}
      {step.is === 'look' && picture && <motion.img key={pose} src={picture.url} alt={info.name} className="frame object-cover" style={place} {...fresh(0, 0.3)} />}

      <AnimatePresence mode="wait" initial={false}>
        {trouble || (step.is === 'set' && !full) ? <SetUp key={`set${part}${trouble}`} pose={pose} trouble={trouble} first={part === 0 && !ghost}>{trouble && 'You can also pick a photo you already have.'}</SetUp> : <motion.div key={`${part}${step.is}${full}`} className="absolute" style={word} {...fresh(0.1)}>
          {full ? <><h1 className="t28">Not saved</h1><p className="mt-2 text-ink2">Is the storage of your phone full?</p></>
            : step.is === 'look' ? <><h1 className="t28">{there.length > 1 ? 'Are they good?' : 'Is it good?'}</h1>{there.length > 1 && <Seg name="Photo" className="mt-4" all={there.map((p): [Pose, string] => [p, POSES[p].name])} on={pose} onPick={setSeen} />}</>
            : <div className="text-center"><p className="num shoot" role="timer">{step.is === 'count' && step.left > 0 ? step.left : ''}</p></div>}
        </motion.div>}
      </AnimatePresence>
      {/* what to do now stands apart from the number: it is read from an arm's length away, and stays */}
      <AnimatePresence>{step.is === 'count' && <motion.p key={pose} className="absolute text-center font-bold text-balance" style={{ left: s.bx + 24, width: s.bw - 48, bottom: Math.max(s.sb, 20) + 8, fontSize: 40 * s.k, lineHeight: 1.08, letterSpacing: '-0.03em' }} aria-live="polite" {...fresh(0.1)}>{info.act}</motion.p>}</AnimatePresence>

      <div className="absolute grid gap-2" style={{ left: s.bx + 24, width: s.bw - 48, bottom: Math.max(s.sb, 20) }}>
        {trouble ? <Main data-do="pick" onClick={() => file.current?.click()}>Pick a photo</Main>
          : full ? <Main data-do="full" onClick={() => onClose(kept.current)}>Close</Main>
          : step.is === 'set' ? <>{feet && part === 0 && <Seg name="Foot" className="mb-2" all={[['left', 'Left foot'], ['right', 'Right foot']]} on={foot} onPick={(f) => { picked.current = true; setFoot(f) }} />}<Main data-do="shoot" disabled={!ready} right={FIRST} onClick={() => { wakeSound(); touch(); say(POSES[poses[0]].act); setTaken([]); setStep({ is: 'count', at: 0, left: FIRST }) }}>Start</Main></>
          : step.is === 'look' ? <><Main data-do="keep" disabled={busy} onClick={() => void keep()}>Keep</Main><Main data-do="again" quiet disabled={busy} onClick={() => { setTaken([]); setReady(false); setTrouble(undefined); setStep({ is: 'set' }) }}>Once more</Main></> : null}
      </div>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fromFile(f).then(async (c) => { await add(poses[0], c, f.lastModified > 0 && f.lastModified < Date.now() ? f.lastModified : undefined); setTrouble(undefined); setSeen(poses[0]); setStep({ is: 'look' }) }, () => {}) }} />
      <div className="absolute flex items-center justify-between" style={{ left: s.bx + 24, right: s.W - s.bx - s.bw + 24, top: s.st + 1 }}>
        <Round label="Close" data-do="camera-shut" onClick={() => onClose(kept.current)}><Close /></Round>
        {step.is === 'set' && !trouble && <Round label="Other camera" data-do="turn" onClick={() => { setReady(false); setFacing(facing === 'user' ? 'environment' : 'user') }}><Turn /></Round>}
      </div>
    </div>
  )
}
