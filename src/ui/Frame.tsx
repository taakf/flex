import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { motion } from 'motion/react'
import { POSES, type Pose } from '@/engine/photo'
import { closeCamera, grab, openCamera, RATIO, record, type Facing, type Reel, type Trouble } from '@/lib/camera'
import type { Photo } from '@/lib/album'
import { usePicture } from '@/lib/album'
import { fresh, SOFT } from './ease'
import { FEET } from './feet'
import { useSize, type Size } from './size'

/* The frame a photo is taken in. It stands where she stands otherwise, above the words, and what is seen in it is exactly the photo.
   The camera is on only as long as this is on the screen. */

/** Its place: below the buttons at the top, as wide as the page; on its side in the right half. */
export function frameOf(s: Size): CSSProperties {
  if (s.land) { const from = s.sl + (s.W - s.sl - s.sr) * 0.47, room = s.W - s.sr - s.gut - from, w = Math.min(room, (s.H - s.sb - 32) * RATIO); return { left: from + (room - w) / 2, top: (s.H - s.sb - w / RATIO) / 2, width: w, height: w / RATIO } }
  const w = Math.min(s.W - 2 * s.gut, s.H * 0.4 * RATIO)
  return { left: (s.W - w) / 2, top: s.st + 56, width: w, height: w / RATIO }
}
/** What stands below the frame, or on the left of it. */
export function wordsOf(s: Size): CSSProperties { const f = frameOf(s); return s.land ? { left: s.sl + s.gut, width: Number(f.left) - s.sl - 2 * s.gut, top: 64 } : { left: s.gut, width: s.W - 2 * s.gut, top: Number(f.top) + Number(f.height) + 20 } }
/** The buttons at the foot, and those at the top. */
export function footOf(s: Size): CSSProperties { return { ...(({ left, width }) => ({ left, width }))(wordsOf(s)), bottom: Math.max(s.sb, 16) + 4 } }
export const NO_CAMERA: Record<Trouble, string> = { denied: 'Flex may not use the camera. Close Flex, open it again and tap Allow.', none: 'The camera isn’t available. Close other apps that use it.' }

/** Where the phone stands and where one lies; or why there is no picture. */
export function SetUp({ pose, trouble, first, children }: { pose: Pose; trouble?: Trouble; /** the very first one: where the photos go */ first: boolean; children?: ReactNode }) {
  const s = useSize(), info = POSES[pose]
  return <motion.div className="absolute" style={wordsOf(s)} {...fresh(0.1)}>{trouble ? <><h1 className="t-title">No camera</h1><p className="mt-2 text-pretty text-muted">{NO_CAMERA[trouble]}{children && <> {children}</>}</p></> : <><h1 className="t-title">{info.where}</h1><p className="mt-2 text-pretty text-muted">{info.far}{children && <> {children}</>}</p>{first && /* sideways on the smallest phone the buttons stand there; the page of the photos says it, too */ s.H >= 340 && <p className="t-label mt-2 text-muted">Your photos stay on this phone.</p>}</>}</motion.div>
}

export interface Eye { /** what is in the frame right now */ shot: () => HTMLCanvasElement | undefined; /** a film from now on */ film: () => Reel | undefined }

interface Props {
  /** something else is on the screen: it stays on, unseen */
  hidden?: boolean
  size: Size
  facing: Facing
  /** the first photo of the same position lies over the picture, faintly: so all of them are taken alike */
  ghost?: Photo
  /** the outline of a foot; `turn`: its toes look to the left */
  foot?: { pose: keyof typeof FEET; turn: boolean }
  eye: Ref<Eye>
  onTrouble: (t: Trouble) => void
  onReady?: () => void
  children?: ReactNode
}

export function Frame({ hidden, size, facing, ghost, foot, eye, onTrouble, onReady, children }: Props) {
  const video = useRef<HTMLVideoElement>(null), [seen, setSeen] = useState(false), mirror = facing === 'user' ? { transform: 'scaleX(-1)' } : undefined, last = usePicture(ghost)
  const calls = useRef({ onTrouble, onReady })
  useEffect(() => { calls.current = { onTrouble, onReady } })
  // a camera that was taken away for a moment still shows its last picture, or a black one
  useImperativeHandle(eye, () => { const now = () => { const s = video.current?.srcObject as MediaStream | null | undefined; return !s || s.getVideoTracks()[0]?.muted ? undefined : s }; return { shot: () => (now() ? grab(video.current) : undefined), film: () => { const s = now(); try { return s && record(s) } catch { return undefined } } } })
  useEffect(() => {
    let stream: MediaStream | undefined, here = true, wait: ReturnType<typeof setTimeout> | undefined
    const go = () => openCamera(facing).then((s) => {
      if (!here) { closeCamera(s); return }
      stream = s
      const v = video.current!
      v.srcObject = s
      // another app, or the phone itself, takes the camera away: then it is not there any more
      s.getVideoTracks()[0]?.addEventListener('ended', () => { if (here) calls.current.onTrouble('none') })
      void v.play().catch(() => {})
      // allowed, but no picture comes: something else has it
      wait = setTimeout(() => { if (here && (!v.videoWidth || v.paused)) calls.current.onTrouble('none') }, 8000)
    }, (e: Error) => { if (here) calls.current.onTrouble(e.message as Trouble) })
    void go()
    return () => { here = false; clearTimeout(wait); closeCamera(stream) }
  }, [facing])
  return (
    <motion.div className="frame" data-camera={seen ? 'on' : 'opens'} style={frameOf(size)} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: hidden ? 0 : 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.45, ease: SOFT }}>
      <video ref={video} playsInline muted autoPlay className="absolute inset-0 size-full object-cover" style={{ ...mirror, opacity: seen ? 1 : 0, transition: 'opacity 0.4s' }} onPlaying={() => { setSeen(true); calls.current.onReady?.() }} />
      {ghost && last && <img src={last} alt="" className="ghost" style={mirror} />}
      {!ghost && foot && <Outline {...foot} />}
      {children}
    </motion.div>
  )
}

/** Where the foot goes, and how: a line one can lay it into. */
export const Outline = ({ pose, turn }: { pose: keyof typeof FEET; turn: boolean }) =>
  <svg aria-hidden viewBox="0 0 400 300" className="outline" style={turn ? { transform: 'scaleX(-1)' } : undefined}><path d={FEET[pose]} className="under" /><path d={FEET[pose]} /></svg>
