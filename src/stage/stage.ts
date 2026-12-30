import { boxOf, drawn, lies, mapsOf, metreOf, photoOf, reachOf } from '@/ui/photos'
import { filmOf, loadTape } from './film'
import linen from './linen.webp'
import { breath } from './move'
import { canPlay, Reel } from './reel'
import { arrives, begins, poseOf } from './score'
import { FRAG, VERT } from './shader'
import { her as who, type Woman } from './women'

/* The stage: she on the ground of the page, and nothing else. Pages say who is on it and where she may stand. Two rules hold everywhere:
   - never two of her at once: she goes, and then she comes as somebody else, or the other way round
   - the clock of the session decides what is seen. Nothing here keeps a time of its own but her breath */

export interface Moment {
  id: string
  mirror: boolean
  /** the place in her film, also between two pictures; nothing: the photograph */
  film?: number
  /** here it goes on in a moment */
  soon?: number
  /** which one of the session it is: what comes later comes from the right */
  n?: number
  /** goes up when she is wanted somewhere else at once: then she goes and comes again, also when it is close by */
  leap?: number
  /** a hold runs, and something is pressed in it */
  hold?: boolean
  press?: boolean
}
export interface Scene {
  id?: string
  mirror?: boolean
  /** the clock of a session, or of the page of one stretch: asked for every picture */
  run?: () => Moment
  /** she lies on a bed */
  bed?: boolean
  /** the light in the muscle without a clock, 0 to 1 */
  lit?: number
  /** the corner of her place that is taken, for each picture: there lies the sign for her feet */
  sign?: (id: string, mirror: boolean) => Corner | undefined
}
/** left, top, width, height, in points of the stage */
export type Rect = [number, number, number, number]
export interface Ground { dark: boolean; cloth: [number, number, number] }

type Ease = (x: number) => number
const soft: Ease = (x) => 1 - (1 - x) ** 3.4, both: Ease = (x) => x * x * (3 - 2 * x), even: Ease = (x) => x
interface Value { v: number; from: number; to: number; t: number; time: number; ease: Ease }
const NAMES = ['her', 'moving', 'alive', 'glow', 'press', 'bed', 'place', 'side'] as const
type Name = (typeof NAMES)[number]
interface Picture { photo?: WebGLTexture; maps?: WebGLTexture; state: 'comes' | 'there' | 'none' }

export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** pictures that stay on the graphics chip: the one that is seen, the one with moving feet, and what comes next. One less, and what was just prepared would go again */
const KEEP = 5
/** how far she comes from the side when another stretch begins, in points of the page */
const STEP = 34
/** so faint nobody sees her any more */
const GONE = 0.004

export async function decode(url: string): Promise<ImageBitmap | HTMLImageElement> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  const b = await r.blob()
  try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) } catch {
    const i = new Image(), url = URL.createObjectURL(b)
    i.src = url
    await i.decode().finally(() => URL.revokeObjectURL(url))
    return i
  }
}

// ── where she stands ─────────────────────────────────────────────────────────

/** Points for one metre of her on a page 393 wide, and how much of the difference is taken away: she is one woman, not a giant when she sits and small in a split.
    Not all of it, or a leg behind the head would be too small to read. */
const METRE = 200, BACK = 0.45
const SIDE = 8, ABOVE = 6, FOOT = 16, BED = 58
/** So much stays free above her head while she still stands: standing she is as high as her place, and a head at the edge looks cut off. */
const HEAD = 18
/** Where the whole photograph lies, so that all of her is in the place that is free for her, also while she moves. `mirror`: the picture is turned round where it lies.
    `near`: 1 as close as the stretch itself allows, 0 so far away that she is seen as a whole while she still stands or sits on the way there, and all between the two. */
