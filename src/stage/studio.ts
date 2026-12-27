import { drawn, goesOn, large, lies, lineOf, mapsOf, reachOf, sizeOf, small, tileOf, warmOf, wholeOf, zoomOf } from '@/ui/photos'
import type { Size } from '@/ui/size'
import { filmOf, loadTape } from './film'
import { FRAG, VERT } from './light'
import linen from './linen.webp'
import { breath } from './move'
import { canPlay, Reel } from './reel'
import { poseOf } from './score'

/* The one room of the app. It is there from the first moment to the last; pages only say who is in it and how the light is.
   Three rules hold everywhere:
   - never two of her at once: what does not look alike does not melt. She goes, the room stays, she comes
   - the room stays as it is when she turns round, only the lamp goes over to the other side. Where she needs a wall that changes sides with her, and that in the dark
   - the clock of the session decides what is seen. Nothing here keeps a time of its own but her breath */

/** the hold on the screen */
export interface Hold {
  /** seconds that are over, and how many there are */
  t: number
  all: number
  /** from … to in seconds: something is pressed there */
  parts: [number, number][]
  press: boolean
}
export interface Moment {
  id: string
  mirror: boolean
  /** picture of her film; nothing: the photograph */
  film?: number
  /** this one comes in a moment */
  soon?: number
  /** no clock runs: the light only says where it is going to pull */
  hint?: boolean
  hold?: Hold
  /** the half circle while no hold runs: that of the one that comes, or as it stood when the clock was stopped */
  ring?: Hold
  /** how far the session is, 0 to 1 */
  sun?: number
}
export interface Scene {
  /** nobody: the empty room */
  id?: string
  mirror?: boolean
  /** whoever is there stays */
  stay?: boolean
  /** the page is a poster: her floor lies lower, and there is wall for words above her */
  poster?: boolean
  /** points by which all of it stands higher: where words follow below her and nothing above */
  lift?: number
  /** she is drawn this large instead of 1: the camera goes closer, and the room with it */
  size?: number
  /** the light in the muscle without a clock, 0 to 1 */
  lit?: number
  /** the half circle without a clock: how much of it is lit, 0 to 1 */
  ring?: number
  /** the glow behind her: how much of the day is done, 0 to 1 */
  sun?: number
  /** the clock of a session: asked for every picture */
  run?: () => Moment
  /** the end of a session: the light flares up once and goes out */
  flash?: boolean
  /** something lies on the wall above her */
  high?: boolean
  /** she lies on a bed */
  bed?: boolean
  /** in bed at night */
  night?: boolean
}
type Rect = [number, number, number, number]
/** a picture in a list: where the whole photograph would lie, and what of it is seen */
export interface Tile { film: Rect; clip: Rect; corner: number }

type Ease = (x: number) => number
const soft: Ease = (x) => 1 - (1 - x) ** 3.4, both: Ease = (x) => x * x * (3 - 2 * x), late: Ease = (x) => x * x, even: Ease = (x) => x
interface Value { v: number; from: number; to: number; t: number; time: number; ease: Ease }
const NAMES = ['her', 'moving', 'alive', 'bright', 'veil', 'glow', 'press', 'marks', 'flare', 'grow', 'dim', 'high', 'low', 'paint', 'line', 'stand', 'near', 'lift', 'lamp', 'bed'] as const
type Name = (typeof NAMES)[number]

interface Picture { photo?: WebGLTexture; maps?: WebGLTexture; state: 'comes' | 'there' | 'none' }

/** the press that runs right now: from … to */
const partOf = (h: Hold) => h.parts.find(([a, z]) => h.t >= a && h.t < z)

const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** how bright the room is in the picture the phone shows while the app opens (public/start) */
const LOW = 0.35
/** pictures that stay on the graphics chip: the one that is seen, the one before, and what comes next */
const KEEP = 5
const INK = [0.973, 0.953, 0.929], LIT = [1, 0.714, 0.502], NIGHT = { lit: [0.835, 0.553, 0.353], ground: [0, 0, 0] }
/** the colour of the wall, how much of it there is, and the dark around the picture */
interface Paint { tone: number[]; on: number; ground: number[] }
const blend = (a: Paint, b: Paint, x: number): Paint => { const of = (p: number[], q: number[]) => p.map((v, i) => v + (q[i] - v) * x); return { tone: of(a.tone, b.tone), on: a.on + (b.on - a.on) * x, ground: of(a.ground, b.ground) } }

