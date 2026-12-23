import type { Figure } from './figure'

/* The moment between two frames. Fading from one to the other would show her twice. Instead every place of the picture goes its own way,
   as measured beforehand (the move maps). The graphics chip does it; where there is none, the caller fades. */

const PLACE = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
const COLOUR = `precision highp float;varying vec2 v;uniform sampler2D a,b,m;uniform vec4 c;uniform vec2 r,e;uniform float t;
void main(){vec2 f=(texture2D(m,c.xy+clamp(v,e,1.-e)*c.zw).rg-128./255.)*r;gl_FragColor=mix(texture2D(a,v-t*f),texture2D(b,v+(1.-t)*f),t);}`

interface Slot { key: string; tex: WebGLTexture; used: number }
interface Chip { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; at: (name: string) => WebGLUniformLocation | null; frames: Slot[]; maps: Slot[] }

/** undefined: not tried yet, null: there is none */
let chip: Chip | null | undefined
let tries = 0
let now = 0

function start(): Chip | null {
  if (++tries > 4 || typeof document === 'undefined') return null
  const canvas = document.createElement('canvas'), pen = document.createElement('canvas').getContext('2d')
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl || !pen) return null
  const program = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, COLOUR]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  const at = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform1i(at('a'), 0)
  gl.uniform1i(at('b'), 1)
  gl.uniform1i(at('m'), 2)
  // the phone took the chip away while the app was in the background: begin anew next time
  canvas.addEventListener('webglcontextlost', () => { if (chip?.canvas === canvas) chip = undefined })
  return { gl, canvas, pen, at, frames: [], maps: [] }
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

/** She at `t` (0 to 1) between frame i and the next one, or nothing if the chip cannot do it. `cut` draws one frame onto a canvas of w × h. */
export function between(f: Figure, i: number, t: number, w: number, h: number, cut: (g: CanvasRenderingContext2D, k: number) => void): HTMLCanvasElement | undefined {
  const map = f.move, m = f.meta.move
  if (!map || !m) return undefined
  if (chip === undefined) chip = start()
  if (!chip || chip.gl.isContextLost()) return undefined
  const { gl, canvas, pen, at } = chip, [gw, gh, cols, rx, ry] = m
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = pen.canvas.width = w
    canvas.height = pen.canvas.height = h
    gl.viewport(0, 0, w, h)
  }
  const frame = (k: number) => () => { pen.globalCompositeOperation = 'copy'; cut(pen, k); return pen.canvas }
  load(chip, chip.frames, 3, `${f.meta.v} ${i}`, 0, frame(i), true)
  load(chip, chip.frames, 3, `${f.meta.v} ${i + 1}`, 1, frame(i + 1), true)
  load(chip, chip.maps, 2, f.meta.v, 2, () => map, false)
  const W = map.naturalWidth, H = map.naturalHeight
  gl.uniform4f(at('c'), ((i % cols) * gw) / W, (Math.floor(i / cols) * gh) / H, gw / W, gh / H)
  gl.uniform2f(at('r'), (rx * 255) / 127, (ry * 255) / 127)
  gl.uniform2f(at('e'), 0.5 / gw, 0.5 / gh)
  gl.uniform1f(at('t'), t)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  return canvas
}