export function fitOf(id: string, slot: Rect, mirror = false, /** room below her: more of it where a bed stands */ foot = FOOT, /** she never reaches under it */ sign?: Corner, near = 1): Rect {
  const a = boxOf(id), film = filmOf(id), f = film?.box ?? a, [l, t, r, b] = [Math.min(a[0], f[0]), Math.min(a[1], f[1]), Math.max(a[2], f[2]), Math.max(a[3], f[3])], pre = film?.preBox
  const at = near > 0 || !pre ? lay(id, slot, mirror, foot, [l, t, r, b], sign, who().skyline[id]) : undefined
  if (near >= 1 || !pre) return at!
  // on the way there nobody has measured how high she reaches where: over her whole width as high as she stands
  const far = lay(id, slot, mirror, foot, pre, sign, Array.from({ length: 24 }, (_, i) => ((i + 1) / 24 < pre[0] || i / 24 > pre[2] ? 1 : pre[1])), HEAD)
  return at ? (far.map((v, i) => v + (at[i] - v) * near) as Rect) : far
}
function lay(id: string, [x, y, w, h]: Rect, mirror: boolean, foot: number, [l, t, r, b]: number[], sign: Corner | undefined, sky: number[] | undefined, above = ABOVE): Rect {
  const most = Math.min((w - 2 * SIDE) / (r - l), (h - above - foot) / ((b - t) * 1.5)), m = (metreOf(id) / 393) * most, limit = METRE * Math.min(w / 393, h / 330)
  const wide = m > limit ? most * (limit / m) ** BACK : most, high = wide * 1.5, over = h - foot - (b - t) * high
  const mid = mirror ? 1 - (l + r) / 2 : (l + r) / 2, gap = foot > FOOT ? 0 : Math.min(over * 0.3, 44)
  if (!sky || !sign) return [x + w / 2 - mid * wide, y + h - foot - gap - b * high, wide, high]
  // lower first, and only then smaller: as little as it takes
  let at = wide, up = gap
  for (let k = 1; k > 0.7; k -= 0.02) {
    at = wide * k
    const from = ((sign.right ? w - sign.w : 0) - w / 2) / at + mid, to = from + sign.w / at, [c, d] = mirror ? [1 - to, 1 - from] : [from, to]
    const reach = Math.min(1, ...sky.slice(Math.max(Math.floor(c * sky.length), 0), Math.max(Math.ceil(d * sky.length), 0)))
    up = Math.min(gap, h - foot - sign.h - (b - reach) * at * 1.5)
    if (up >= (foot > FOOT ? 0 : -6)) break
  }
  return [x + w / 2 - mid * at, y + h - foot - Math.max(up, -6) - b * at * 1.5, at, at * 1.5]
}
/** Something that lies in the upper left or the upper right of her place. */
export interface Corner { w: number; h: number; right?: boolean }
/** So many seconds before the stretch itself begins one comes closer to her. */
const CLOSER = 1.6
/** How close one is to her at this picture of a film. */
export function nearOf(id: string, film: number | undefined): number {
  const f = filmOf(id)
  return !f?.preBox || film === undefined ? 1 : both(Math.min(Math.max(1 - (begins(f) - film) / f.fps / CLOSER, 0), 1))
}
/** In which corner it takes the least away from her: the left one, if it makes no difference. */
const sides = new Map<string, boolean>()
export function rightIsFree(id: string, mirror: boolean): boolean {
  const key = `${who().id} ${id} ${mirror}`, known = sides.get(key)
  if (known !== undefined) return known
  const [a, b] = [false, true].map((right) => fitOf(id, [0, 0, 353, 318], mirror, FOOT, { w: 156, h: 78, right })), is = b[2] > a[2] * 1.03 || (b[2] > a[2] * 0.99 && a[1] - b[1] > 14)
  sides.set(key, is)
  return is
}
/** Where her floor is in every photograph: all were taken by the same camera. */
const FLOOR = 0.735
/** The bed is as large as she is, however large she is drawn. */
function bedFor(id: string, [, y, w, h]: Rect, [sx, , sw]: Rect): Rect {
  const k = Math.min(Math.max(metreOf(id) / 210, 0.8), 1.5), wide = w * k
  return [sx + sw / 2 - wide / 2, y + FLOOR * h - FLOOR * wide * 1.5, wide, wide * 1.5]
}