export async function decode(url: string): Promise<ImageBitmap | HTMLImageElement> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  const b = await r.blob()
  try { return await createImageBitmap(b) } catch {
    const i = new Image()
    i.src = URL.createObjectURL(b)
    await i.decode()
    return i
  }
}

/** a small picture in its place on the large one; around it nothing, there the room is drawn */
function whereItIs(from: ImageBitmap | HTMLImageElement, [x, y, w, h]: number[]) {
  const c = document.createElement('canvas'); c.width = 624; c.height = 936
  c.getContext('2d')!.drawImage(from, x * 624, y * 936, w * 624, h * 936)
  return c
}
/** milliseconds the large picture may take before the small one is asked for */
const SOON = 260

export class Studio {
  private readonly canvas: HTMLCanvasElement
  private gl!: WebGL2RenderingContext
  private at: Record<string, WebGLUniformLocation | null> = {}
  private strip?: WebGLTexture
  private linen?: WebGLTexture
  /** the linen is there */
  private made = false
  /** the share of a film picture that is the picture: below it lies her outline */
  private part = 1
  private pen?: CanvasRenderingContext2D
  private pictures = new Map<string, Picture>()
  private size?: Size
  private dpr = 1
  private scene?: Scene
  /** who is on the screen: also while somebody else is wanted already */
  private on?: { id?: string; mirror: boolean; pose: number; size: number }
  private waits = 0
  private reel?: Reel
  private reelId?: string
  /** her film did not come in time: the photograph stands in until its first picture is there */
  private late = false
  private tile?: Tile
  /** a picture of a list that is about to grow: first the large one has to be there */
  private opening?: { tile: Tile; id: string; begin: () => void; waits: number; /** it lies over the one in the list for a moment before it grows: the words on that go softly */ lies?: number }
  private closing?: () => void
  private values = Object.fromEntries(NAMES.map((n) => [n, { v: 0, from: 0, to: 0, t: 1, time: 1, ease: even }])) as Record<Name, Value>
  private sighs = 0
  private hold?: Hold
  private share = 0
  /** the share that is seen: it follows, it never jumps */
  private seenShare = 0
  /** the same for the glow behind her */
  private sun = 0
  /** which half circle it is: another one does not grow out of it, it goes and comes */
  private kind = ''
  private paints: [Paint, Paint] = [{ tone: [1, 1, 1], on: 0, ground: [0.043, 0.035, 0.031] }, { tone: [1, 1, 1], on: 0, ground: [0.043, 0.035, 0.031] }]
  private raf = 0
  private last = 0
  private drawn = 0
  private lost = false
  /** back in the list: the last picture stays until the words of the list have come through it */
  private rests = false
  /** nothing was shown yet: the app opens in the room of its start picture, where the lamp is still low, and the light comes up */
  private opens = true
  /** for the tests: everything stands still at this breath */
  still?: number

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    for (const n of ['bright', 'grow', 'near'] as const) this.set(n, 1)
    this.set('line', 0.58)
    this.begin()
    canvas.addEventListener('webglcontextlost', this.gone)
    canvas.addEventListener('webglcontextrestored', this.back)
  }

  private gone = (e: Event) => { e.preventDefault(); this.lost = true }
  private back = () => { this.lost = false; this.pictures.clear(); this.strip = this.linen = undefined; this.made = false; this.on = undefined; this.set('her', 0); this.begin(); this.wake() }

  // ── the chip ───────────────────────────────────────────────────────────────

  private begin() {
    const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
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
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(program, i)!; this.at[name.replace('[0]', '')] = gl.getUniformLocation(program, name) }
    ;['photo', 'maps', 'reel', 'linen'].forEach((name, i) => gl.uniform1i(this.at[name], i))
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  }

  private texture() {
    const { gl } = this, t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([24, 18, 15, 255]))
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }

  private fill(t: WebGLTexture, from: TexImageSource, small = false) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from)
    if (small) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) }
    if (typeof ImageBitmap !== 'undefined' && from instanceof ImageBitmap) from.close()
  }

  /** Have it ready before it is called. */
  ahead(ids: string[]) { ids.forEach((id) => this.picture(id)); this.tidy() }

  /** it is loaded, or it never will be */
  there(id: string) { return this.picture(id).state !== 'comes' }
  /** one can see it */
  has(id: string) { return this.picture(id).state === 'there' }

  private picture(id: string): Picture {
    const old = this.pictures.get(id)
    if (old) { this.pictures.delete(id); this.pictures.set(id, old); return old }
    const p: Picture = { state: drawn(id) ? 'comes' : 'none' }
    this.pictures.set(id, p)
    if (p.state === 'none') return p
    const maps = mapsOf(id), around = maps ? decode(maps) : undefined, mine = () => this.pictures.get(id) === p && !this.lost
    const put = (photo: TexImageSource, m?: TexImageSource) => {
      p.photo ??= this.texture()
      this.fill(p.photo, photo, true)
      if (!p.maps) { p.maps = this.texture(); if (m) this.fill(p.maps, m, true) }
      p.state = 'there'
      this.wake()
    }
    Promise.all([decode(large(id)), around]).then(([a, b]) => { if (mine()) put(a, b) })
      // no network and never loaded: the words guide alone, and it is asked for again next time
      .catch(() => { if (p.state === 'there') return; p.state = 'none'; setTimeout(() => { if (this.pictures.get(id) === p) this.pictures.delete(id) }, 4000); this.wake() })
    // on a slow line her small picture is there long before the large one: she comes softly, and turns sharp
    if (maps && !wholeOf(id)) setTimeout(() => {
      if (!mine() || p.state !== 'comes') return
      Promise.all([decode(small(id)), around]).then(([a, b]) => { if (mine() && p.state === 'comes') put(whereItIs(a, tileOf(id)), b) }).catch(() => { /* then she waits for the large one */ })
    }, SOON)
    return p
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

  measure(s: Size) {
    this.size = s
    this.dpr = Math.min(devicePixelRatio || 1, 3)
    this.canvas.width = Math.round(s.W * this.dpr)
    this.canvas.height = Math.round(s.H * this.dpr)
    this.draw()
    this.wake()
  }

  show(scene: Scene | undefined) {
    const was = this.scene
    this.scene = scene
    if (scene) this.rests = false
    if (scene && !was && !this.closing && !this.tile && !this.opening) { this.on = undefined; this.set('her', 0); this.set('dim', 0) }
    if (scene?.flash && !was?.flash) { this.set('flare', 1); this.to('flare', 0, 1.2, both) }
    // from page to page the camera glides up or down
    if (scene) for (const [n, x] of [['stand', scene.poster ? 1 : 0], ['lift', scene.lift ?? 0]] as const) if (was) this.to(n, x, 0.6, soft); else this.set(n, x)
    if (scene?.id) { this.picture(scene.id); this.tidy() }
    if (scene && this.opens) {
      this.opens = false
      const day = scene.night ? 0.5 : 1
      this.set('bright', LOW * day)
      this.to('bright', day, 0.9)
      if (scene.id) this.set('line', lineOf(scene.id))
      this.draw()
      this.seen(true)
    } else if (!this.opening) this.seen(!!scene || !!this.closing, was || !scene ? 0.12 : 0.28, scene && !was ? 0.12 : 0)
    this.wake()
  }

  /** The floor becomes a bed, and a floor again. Its linen is fetched when it is needed for the first time. */
  private makeBed(yes: boolean) {
    if (this.values.bed.to === (yes ? 1 : 0) || (yes && this.linen && !this.made)) return
    if (!yes || this.made) { this.to('bed', yes ? 1 : 0, 0.5); return }
    const t = this.linen = this.texture()
    decode(linen).then((a) => {
      if (this.linen !== t || this.lost) return
      const { gl } = this
      this.fill(t, a, true)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
      this.made = true
      this.wake()
      // no network and never loaded: she lies on the floor, and it is asked for again a little later
    }).catch(() => setTimeout(() => { if (this.linen === t) this.linen = undefined }, 5000))
  }

  private seen(yes: boolean, time = 0, later = 0) { Object.assign(this.canvas.style, { transition: time ? `opacity ${time}s ${later}s` : 'none', opacity: yes ? '1' : '0' }) }

  /** A picture of a list grows to the whole page: she stands exactly where she stood in it. `begin`: now it lies over the one in the list. */
  open(tile: Tile, id: string, begin: () => void) {
    if (calm) return
    this.opening = { tile, id, begin, waits: 0 }
    this.rests = false
    this.picture(id)
    this.wake()
  }

  private grows(dt: number): boolean {
    const o = this.opening!
    o.waits += dt
    if (o.lies !== undefined) {
      if ((o.lies += dt) < 0.09) return true
      this.opening = undefined
      this.to('grow', 1, 0.5, soft)
      o.begin()
      return true
    }
    if (this.picture(o.id).state === 'comes' && o.waits < 0.4) return true
    this.closing = undefined
    this.tile = o.tile
    this.on = { id: o.id, mirror: false, pose: 1, size: sizeOf(o.id) }
    this.set('stand', 0)
    this.set('lift', this.scene?.lift ?? 0)
    this.set('near', sizeOf(o.id) / zoomOf(o.id))
    this.set('line', lineOf(o.id)); this.set('lamp', 0); this.set('bed', 0)
    this.set('grow', 0); this.set('her', this.picture(o.id).state === 'there' ? 1 : 0); this.set('dim', 0); this.set('moving', 0); this.set('alive', 1)
    this.sighs = 0
    this.draw()
    this.seen(true, 0.09)
    o.lies = 0
    return true
  }

  /** And back into it. */
  shut(tile: Tile, done: () => void) {
    if (this.opening || !this.tile || calm) { this.forget(); done(); return }
    this.tile = tile
    this.closing = () => { this.forget(); done() }
    this.to('dim', 0, 0.2, both)
    this.to('grow', 0, 0.4, soft)
    this.wake()
  }

  /** The page is pulled away with a finger: 0 = there, 1 = gone. */
  pull(x: number) { if (this.tile) { this.set('grow', 1 - x * 0.8); this.wake() } }
  letGo() { this.to('grow', 1, 0.36, soft); this.wake() }
  /** The list it came from is gone: the page simply stays as large as it is. */
  forget() { this.tile = this.opening = this.closing = undefined; this.set('grow', 1); this.rests = !this.scene; this.seen(!this.rests, this.rests ? 0.24 : 0); this.wake() }

  /** Another colour for the room. It changes the way light does; `now`: it has been this one all along. */
  colour(tone: number[] | undefined, ground: number[], now?: boolean) {
    const was = blend(...this.paints, this.values.paint.v), to: Paint = { tone: tone ?? was.tone, on: tone ? 1 : 0, ground }
    this.paints = now ? [to, to] : [was.on ? was : { ...was, tone: to.tone }, to]
    this.set('paint', 0)
    this.to('paint', 1, now ? 0.001 : 0.6)
    this.wake()
  }

  /** Words come over her: the room goes down. */
  dim(x: number, time = 0) {
    if (Math.abs(this.values.dim.to - x) < 0.002) return
    if (time) this.to('dim', x, time)
    else this.set('dim', x)
    this.wake()
  }

  // ── one picture after the other ────────────────────────────────────────────

  private set(n: Name, v: number) { Object.assign(this.values[n], { v, from: v, to: v, t: 1, time: 1 }) }
  private to(n: Name, to: number, time: number, ease: Ease = both) {
    const x = this.values[n]
    if (x.to === to) return
    if (calm && n !== 'veil' && n !== 'glow') time = Math.min(time, 0.2)
    Object.assign(x, { from: x.v, to, t: 0, time, ease })
  }

  wake() {
    if (this.raf || this.lost) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    this.raf = 0
    const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.1)
    this.last = now
    if (this.lost) return
    const fast = this.step(dt)
    // she only breathes: half of the pictures are enough for the eye, and for the battery
    if (!this.rests && (fast || now - this.drawn > 30)) { this.draw(); this.drawn = now }
    if (fast || ((this.scene || this.closing) && !calm && document.visibilityState === 'visible') || this.scene?.run) this.raf = requestAnimationFrame(this.frame)
  }

  /** Lets time pass; true while something moves that needs every picture. */
  private step(dt: number): boolean {
    if (this.opening) return this.grows(dt)
    const m = this.scene?.run?.(), before = this.values.grow.t
    let moves = this.follow(m, dt)
    // it changes while nobody is there; a picture of a list lies on the floor
    if (this.scene || this.closing) this.makeBed(!this.closing && !!this.scene?.bed && (!this.on?.id || lies(this.on.id)))
    this.lights(m)
    const sun = m?.sun ?? this.scene?.sun ?? 0, far = sun - this.sun
    this.sun = Math.abs(far) < 0.003 ? sun : this.sun + far * (1 - Math.exp(-dt * (m ? 1.6 : 2.6)))
    if (this.sun !== sun) moves = true
    this.seenShare = Math.abs(this.share - this.seenShare) < 0.004 ? this.share : this.seenShare + (this.share - this.seenShare) * (1 - Math.exp(-dt * 2.4))
    this.sighs += dt
    for (const n of NAMES) {
      const x = this.values[n]
      if (x.t >= 1) continue
      x.t = Math.min(x.t + dt / Math.max(x.time, 0.001), 1)
      x.v = x.from + (x.to - x.from) * x.ease(x.t)
      if (n !== 'veil' && n !== 'glow') moves = true
    }
    if (before < 1 && this.values.grow.t >= 1) { const done = this.closing; if (done) done() }
    return moves
  }

  private filmFor(id: string | undefined) {
    if (id !== this.reelId) {
      this.reel?.close()
      this.reel = undefined
      this.reelId = id
      this.late = false
      if (id && filmOf(id) && canPlay() && !calm) loadTape(id).then((tape) => { if (this.reelId === id) { this.reel = new Reel(tape); this.wake() } }).catch(() => { /* never loaded and no network: the photograph guides */ })
    }
    return this.reel
  }

  /** Who is wanted, who is there, and how one becomes the other. */
  private follow(m: Moment | undefined, dt: number): boolean {
    const stay = this.scene?.stay ? this.on : undefined, id = m ? m.id : stay ? stay.id : this.scene?.id, mirror = !!(m ? m.mirror : stay ? stay.mirror : this.scene?.mirror), size = stay?.size ?? this.scene?.size ?? (id ? sizeOf(id) : 1), { her, bright } = this.values, day = this.scene?.night ? 0.5 : 1
    const f = id ? filmOf(id) : undefined, wants = f && m?.film !== undefined ? m.film : undefined
    const reel = this.on?.id === id || !this.on?.id || her.v === 0 ? this.filmFor(m ? id : undefined) : undefined
    let film = reel && wants !== undefined ? wants : undefined
    if (film !== undefined && reel!.shown < 0 && (this.late || (this.on?.id === id && her.v > 0.5 && !this.values.moving.to))) {
      const frame = reel!.want(film)
      if (frame) this.strike(frame)
      this.late = reel!.shown < 0
      if (this.late) film = undefined
    }
    const pose = film === undefined ? 1 : poseOf(f!, film), { on } = this
    if (!this.scene && !this.closing) return false
    if (this.closing) {
      // she goes back into the list the way she stands in it
      if (on && on.pose < 0.86) { if (her.v > 0.01) this.to('her', 0, 0.09, soft); else { on.pose = 1; this.set('moving', 0); this.set('alive', 1); this.sighs = 0; this.to('her', 1, 0.2, soft) } }
      return true
    }

    if (on && on.id === id && on.mirror === mirror && on.size === size && Math.abs(on.pose - pose) < 0.14) {
      on.pose = pose
      this.waits = 0
      if (id && this.picture(id).state === 'there') this.to('her', 1, 0.42, soft)
      if (bright.t >= 1 || bright.to === 0.04 * day) this.to('bright', day, 0.42, soft)
      if (film !== undefined) {
        const frame = reel!.want(film)
        if (frame) this.strike(frame)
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
    // the room that belongs to her changes sides in the dark; else only she does
    const turns = !!on?.id && !!id && on.mirror !== mirror && (wholeOf(id) > 0.5 || wholeOf(on.id) > 0.5), other = !turns || on.id !== id || on.size !== size || Math.abs(on.pose - pose) >= 0.14
    if (on?.id && her.v > 0) {
      if (turns) this.to('bright', 0.04 * day, 0.2, late)
      if (other) this.to('her', 0, 0.14, soft)
      if (turns ? bright.v > 0.04 * day + 0.004 || (other && her.v > 0.004) : her.v > 0.004) return true
    }
    // then she is looked for; the room waits, but not for a film that does not come
    const p = id ? this.picture(id) : undefined
    this.waits += dt
    if (p?.state === 'comes') return true
    if (film !== undefined && this.waits < 1.2) { const frame = reel!.want(film); if (frame) this.strike(frame); if (reel!.shown < 0) return true }
    this.waits = 0
    this.late = film !== undefined && reel!.shown < 0
    const plays = film !== undefined && !this.late
    // the room is empty: now the camera goes where she is seen from next
    const first = this.on === undefined
    this.on = { id, mirror, pose: this.late ? 1 : pose, size }
    if (first || (id && wholeOf(id) > 0.5)) this.set('lamp', mirror ? 1 : 0); else this.to('lamp', mirror ? 1 : 0, 0.9, both)
    if (id) { const near = size / zoomOf(id); if (first) { this.set('line', lineOf(id)); this.set('near', near) } else { this.to('line', lineOf(id), 0.42, soft); this.to('near', near, 0.42, soft) } }
    this.set('moving', plays ? 1 : 0)
    this.set('alive', plays ? 0 : 1)
    this.sighs = 0
    if (p?.state === 'there') { if (other || !on?.id) this.set('her', 0); this.to('her', 1, 0.42, soft) } else this.set('her', 0)
    this.to('bright', day, 0.42, soft)
    return true
  }

  private lights(m: Moment | undefined) {
    const h = m?.hold, hint = m?.hint, lit = this.scene?.lit, still = this.scene?.ring
    const ring = h ?? m?.ring ?? (still === undefined ? undefined : { t: still * 60, all: 60, parts: [], press: false })
    if (ring) {
      const kind = `${ring.all} ${ring.press ? partOf(ring)?.[0] : ''}`
      if (kind !== this.kind || ring.t < (this.hold?.t ?? 0) - 5) this.set('marks', 0)
      this.kind = kind
      this.to('marks', 1, 0.4)
    } else this.to('marks', 0, 0.2)
    this.hold = ring
    if (ring) this.lastHold = ring
    if (h) {
      if (h.all - h.t < 0.8) this.to('flare', 1, 0.8, both)
      this.share = 0.5 + 0.5 * h.t / h.all
      this.to('veil', 1, 1.8)
      this.to('glow', 1, 1.8)
      if (h.press) this.to('press', 1, 0.25)
      else this.to('press', 0, 1.2)
    } else {
      if (lit !== undefined) this.share = lit
      else if (hint) this.share = 0.42
      const end = this.scene?.flash
      this.to('veil', lit === undefined ? 0 : 0.55, end ? 1.2 : 0.5)
      this.to('glow', lit !== undefined ? 1 : hint ? 0.85 : 0, end ? 1.2 : lit === undefined && !hint ? 0.5 : 1.2)
      this.to('flare', 0, 0.16)
      this.to('press', 0, 0.3)
    }
    this.to('high', this.scene?.high ? 1 : 0, 0.3)
  }
  private lastHold?: Hold

  private strike(frame: VideoFrame) {
    this.strip ??= this.texture()
    this.part = Math.min((filmOf(this.reelId ?? '')?.size[1] ?? frame.displayHeight) / frame.displayHeight, 1)
    try {
      if (!this.pen) {
        this.fill(this.strip, frame)
        if (this.gl.getError() === this.gl.NO_ERROR) { frame.close(); return }
      }
    } catch { /* this phone cannot hand it over directly */ }
    if (!this.pen) { const c = document.createElement('canvas'); [c.width, c.height] = [frame.displayWidth, frame.displayHeight]; this.pen = c.getContext('2d', { alpha: false })! }
    this.pen.drawImage(frame, 0, 0)
    this.fill(this.strip, this.pen.canvas)
    frame.close()
  }

  draw() {
    const { gl, size: s, at, values: v } = this
    if (!s || this.lost) return
    const g = v.grow.v, z = this.on?.id ? zoomOf(this.on.id) : 1
    // the picture as large as the room, and as large as she is in it: both have the same place on the floor
    const small = ([x, y, w, h]: Rect, k: number): Rect => [x + w * (1 - k) / 2, y + h * 0.735 * (1 - k), w * k, h * k]
    const home: Rect = [s.fx, s.fy + (s.low - s.floor) * v.stand.v - v.lift.v, s.fw, s.fw * 1.5], mix = (a: Rect, b: Rect) => a.map((x, i) => x + (b[i] - x) * g) as Rect
    const t = this.tile, whole = small(home, v.near.v), room = t ? mix(small(t.film, 1 / z), whole) : whole, film = small(room, z), clip = t ? mix(t.clip, [0, 0, s.W, s.H]) : ([0, 0, s.W, s.H] as Rect)
    const night = this.scene?.night, paint = blend(...this.paints, v.paint.v), h = this.hold ?? this.lastHold, floor = room[1] + 0.735 * room[3]
    const press = v.press.v, x = Math.max(this.seenShare, press) * (1 - press) + press, k1 = 0.5 + 0.5 * Math.min(x / 0.45, 1), k2 = Math.min(Math.max((x - 0.15) / 0.85, 0), 1)
    const b = breath(this.still ?? this.sighs), glows = calm ? 1 : press > 0.02 ? 1 - press * 0.12 + press * 0.24 * Math.cos((h?.t ?? 0) * Math.PI) ** 2 : 1.04 - 0.24 * b
    // while something is pressed the whole half circle is only that: a few large pieces
    const part = h?.press ? partOf(h) : undefined, all = part ? part[1] - part[0] : h?.all ?? 1, over = h ? h.t - (part?.[0] ?? 0) : 0, step = part ? 1 : all / 60, n = part ? Math.max(Math.round(all), 1) : 60
    const p = this.on?.id ? this.pictures.get(this.on.id) : undefined
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    ;[p?.photo, p?.maps, this.strip, this.linen].forEach((tex, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex ?? null) })
    const one = (name: string, x: number) => gl.uniform1f(at[name], x), four = (name: string, x: Rect) => gl.uniform4f(at[name], ...x), three = (name: string, x: number[]) => gl.uniform3f(at[name], x[0], x[1], x[2])
    gl.uniform2f(at.page, s.W, s.H)
    one('dpr', this.dpr); one('corner', t ? t.corner * (1 - g) : 0); one('edgeless', t && !t.corner ? Math.min((1 - g) * 4, 1) : 0); one('flip', this.on?.mirror ? 1 : 0); one('goes', this.on?.id && goesOn(this.on.id) ? 1 : 0)
    four('film', film); four('clip', clip); four('room', room)
    one('line', v.line.v); one('same', this.on?.id ? 1 - Math.min(Math.abs(v.line.v - lineOf(this.on.id)) / 0.006, 1) : 0); one('whole', this.on?.id ? wholeOf(this.on.id) : 0); one('lamp', v.lamp.v)
    // the deeper she is, the more it pulls, and the brighter the light. A film that does not know the way of the muscle only has it at the end
    const pose = this.on?.pose ?? 1, follows = this.strip && this.part < 1 && filmOf(this.reelId ?? '')?.glow ? 1 : 0, pull = follows ? 0.45 + 0.55 * both(Math.min(Math.max(pose, 0), 1)) : both(Math.min(Math.max((pose - 0.86) / 0.13, 0), 1))
    one('her', p?.photo ? v.her.v : 0); one('moving', this.strip ? v.moving.v : 0); one('part', this.part); one('follows', follows); one('breathing', calm ? 0 : b * v.alive.v); one('reach', this.on?.id ? reachOf(this.on.id) : 0); const [wl, wr] = warmOf(this.on?.id ?? ''); one('warmLeft', wl); one('warmRight', wr)
    one('bright', v.bright.v); one('veil', v.veil.v); one('high', v.high.v * g); one('foot', g); one('top', s.st + 45); one('side', s.land ? 0.86 * g : 0); one('dim', v.dim.v)
    one('glow', v.glow.v * glows * (v.alive.v + (1 - v.alive.v) * pull)); one('early', k1); one('late', k2); one('flare', v.flare.v)
    four('arc', [s.fx + s.fw / 2, floor, 0.464 * s.fw, 1]); four('marks', [n, over / step, 8 * s.k * (part ? 1.6 : 1), v.marks.v])
    one('sun', this.sun); one('dusk', night ? 1 : 0); one('bed', v.bed.v)
    const parts = new Float32Array(16)
    if (!part) h?.parts.slice(0, 8).forEach(([a, z], i) => { parts[i * 2] = a / step; parts[i * 2 + 1] = z / step })
    gl.uniform2fv(at.press, parts)
    three('lit', night ? NIGHT.lit : LIT); three('ground', night ? NIGHT.ground : paint.ground); three('faint', INK)
    three('tone', paint.tone); one('toned', paint.on)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  close() {
    cancelAnimationFrame(this.raf)
    this.lost = true
    this.canvas.removeEventListener('webglcontextlost', this.gone)
    this.canvas.removeEventListener('webglcontextrestored', this.back)
    this.reel?.close()
  }
}
