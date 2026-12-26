import type { Film } from './store'

/* Puts a picture of the film together: she, the shadow she throws, and the lit muscle. The room and the mat are not in it: they are the page's own. */

const PLACE = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
/** `y` = where the layers begin (she, mask, strip) and how high they are, as shares of the file; `s` = the strip's part of the width; `e` = half a pixel */
const COLOUR = `precision highp float;varying vec2 v;uniform sampler2D a,b;uniform vec3 y;uniform float s,t,k;uniform vec2 e;
vec4 look(sampler2D f){float q=clamp(v.y,e.y,1.-e.y);vec3 c=texture2D(f,vec2(v.x,q*y.x)).rgb;float m=smoothstep(.05,.95,texture2D(f,vec2(v.x,y.x+q*y.x)).g);
vec2 w=vec2(clamp(v.x,e.x*4.,1.-e.x*4.)*s,2.*y.x+clamp(v.y,e.y*4.,1.-e.y*4.)*y.y);float d=clamp((1.-texture2D(f,w).g/.75-.025)*1.03,0.,1.),h=texture2D(f,w+vec2(s,0.)).g*k;
c=mix(c,min(vec3(1.,.44,.15)*(.45+c*.9),1.),h*.8);return vec4(c*m,m+d*(1.-m));}
void main(){vec4 n=look(a);gl_FragColor=t<1.?mix(look(b),n,t):n;}`

export interface Light { show: (frame: VideoFrame, cut: boolean) => void; draw: (melt: number, glow: number) => void; lost: () => boolean; close: () => void }

export function light(canvas: HTMLCanvasElement, f: Film): Light | undefined {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) return undefined
  const [w, h] = f.size, H = 2 * h + Math.ceil(f.strip[1] / 16) * 16
  canvas.width = w
  canvas.height = h
  gl.viewport(0, 0, w, h)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const program = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, COLOUR]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.bindAttribLocation(program, 0, 'p')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined
  gl.useProgram(program)
  const at = (n: string) => gl.getUniformLocation(program, n)
  gl.uniform1i(at('a'), 0)
  gl.uniform1i(at('b'), 1)
  gl.uniform3f(at('y'), h / H, f.strip[1] / H, 0)
  gl.uniform1f(at('s'), f.strip[0] / w)
  gl.uniform2f(at('e'), 0.5 / w, 0.5 / h)
  const T = at('t'), K = at('k')
  let tex = [0, 1].map(() => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  })
  // where the chip cannot take a picture straight from the decoder it goes over a canvas
  let pen: CanvasRenderingContext2D | null | undefined
  const give = (frame: VideoFrame) => {
    if (pen === undefined) {
      gl.getError()
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame); if (!gl.getError()) return } catch { /* not here */ }
      const c = document.createElement('canvas')
      c.width = frame.displayWidth
      c.height = frame.displayHeight
      pen = c.getContext('2d')
      canvas.dataset.over = 'canvas'
    }
    if (pen === null) return
    pen!.drawImage(frame, 0, 0)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen!.canvas)
  }
  return {
    show(frame, cut) {
      if (cut) tex = [tex[1], tex[0]]
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, tex[1])
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[0])
      if (pen === undefined || pen) give(frame)
    },
    draw(melt, glow) {
      gl.uniform1f(T, melt)
      gl.uniform1f(K, glow)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    lost: () => gl.isContextLost(),
    close() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