/** Inside some films the light wanders: she is brighter at the beginning than in the photograph the film ends with. This takes it away again. */
export function toneOf(id: string, place: number): number {
  const t = who().tones[id]
  if (!t) return 1
  const x = Math.min(Math.max(place / (t.n - 1), 0), 1) * (t.at.length - 1), i = Math.min(Math.floor(x), t.at.length - 2), k = x - i
  return (t.at[i] + (t.at[i + 1] - t.at[i]) * k) / 1000
}

export class Stage {
  readonly canvas = document.createElement('canvas')
  private gl!: WebGL2RenderingContext
  private at: Record<string, WebGLUniformLocation | null> = {}
  /** the picture of the film that was loaded last, and the one before it: what is seen lies between the two */
  private strip?: WebGLTexture
  private past?: WebGLTexture
  private stripAt = -1
  private pastAt = -1
  /** how much of the newer one is seen */
  private blend = 1
  private tone = 1
  private linen?: WebGLTexture
  private made = false
  private pen?: CanvasRenderingContext2D
  /** this film can be handed over directly: asking the chip each time would make it wait */
  private sure = false
  private pictures = new Map<string, Picture>()
  private size: [number, number] = [0, 0]
  private slot: Rect = [0, 0, 0, 0]
  /** the place she had before the page changed around her */
  private was?: Rect
  private dpr = 1
  private scene?: Scene
  private ground: Ground = { dark: false, cloth: [1, 1, 1] }
  /** where the bed stands: it glides along when somebody else lies on it */
  private room?: Rect
  /** who is on the screen: also while somebody else is wanted already */
  private on?: { id?: string; mirror: boolean; pose: number; n?: number; /** the place in her film */ film?: number; leap?: number }
  /** whose pictures these are */
  private woman: Woman = who()
  private waits = 0
  private reel?: Reel
  private reelId?: string
  /** her film is on its way */
  private comes = false
  /** her film did not come in time: the photograph stands in until its first picture is there */
  private late = false
  private values = Object.fromEntries(NAMES.map((n) => [n, { v: 0, from: 0, to: 0, t: 1, time: 1, ease: even }])) as Record<Name, Value>
  private sighs = 0
  private beats = 0
  private raf = 0
  private last = 0
  private drawn = 0
  private lost = false
  /** something lies over her: she stands still, and nothing is drawn */
  private rests = false
  /** for the tests: everything stands still at this breath; and how many pictures were drawn */
  still?: number
  count = 0

