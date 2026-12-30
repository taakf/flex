/* What the graphics chip does for every point of the stage: her, cut out, with the shade she throws, the muscle that is stretched, and a bed below her
   for whoever wants one. Around her it is see-through: the ground is the colour of the page. */

export const VERT = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`

export const FRAG = `#version 300 es
precision highp float;
precision highp int;
// in points of the page: how large the stage is, and where the whole photograph lies on it (left, top, width, height)
uniform vec2 stage;
uniform vec4 pic;
uniform float dpr, flip;
// how much of her is there, how much of that is the film; how far she has breathed in, and how far that moves her
uniform float her, moving, breathing, reach;
// the muscle: is it lit, and is something pressed
uniform float glow, press;
// how bright she is on this ground, and how dark her shade
uniform vec2 look;
uniform float dark;
// the bed: is it there, where its place lies (as pic), and the colour of its linen
uniform float bed;
uniform vec4 room;
uniform vec3 cloth;
// the film: its picture, the one before that, and how much of the newer one is seen
uniform float blend;
// how much light is taken away or given, so she stays as bright as in the photograph all the way
uniform float tone;
uniform sampler2D photo, maps, reel, linen, past;
out vec4 color;

// the picture beside a photograph: how much of each point is she, and below it six small ones: shade, muscle, the light around it, her breath across and down, her outline
const float HIGH = 1872. / 2184.;
float still(vec2 q, float i) { return textureLod(maps, vec2((i + clamp(q.x, .006, .994)) / 6., HIGH + clamp(q.y, .004, .996) * (1. - HIGH)), 0.).r; }
// a picture of a film: her colours, how much of each point is she, and four small ones: shade, muscle, light, outline
const float ONE = 1088. / 2448.;
float film(vec2 q, float i) { vec2 k = vec2((i + clamp(q.x, .006, .994)) / 4., 2. * ONE + clamp(q.y, .004, .996) * (1. - 2. * ONE)); float a = textureLod(reel, k, 0.).r; return blend >= 1. ? a : mix(textureLod(past, k, 0.).r, a, blend); }
vec4 cut(sampler2D t, vec2 q, float v) { float a = smoothstep(.02, .98, textureLod(t, vec2(q.x, ONE + v), 0.).r); return vec4(textureLod(t, vec2(q.x, v), 0.).rgb * a, a); }
float both(vec2 q, float i) { return moving <= 0. ? still(q, i) : moving >= 1. ? film(q, i) : mix(still(q, i), film(q, i), moving); }

const vec3 L = vec3(.3, .59, .11);

// a bed seen from the side: its top, its near edge, and what hangs down there. x: how much of it is here
vec4 bedAt(vec2 r, float px) {
  const float BACK = .60, EDGE = .787, LOW = .850;
  float in_ = smoothstep(-.8 * px, .8 * px, r.y - BACK);
  if (in_ <= 0.) return vec4(0.);
  float top = clamp((r.y - BACK) / (EDGE - BACK), 0., 1.), v = r.y < EDGE ? .02 + .46 * top : .5 + .5 * (r.y - EDGE) / .16;
  float l = dot(textureLod(linen, vec2(r.x * 1.1, clamp(v, .004, .990) * .6667), r.y < EDGE ? .6 : 1.4).rgb, L) / .46;
  vec3 c = cloth * (r.y < EDGE ? .93 + .07 * top + .22 * (l - 1.) : mix(1., .84, smoothstep(0., .012, r.y - EDGE)) * (.90 + .16 * l));
  return vec4(c, in_ * (1. - smoothstep(EDGE + .015, LOW, r.y)));
}
// its one pillow leans at the far end of it
vec4 pillowAt(vec2 r, float px) {
  const float WIDE = .34, HIGH_ = WIDE / 1.59 / 1.5;
  vec2 t = vec2((r.x - .66) / WIDE, 1. - (.617 - r.y) / HIGH_);
  if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) return vec4(0.);
  vec2 at = clamp(t, .006, .994) * vec2(.5, .3333);
  float l = dot(textureLod(linen, vec2(0., .6667) + at, 1.).rgb, L) / .62, a = textureLod(linen, vec2(.5, .6667) + at, 1.).r;
  return vec4(cloth * mix(1.03, .92, smoothstep(.45, 1., t.y)) * (.80 + .20 * l), smoothstep(.25, .75, a));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, stage.y * dpr - gl_FragCoord.y) / dpr, q = (p - pic.xy) / pic.zw;
  if (flip > .5) q.x = 1. - q.x;
  vec4 o = vec4(0.);
  float falls = 1.;
  if (bed > 0.) {
    vec2 r = (p - room.xy) / room.zw; float px = 1. / (room.w * dpr);
    vec4 b = bedAt(r, px), k = pillowAt(r, px);
    o = vec4(b.rgb * b.a, b.a) * (1. - k.a) + vec4(k.rgb * k.a, k.a);
    // to both sides it goes on past the edge of the screen; below it ends in the ground
    o *= bed;
    falls = mix(1., 1.25, bed);
  }
  if (her > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    // she breathes: her photograph moves a little, most where her chest is
    vec2 way = breathing > 0. ? vec2(still(q, 3.), still(q, 4.)) - .498 : vec2(0.), k = q - way * 2. * reach * breathing / vec2(1248., 1872.);
    vec3 c = vec3(0.); float a = 0.;
    if (moving < 1.) { a = texture(maps, vec2(k.x, clamp(k.y, .001, .999) * HIGH)).r; c = texture(photo, k).rgb * a; }
    if (moving > 0.) {
      float v = clamp(q.y, .0006, .9994) * ONE;
      vec4 f = cut(reel, q, v);
      if (blend < 1.) f = mix(cut(past, q, v), f, blend);
      f.rgb = min(f.rgb * tone, vec3(f.a));
      c = mix(c, f.rgb, moving); a = mix(a, f.a, moving);
    }
    // a file never says exactly nothing
    a = clamp((a - .012) / .976, 0., 1.);
    // what is hardly dark at all is left out: its end would be seen as an edge
    float s0 = both(q, 0.), s = clamp(s0 * smoothstep(.015, .20, s0) * dark * falls, 0., 1.) * her * smoothstep(0., .05, min(q.x, 1. - q.x)) * smoothstep(0., .04, 1. - q.y);
    o = vec4(o.rgb * (1. - s), s + o.a * (1. - s));
    if (a > 0.) {
      c /= max(a, .004);
      c = pow(clamp(c, 0., 1.), vec3(look.x)) * look.y;
      if (glow > 0.) {
        // where it pulls the skin turns warm and red, black cloth only a little: its folds stay
        float m = both(q, 1.), w = both(q, 2.), l = dot(c, L), skin = smoothstep(.10, .34, l), g = clamp(max(m, mix(.16, .62, skin) * w), 0., 1.);
        g = smoothstep(.06, .92, g) * glow;
        vec3 lit = mix(vec3(1., .17, .13) * (.46 + .80 * l), vec3(1., .45, .36) * (.42 + .78 * l), skin);
        c = mix(c, lit, g * mix(.40, .66, skin) * (1. + .16 * press));
      }
      a *= her;
      o = vec4(min(c, 1.) * a + o.rgb * (1. - a), a + o.a * (1. - a));
    }
  }
  color = o;
}`