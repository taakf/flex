import type { Figure } from './figure'

/* The moment between two frames, and her breathing in the end position.
   The moment between two frames. Fading from one to the other would show her twice. Instead every place of the picture goes its own way,
   as measured beforehand (the move maps). The graphics chip does it; where there is none, the caller fades. */

const PLACE = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
const COLOUR = `precision highp float;varying vec2 v;uniform sampler2D a,b,m;uniform vec4 c;uniform vec2 r,e;uniform float t;
void main(){vec2 f=(texture2D(m,c.xy+clamp(v,e,1.-e)*c.zw).rg-128./255.)*r;gl_FragColor=mix(texture2D(a,v-t*f),texture2D(b,v+(1.-t)*f),t);}`

/** the end picture `a`, the unlit muscle `b` laid over it by `k`, both moved by `t` of the way she goes while breathing in */
const ALIVE = `precision highp float;varying vec2 v;uniform sampler2D a,b,m;uniform vec4 c;uniform vec2 r,e;uniform float t,k;
void main(){vec2 q=v-t*(texture2D(m,c.xy+clamp(v,e,1.-e)*c.zw).rg-128./255.)*r;vec4 u=texture2D(b,q)*k;gl_FragColor=u+texture2D(a,q)*(1.-u.a);}`

interface Slot { key: string; tex: WebGLTexture; used: number }
type At = (name: string) => WebGLUniformLocation | null
interface Chip { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; use: (alive: boolean) => At; frames: Slot[]; maps: Slot[]; ends: Slot[] }

/** undefined: not tried yet, null: there is none */
let chip: Chip | null | undefined
let tries = 0
let now = 0

function start(): Chip | null {
  if (++tries > 4 || typeof document === 'undefined') return null
  const canvas = document.createElement('canvas'), pen = document.createElement('canvas').getContext('2d')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl || !pen) return null
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  const programs = [COLOUR, ALIVE].map((colour) => {
    const program = gl.createProgram()
    for (const [kind, text] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, colour]] as const) {
      const s = gl.createShader(kind)!
      gl.shaderSource(s, text)
      gl.compileShader(s)
      gl.attachShader(program, s)
    }
    gl.bindAttribLocation(program, 0, 'p')
    gl.linkProgram(program)
    return program
  })
  if (programs.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) return null
  const use = (alive: boolean): At => {
    const program = programs[alive ? 1 : 0], at: At = (name) => gl.getUniformLocation(program, name)
    gl.useProgram(program)
    gl.uniform1i(at('a'), 0)
    gl.uniform1i(at('b'), 1)
    gl.uniform1i(at('m'), 2)
    return at
  }
  // the phone took the chip away while the app was in the background: begin anew next time
  canvas.addEventListener('webglcontextlost', () => { if (chip?.canvas === canvas) chip = undefined })
  return { gl, canvas, pen, use, frames: [], maps: [], ends: [] }
}

/** The picture under this key on the chip; the one not used for longest makes room. */
function load({ gl }: Chip, slots: Slot[], most: number, key: string, unit: number, read: () => TexImageSource, see: boolean) {
  gl.activeTexture(gl.TEXTURE0 + unit)
  let s = slots.find((x) => x.key === key)
  if (s) gl.bindTexture(gl.TEXTURE_2D, s.tex)
  else {
    if (slots.length < most) slots.push((s = { key, tex: gl.createTexture(), used: 0 }))
    else s = slots.reduce((a, b) => (a.used < b.used ? a : b))
    s.key = key
    gl.bindTexture(gl.TEXTURE_2D, s.tex)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, see)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, read())
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  }
  s.used = ++now
}

/** The chip, with a canvas of this size, if there is one. */
function ready(w: number, h: number): Chip | undefined {
  if (chip === undefined) chip = start()
  if (!chip || chip.gl.isContextLost()) return undefined
  const { gl, canvas } = chip
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
  return chip
}

/** Which cell of the move map, how far it reaches, and how much of the way. */
function draw({ gl, canvas }: Chip, at: At, map: HTMLImageElement, move: number[], i: number, [rx, ry]: number[], t: number) {
  const [gw, gh, cols] = move, W = map.naturalWidth, H = map.naturalHeight
  gl.uniform4f(at('c'), ((i % cols) * gw) / W, (Math.floor(i / cols) * gh) / H, gw / W, gh / H)
  gl.uniform2f(at('r'), (rx * 255) / 127, (ry * 255) / 127)
  gl.uniform2f(at('e'), 0.5 / gw, 0.5 / gh)
  gl.uniform1f(at('t'), t)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  return canvas
}

/** She at `t` (0 to 1) between frame i and the next one, or nothing if the chip cannot do it. `cut` draws one frame onto a canvas of w × h. */
export function between(f: Figure, i: number, t: number, w: number, h: number, cut: (g: CanvasRenderingContext2D, k: number) => void): HTMLCanvasElement | undefined {
  const map = f.move, m = f.meta.move
  const chip = map && m && ready(w, h)
  if (!chip) return undefined
  const { pen } = chip
  if (pen.canvas.width !== w || pen.canvas.height !== h) { pen.canvas.width = w; pen.canvas.height = h }
  const frame = (k: number) => () => { pen.globalCompositeOperation = 'copy'; cut(pen, k); return pen.canvas }
  load(chip, chip.frames, 3, `${f.meta.v} ${i}`, 0, frame(i), true)
  load(chip, chip.frames, 3, `${f.meta.v} ${i + 1}`, 1, frame(i + 1), true)
  load(chip, chip.maps, 2, f.meta.v, 2, () => map, false)
  return draw(chip, chip.use(false), map, m, i, m.slice(3), t)
}

/** She in the end position, breathed in by `t` (0 to 1): chest and belly go up, what lies on the mat stays. `unlit` = how little the working muscle shows. */
export function breathing(f: Figure, t: number, unlit: number): HTMLCanvasElement | undefined {
  const map = f.move, m = f.meta.move, air = f.meta.air, w = f.hot.naturalWidth, h = f.hot.naturalHeight
  const chip = map && m && air && ready(w, h)
  if (!chip) return undefined
  load(chip, chip.ends, 2, `${f.meta.v} hot`, 0, () => f.hot, true)
  load(chip, chip.ends, 2, `${f.meta.v} warm`, 1, () => f.warm, true)
  load(chip, chip.maps, 2, f.meta.v, 2, () => map, false)
  const at = chip.use(true)
  chip.gl.uniform1f(at('k'), unlit)
  return draw(chip, at, map, m, f.meta.n - 1, air, t)
}