  constructor() {
    this.canvas.setAttribute('aria-hidden', 'true')
    this.set('place', 1)
    this.begin()
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true })
    this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.sure = false; this.pictures.clear(); this.strip = this.past = this.linen = undefined; this.stripAt = this.pastAt = -1; this.made = false; this.on = undefined; this.set('her', 0); this.set('bed', 0); this.stop(); this.begin(); this.wake() })
  }

  // ── the chip ───────────────────────────────────────────────────────────────

  private begin() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
    if (!gl) throw new Error('no webgl2')
    this.gl = gl
    const program = gl.createProgram()!
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(kind)!
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      gl.attachShader(program, s)
    }
    gl.linkProgram(program)
    gl.useProgram(program)
    gl.bindVertexArray(gl.createVertexArray())
    this.at = {}
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(program, i)!; this.at[name] = gl.getUniformLocation(program, name) }
    ;['photo', 'maps', 'reel', 'linen', 'past'].forEach((name, i) => gl.uniform1i(this.at[name], i))
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  }

  private texture() {
    const { gl } = this, t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }

  /** `grey`: a quarter of the memory; `small`: it may be drawn much smaller than it is */
  private fill(t: WebGLTexture, from: TexImageSource, small = false, grey = false) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, from)
    if (small) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) }
    if (typeof ImageBitmap !== 'undefined' && from instanceof ImageBitmap) from.close()
  }

  /** Have it ready before it is called. */
  ahead(ids: string[]) { if (this.woman !== who()) this.change(); ids.forEach((id) => this.picture(id)); this.tidy() }
  /** it is loaded, or it never will be */
  there(id: string) { if (this.woman !== who()) this.change(); return this.picture(id).state !== 'comes' }

  private picture(id: string): Picture {
    const old = this.pictures.get(id)
    if (old) { this.pictures.delete(id); this.pictures.set(id, old); return old }
    const p: Picture = { state: drawn(id) ? 'comes' : 'none' }
    this.pictures.set(id, p)
    if (p.state === 'none') return p
    const mine = () => this.pictures.get(id) === p && !this.lost
    Promise.all([decode(photoOf(id)), decode(mapsOf(id))]).then(([a, b]) => {
      if (!mine()) { for (const x of [a, b]) if ('close' in x) x.close(); return }
      p.photo = this.texture()
      this.fill(p.photo, a, true)
      p.maps = this.texture()
      this.fill(p.maps, b, true, true)
      p.state = 'there'
      this.wake()
      // no network and never loaded: the words guide alone, and it is asked for again a little later
    }).catch(() => { p.state = 'none'; setTimeout(() => { if (this.pictures.get(id) === p) { this.pictures.delete(id); this.wake() } }, 4000); this.wake() })
    return p
  }

  /** Somebody else was chosen: nothing of the one before is seen again, and nothing of hers that is still on its way counts. */
  private change() {
    this.woman = who()
    this.stop()
    for (const p of this.pictures.values()) { if (p.photo) this.gl.deleteTexture(p.photo); if (p.maps) this.gl.deleteTexture(p.maps) }
    this.pictures.clear()
    this.on = undefined
    this.waits = 0
    this.set('her', 0)
    this.set('moving', 0)
    // under another page nothing would wipe her away
    if (this.rests) this.draw()
  }

  private tidy() {
    for (const [id, p] of this.pictures) {
      if (this.pictures.size <= KEEP) return
      if (id === this.on?.id || id === this.scene?.id) continue
      if (p.photo) this.gl.deleteTexture(p.photo)
      if (p.maps) this.gl.deleteTexture(p.maps)
      this.pictures.delete(id)
    }
  }

  // ── what the pages say ─────────────────────────────────────────────────────

  /** How large the stage is, and where on it is free for her. When only that place changes she glides over to it. */
  measure(w: number, h: number, slot: Rect) {
    const dpr = Math.min(devicePixelRatio || 1, 3), [W, H] = [Math.round(w * dpr), Math.round(h * dpr)], same = this.size[0] === w && this.size[1] === h && this.dpr === dpr
    const moved = slot.some((v, i) => Math.abs(v - this.slot[i]) > 0.5)
    if (same && !moved) return
    this.was = same && this.size[0] ? this.now() : undefined
    this.size = [w, h]
    this.dpr = dpr
    this.slot = slot
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H }
    if (this.was) { this.set('place', 0); this.to('place', 1, 0.36, soft) } else this.set('place', 1)
    this.draw()
    this.wake()
  }
  /** the free place on the way from the old one to the new one */
  private now(): Rect { const x = this.values.place.v, a = this.was; return a ? (a.map((v, i) => v + (this.slot[i] - v) * x) as Rect) : this.slot }

  colours(g: Ground) { this.ground = g; this.draw(); this.wake() }

  show(scene: Scene | undefined) {
    const { scene: was } = this
    if (this.woman !== who()) this.change()
    this.scene = scene
    if (!scene) this.rests = false
    if (scene && !was) { this.on = undefined; this.set('her', 0); this.set('glow', 0) }
    if (scene?.id) { this.picture(scene.id); this.tidy() }
    if (!scene) this.stop()
    this.wake()
  }

  /** The floor becomes a bed, and a floor again. Its linen is fetched when it is needed for the first time. */
  private makeBed(yes: boolean) {
    if (this.values.bed.to === (yes ? 1 : 0) || (yes && this.linen && !this.made)) return
    if (!yes || this.made) { this.to('bed', yes ? 1 : 0, 0.4); return }
    const t = this.linen = this.texture()
    decode(linen).then((a) => {
      if (this.linen !== t || this.lost) return
      const { gl } = this
      this.fill(t, a, true)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
      this.made = true
      this.wake()
    }).catch(() => setTimeout(() => { if (this.linen === t) this.linen = undefined }, 5000))
  }

  // ── one picture after the other ────────────────────────────────────────────

  private set(n: Name, v: number) { Object.assign(this.values[n], { v, from: v, to: v, t: 1, time: 1 }) }
  private to(n: Name, to: number, time: number, ease: Ease = both) {
    const x = this.values[n]
    if (x.to === to) return
    if (calm) time = Math.min(time, 0.2)
    Object.assign(x, { from: x.v, to, t: 0, time, ease })
  }

  rest(yes: boolean) { this.rests = yes; if (!yes) this.wake() }

  wake() {
    if (this.raf || this.lost || this.rests || !this.scene) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    this.raf = 0
    if (this.lost || this.rests || !this.scene) return
    const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.1)
    this.last = now
    const fast = this.step(dt)
    // she only breathes: thirty pictures a second are enough for the eye, and for the battery
    if (fast || now - this.drawn > 30) { this.draw(); this.drawn = now }
    if (fast || this.scene.run || (!calm && document.visibilityState === 'visible')) this.raf = requestAnimationFrame(this.frame)
  }

  /** Lets time pass; true while something moves that needs every picture. */
  private step(dt: number): boolean {
    if (this.woman !== who()) this.change()
    const m = this.scene?.run?.()
    let moves = this.follow(m, dt)
    this.makeBed(!!this.scene?.bed && (!this.on?.id || lies(this.on.id)))
    this.to('glow', m ? (m.hold ? 1 : 0.5) : this.scene?.lit ?? 0, m?.hold ? 1.2 : 0.5)
    this.to('press', m?.press ? 1 : 0, 0.3)
    this.beats = m?.press ? this.beats + dt : 0
    this.sighs += dt
    for (const n of NAMES) {
      const x = this.values[n]
      if (x.t >= 1) continue
      x.t = Math.min(x.t + dt / Math.max(x.time, 0.001), 1)
      x.v = x.from + (x.to - x.from) * x.ease(x.t)
      if (n !== 'glow') moves = true
    }
    if (this.was && this.values.place.t >= 1) this.was = undefined
    return this.values.bed.v > 0 && this.bedGoes(dt) ? true : moves
  }

  /** on a bed she lies a little higher: its near edge needs room below her */
  private foot() { const b = this.values.bed; return FOOT + (BED - FOOT) * (b.to ? 1 : b.v > 0 && b.t < 1 ? b.v : 0) }

  private bedGoes(dt: number): boolean {
    const id = this.on?.id, slot = this.now()
    if (!id || !drawn(id)) { this.room ??= bedFor('', [slot[0], slot[1] + slot[3] - 1.1 * slot[2], slot[2], slot[2] * 1.5], slot); return false }
    const to = bedFor(id, fitOf(id, slot, this.on!.mirror, this.foot(), this.scene?.sign?.(id, this.on!.mirror), nearOf(id, this.on!.film)), slot), k = this.room && this.values.place.t >= 1 ? 1 - Math.exp(-dt * 9) : 1
    const far = this.room ? Math.max(...to.map((v, i) => Math.abs(v - this.room![i]))) : 0
    this.room = this.room && far > 0.3 ? (this.room.map((v, i) => v + (to[i] - v) * k) as Rect) : to
    return far > 0.3
  }

  /** the film goes back on the shelf; a phone has only a few decoders */
  private stop() { this.reel?.close(); this.reel = undefined; this.reelId = undefined; this.comes = false; this.pastAt = this.stripAt = -1; this.blend = 1 }

  private filmFor(id: string | undefined) {
    if (id !== this.reelId) {
      this.stop()
      this.reelId = id
      this.late = false
      this.comes = !!id && !!filmOf(id) && canPlay() && !calm
      const mine = this.woman, still = () => this.reelId === id && this.woman === mine
      if (id && this.comes) loadTape(id).finally(() => { if (still()) this.comes = false }).then((tape) => { if (still() && !this.reel) { this.reel = new Reel(tape); this.sure = false; this.wake() } }).catch(() => { /* never loaded and no network: the photograph guides */ })
    }
    return this.reel
  }

  /** Who is wanted, who is there, and how one becomes the other. */
  private follow(m: Moment | undefined, dt: number): boolean {
    const id = m ? m.id : this.scene?.id, mirror = !!(m ? m.mirror : this.scene?.mirror), { her } = this.values
    const f = id ? filmOf(id) : undefined, wants = f && m?.film !== undefined ? m.film : undefined
    const reel = this.on?.id === id || !this.on?.id || her.v <= GONE ? this.filmFor(m ? id : undefined) : undefined
    let film = reel && !reel.gone && wants !== undefined ? wants : undefined
    /** the picture that is loaded for a place: the one after it, never over the end of the way in or out */
    const due = film === undefined ? -1 : film <= arrives(f!) ? Math.min(Math.ceil(film), arrives(f!)) : Math.ceil(film)
    if (film !== undefined && reel!.shown < 0 && (this.late || (this.on?.id === id && her.v > 0.5 && !this.values.moving.to))) {
      this.roll(reel!, due, film)
      this.late = reel!.shown < 0
      if (this.late) film = undefined
    }
    const pose = film === undefined ? 1 : poseOf(f!, film), { on } = this, leaps = !!f && !!on && on.leap !== m?.leap && Math.abs((film ?? arrives(f)) - (on.film ?? arrives(f))) > 3

    if (on && on.id === id && on.mirror === mirror && Math.abs(on.pose - pose) < 0.14 && !leaps) {
      on.pose = pose
      on.film = film
      on.leap = m?.leap
      on.n = m?.n
      this.waits = 0
      if (id && this.picture(id).state === 'there') this.to('her', 1, 0.3, soft)
      if (film !== undefined) {
        this.roll(reel!, due, film)
        if (reel!.shown >= 0) this.to('moving', 1, 0.2)
        this.to('alive', 0, 0.2)
        return true
      }
      // (not while a picture is late: the two would only drive each other away)
      if (reel && m?.soon !== undefined && wants === undefined) reel.prepare(m.soon)
      if (this.values.moving.to === 1) { this.to('moving', 0, 0.3); this.sighs = 0 }
      this.to('alive', 1, 0.01)
      return false
    }

    // somebody else, or she herself somewhere else: first she goes
    const next = m?.n !== undefined && on?.n !== undefined && m.n !== on.n && on.id !== id ? Math.sign(m.n - on.n) : 0
    if (on?.id && her.v > 0) {
      this.to('her', 0, 0.16, even)
      if (next) this.to('side', -0.45 * next, 0.16, (x) => x * x)
      if (her.v > GONE) return true
    }
    // then she is looked for, but nobody waits for a film that does not come
    const p = id ? this.picture(id) : undefined
    this.waits += dt
    if (p?.state === 'comes' || (wants !== undefined && this.comes && this.waits < 0.6)) return true
    if (film !== undefined && this.waits < 1.2) { this.roll(reel!, due, film); if (reel!.shown < 0) return true }
    this.waits = 0
    this.late = film !== undefined && reel!.shown < 0
    const plays = film !== undefined && !this.late
    this.on = { id, mirror, pose: this.late ? 1 : pose, n: m?.n, film: this.late ? undefined : film, leap: m?.leap }
    this.set('side', next)
    this.to('side', 0, 0.5, soft)
    this.set('moving', plays ? 1 : 0)
    this.set('alive', plays ? 0 : 1)
    this.sighs = 0
    this.set('her', 0)
    if (p?.state === 'there') this.to('her', 1, next ? 0.42 : 0.3, soft)
    return true
  }

  /** The film goes on to this place. The screen is about twice as fast as the film: between two of its pictures both are seen, each with its share, so a slow movement never steps. */
  private roll(reel: Reel, due: number, at: number) {
    const frame = reel.want(due)
    if (frame) {
      ;[this.strip, this.past] = [this.past, this.strip]
      this.pastAt = this.stripAt
      this.strike(frame)
      this.stripAt = reel.shown
    }
    this.tone = toneOf(this.reelId!, at)
    const gap = this.stripAt - this.pastAt
    this.blend = this.past && this.pastAt >= 0 && gap > 0 && gap < 4 ? Math.min(Math.max((at - this.pastAt) / gap, 0), 1) : 1
  }

  private strike(frame: VideoFrame) {
    this.strip ??= this.texture()
    try {
      if (!this.pen) {
        this.fill(this.strip, frame)
        if (this.sure || this.gl.getError() === this.gl.NO_ERROR) { this.sure = true; frame.close(); return }
      }
    } catch { /* this phone cannot hand it over directly */ }
    if (!this.pen) { const c = document.createElement('canvas'); [c.width, c.height] = [frame.displayWidth, frame.displayHeight]; this.pen = c.getContext('2d', { alpha: false })! }
    this.pen.drawImage(frame, 0, 0)
    this.fill(this.strip, this.pen.canvas)
    frame.close()
  }

  draw() {
    const { gl, at, values: v, size: [w, h] } = this
    if (!w || !h || this.lost) return
    const { on } = this, slot = this.now(), fit = on?.id && drawn(on.id) ? fitOf(on.id, slot, on.mirror, this.foot(), this.scene?.sign?.(on.id, on.mirror), nearOf(on.id, on.film)) : ([0, 0, 1, 1] as Rect), pic: Rect = [fit[0] + (calm ? 0 : v.side.v * STEP), fit[1], fit[2], fit[3]], p = on?.id ? this.pictures.get(on.id) : undefined
    this.count++
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    ;[p?.photo, p?.maps, this.strip, this.linen, this.past].forEach((tex, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex ?? null) })
    const one = (name: string, x: number) => gl.uniform1f(at[name], x), b = breath(this.still ?? this.sighs)
    gl.uniform2f(at.stage, w, h)
    gl.uniform4f(at.pic, ...pic)
    one('dpr', this.dpr); one('flip', on?.mirror ? 1 : 0)
    one('her', p?.photo ? v.her.v : 0); one('moving', this.strip ? v.moving.v : 0); one('blend', this.blend); one('tone', this.tone); one('breathing', calm ? 0 : b * v.alive.v); one('reach', on?.id ? reachOf(on.id) : 0)
    // while something is pressed the muscle beats slowly, else it goes with her breath
    one('glow', v.glow.v * (calm ? 1 : v.press.v > 0.02 ? 1 - 0.22 * v.press.v * Math.sin(this.beats * Math.PI * 0.8) ** 2 : 1 - 0.18 * b * v.alive.v)); one('press', v.press.v)
    if (this.ground.dark) gl.uniform2f(at.look, 0.92, 1.04); else gl.uniform2f(at.look, 0.8, 1.1)
    one('dark', this.ground.dark ? 0.62 : 0.42)
    one('bed', v.bed.v)
    gl.uniform4f(at.room, ...(this.room ?? ([0, 0, 1, 1] as Rect)))
    gl.uniform3f(at.cloth, ...this.ground.cloth)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}