/* The camera of the phone, only for photos of oneself: nothing leaves the phone, and it is on only while its picture is on the screen. */

export type Facing = 'user' | 'environment'
/** denied: the phone does not allow it. none: there is none, or something else has it. */
export type Trouble = 'denied' | 'none'

export async function openCamera(facing: Facing): Promise<MediaStream> {
  const phone = navigator.mediaDevices
  if (!phone?.getUserMedia) throw new Error('none')
  const ask = (video: MediaTrackConstraints | true) => phone.getUserMedia({ audio: false, video })
  try {
    try { return await ask({ facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }) } catch (e) { if ((e as Error).name === 'NotAllowedError' || (e as Error).name === 'SecurityError') throw e; return await ask(true) }
  } catch (e) { throw new Error(/NotAllowed|Security/.test((e as Error).name) ? 'denied' : 'none') }
}
export const closeCamera = (s: MediaStream | undefined) => s?.getTracks().forEach((t) => t.stop())

/** Can this phone film? */
export const films = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
export interface Reel { /** the film, once; nothing when there is none */ stop: () => Promise<Blob | undefined> }
/** Films what the camera sees, without a sound. It is only in the memory of the phone and gone after it was seen. */
export function record(s: MediaStream): Reel {
  const type = ['video/mp4', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 6e6 }), parts: Blob[] = []
  const over = new Promise<void>((yes) => { r.onstop = () => yes(); r.onerror = () => yes() })
  r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
  r.start()
  return { stop: async () => {
    if (r.state !== 'inactive') r.stop()
    // a phone that never answers does not hold up the session
    await Promise.race([over, new Promise((yes) => setTimeout(yes, 2500))])
    return parts.length ? new Blob(parts, { type: r.mimeType || type }) : undefined
  } }
}

/** Every photo is 4 wide and 3 high: the frame on the screen shows exactly that part. */
export const RATIO = 4 / 3
/** as wide as a photo is kept: enough to see the toes, small enough for years of them */
const WIDE = 1600

function draw(from: CanvasImageSource, x: number, y: number, w: number, h: number, wide: number) {
  const c = document.createElement('canvas'), k = Math.min(1, wide / w)
  c.width = Math.round(w * k)
  c.height = Math.round(h * k)
  c.getContext('2d')!.drawImage(from, x, y, w, h, 0, 0, c.width, c.height)
  return c
}

/** What the frame shows right now; not mirrored, whatever the screen does. */
export function grab(v: HTMLVideoElement | null): HTMLCanvasElement | undefined {
  const W = v?.videoWidth ?? 0, H = v?.videoHeight ?? 0
  if (!v || !W || !H) return undefined
  const w = Math.min(W, H * RATIO), h = w / RATIO
  return draw(v, (W - w) / 2, (H - h) / 2, w, h, WIDE)
}

/** A picture out of the library: all of it is seen, whatever its shape. */
export async function fromFile(f: File): Promise<HTMLCanvasElement> {
  const i = await createImageBitmap(f), w = Math.max(i.width, i.height * RATIO), h = w / RATIO, k = Math.min(1, WIDE / w), c = document.createElement('canvas')
  c.width = Math.round(w * k)
  c.height = Math.round(h * k)
  const x = c.getContext('2d')!
  x.fillStyle = '#0b0908'
  x.fillRect(0, 0, c.width, c.height)
  x.drawImage(i, ((w - i.width) / 2) * k, ((h - i.height) / 2) * k, i.width * k, i.height * k)
  i.close()
  return c
}

/** How sharp a picture is, to compare a few of the same moment: how much neighbouring points differ. */
function sharp(c: HTMLCanvasElement) {
  const w = 200, h = 150, s = document.createElement('canvas')
  s.width = w
  s.height = h
  const x = s.getContext('2d', { willReadFrequently: true })!
  x.drawImage(c, 0, 0, w, h)
  const { data } = x.getImageData(0, 0, w, h), g = (i: number) => data[i * 4] + data[i * 4 + 1] * 2 + data[i * 4 + 2]
  let sum = 0
  for (let y = 1; y < h - 1; y++) for (let k = 1; k < w - 1; k++) { const i = y * w + k; sum += (4 * g(i) - g(i - 1) - g(i + 1) - g(i - w) - g(i + w)) ** 2 }
  return sum
}
export const sharpest = (all: HTMLCanvasElement[]) => all.length < 2 ? all[0] : all.map((c) => ({ c, s: sharp(c) })).reduce((a, b) => (b.s > a.s * 1.05 ? b : a)).c

/** As it is kept: the picture, and a small one for the list. */
export async function packed(c: HTMLCanvasElement): Promise<{ data: ArrayBuffer; thumb: string }> {
  const blob = await new Promise<Blob | null>((r) => { c.toBlob(r, 'image/jpeg', 0.88) })
  if (!blob) throw new Error('no picture')
  return { data: await blob.arrayBuffer(), thumb: draw(c, 0, 0, c.width, c.height, 240).toDataURL('image/jpeg', 0.7) }
}
