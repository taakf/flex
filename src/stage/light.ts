/* What the graphics chip does for every point of the page: the empty room, her in it, the light in the muscle, and the half circle of seconds
   that stands on the floor behind her. All of it in one go, so nothing ever lies on top of anything by accident. */

export const VERT = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`

export const FRAG = `#version 300 es
precision highp float;
precision highp int;
// everything in points of the page; pictures as left, top, width, height
uniform vec2 page;
uniform float dpr, corner, flip;
uniform vec4 film, clip, room;
// how much of her is there, how much of that is the film, how far she has breathed in, and how far that moves her
uniform float her, moving, breathing, reach;
// the share of a film picture that is the picture; below it lies her outline, a quarter of the size. 1: an older film without it
uniform float part;
// the lamp, the dark that comes down for a hold, the shade above (top: where the buttons there end), beside, and over everything
uniform float bright, veil, high, top, side, dim;
// the colour of the room, and how much of it there is: the wall and the floor take it on, she does not
uniform vec3 tone;
uniform float toned;
// the light in the muscle: is it on, its two stages, and one flash at the end
uniform float glow, early, late, flare;
// the half circle: middle, floor, radius, how much of it is there; marks: how many gaps, how many are lit, every so many a long one, strength
uniform vec4 arc, marks;
uniform vec2 press[8];
uniform vec3 lit, faint, ground;
uniform sampler2D wall, photo, maps, reel;
out vec4 color;

const float PI = 3.14159265;
float box(vec2 p, vec4 r, float c) { vec2 h = r.zw * .5, d = abs(p - r.xy - h) - h + c; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - c; }
vec3 dodge(vec3 b, vec3 s) { return min(vec3(1.), b / max(1. - s, 1e-3)); }
vec3 screen(vec3 b, vec3 s) { return b + s - b * s; }
vec3 painted(vec3 x) { return mix(x, dot(x, vec3(.3, .59, .11)) * tone, toned); }
// one grey picture holds five: her outline on the left, on the right the muscle, the light around it, and the two directions of her breath
vec2 at(vec2 q, vec2 tile) { return vec2(.5, 0.) + (tile + clamp(q, .003, .997) * vec2(.25, .5)); }
float outline(vec2 q, float blur) { return textureLod(maps, clamp(q, .002, .998) * vec2(.5, 1.), blur).r; }

// her outline at q (k: the same place in the photograph, that breathes), softer the larger blur. While she moves the film knows better where she is
float shade(vec2 q, vec2 k, float blur) {
  float still = outline(k, blur);
  if (moving <= 0. || part > .99) return still;
  vec2 d = vec2(.0028, .0019) * exp2(blur);
  float film = 0.;
  for (int i = 0; i < 4; i++) film += texture(reel, vec2(0., part) + clamp(q + d * vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.), .004, .996) * vec2(.25, 1. - part)).r;
  return mix(still, film * .25, moving);
}

// marks at p: x = how much of one is here, y = how much of it is lit
vec2 ticks(vec2 p, float soft) {
  vec2 d = vec2(p.x - arc.x, arc.y - p.y);
  float r = length(d);
  if (r > arc.z + 4. + soft || r < arc.z - 26. - soft) return vec2(0.);
  float n = marks.x, u = (PI - atan(max(d.y, 0.), d.x)) / PI * n, i = clamp(floor(u + .5), 0., n), a = PI * (1. - i / n);
  vec2 dir = vec2(cos(a), sin(a));
  float len = marks.z > 0. && mod(i + .5, marks.z) < 1. ? 14. : 9.;
  for (int k = 0; k < 8; k++) if (press[k].y > 0. && i >= press[k].x && i <= press[k].y) len = 20.;
  float along = dot(d, dir), across = dot(d, vec2(-dir.y, dir.x)), q = clamp(along, arc.z - len, arc.z);
  float here = clamp((.9 - length(vec2(along - q, across))) / soft + .5, 0., 1.) * clamp(arc.w * (n + 5.) - i, 0., 1.);
  return vec2(here, clamp(marks.y - i, 0., 1.));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, page.y * dpr - gl_FragCoord.y) / dpr;
  float shape = clamp(.5 - box(p, clip, corner) * dpr, 0., 1.);
  if (shape <= 0.) { color = vec4(0.); return; }

  // the empty room is as wide as the page, she is as wide as her film; the floor of both is the same line
  vec2 r = (p - room.xy) / room.zw, q = (p - film.xy) / film.zw;
  if (flip > .5) { r.x = 1. - r.x; q.x = 1. - q.x; }
  vec3 c = painted(texture(wall, clamp(r, .001, .999)).rgb), deep = painted(vec3(.0235, .0157, .0118));
  bool inside = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.;
  // beside and above her picture its own wall and floor go on, softer the further away
  if (!inside && her > 0.) {
    vec2 e = clamp(q, vec2(.004), vec2(.996));
    c = mix(c, painted(textureLod(photo, e, clamp(length((q - e) * film.zw) / film.z * 45., 0., 5.5)).rgb), her);
  }
  if (inside && her > 0.) {
    vec2 b = vec2(textureLod(maps, at(q, vec2(0., .5)), 0.).r, textureLod(maps, at(q, vec2(.25, .5)), 0.).r) - .498;
    vec2 k = q - b * 2. * reach * breathing / vec2(1248., 1872.);
    vec3 she = texture(photo, k).rgb;
    if (moving > 0.) she = mix(she, texture(reel, vec2(q.x, min(q.y, .999) * part)).rgb, moving);
    if (toned > 0.) she = mix(painted(she), she, smoothstep(.18, .78, shade(q, k, .4)));
    c = mix(c, she, her);
    // the dark for a hold; the same line stands below for the wall beside her picture
    c = mix(c, deep, veil * mix(.55, .22, shade(q, k, 3.)));

    if (glow > 0.) {
      // on skin a warm light from inside, under cloth only embers, and a rim that spills onto the skin beside the cloth
      float here = min(outline(k, .6), shade(q, k, .6)), lum = dot(textureLod(photo, k, 2.).rgb, vec3(.3, .59, .11)), skin = clamp((lum - .10) / .16, 0., 1.) * here;
      float m = texture(maps, at(k, vec2(0.))).r, w = texture(maps, at(k, vec2(.25, 0.))).r;
      float wide = pow(max(m, .75 * w) * skin, 1.15), core = pow(max(m, .55 * w) * skin, 2.4), embers = pow(m * here * (1. - skin), 1.7);
      float g = glow * her;
      c = mix(c, dodge(c, vec3(.643, .361, .157)), clamp(max(core * early, wide * late) * g * (1. + flare * .5), 0., 1.));
      c = screen(c, vec3(1., .478, .188) * clamp(wide * (.46 * late + .22 * flare) * g, 0., 1.));
      c = screen(c, vec3(1., .698, .431) * clamp(core * (.20 * early + .42 * late + .35 * flare) * g, 0., 1.));
      c = screen(c, vec3(.659, .173, .047) * clamp(embers * (.08 * early + .22 * late + .2 * flare) * g, 0., 1.));
    }
  }
  else c = mix(c, deep, veil * .55);
  c *= bright;

  if (arc.w > 0.) {
    float free = 1. - smoothstep(.04, .42, inside ? shade(q, q, 1.2) * her : 0.);
    vec2 t = ticks(p, 1. / dpr);
    c = mix(c, mix(faint, lit, t.y), t.x * marks.w * mix(.2, 1., t.y) * free);
    // a trace of it on the polished floor
    if (p.y > arc.y) {
      vec2 m = ticks(vec2(p.x, 2. * arc.y - p.y), 5.);
      c += lit * m.x * m.y * .10 * marks.w * exp(-(p.y - arc.y) / 34.) * free;
    }
    // and a breath of light around the lit ones
    float d = length(vec2(p.x - arc.x, arc.y - p.y)) - arc.z + 5., u = (PI - atan(max(arc.y - p.y, 0.), p.x - arc.x)) / PI * marks.x;
    if (p.y < arc.y + 6.) c += lit * exp(-d * d / 90.) * .045 * marks.w * smoothstep(0., 2., marks.y - u) * free;
  }

  // into the ground: below her, above for the clock of the phone, beside her when the phone lies on its side
  float low = clamp((q.y - .56) / .41, 0., 1.);
  c = mix(c, ground, low);
  c = mix(c, ground, side * (1. - smoothstep(.36, .68, p.x / page.x)));
  // the shade above is for the wall; she keeps her light, except behind the clock
  float hers = inside && her > 0. ? shade(q, q, 1.) * her * smoothstep(top - 66., top - 40., p.y) : 0.;
  c *= 1. - high * (1. - .7 * hers) * (.34 * clamp(1. - p.y / (top + 120.), 0., 1.) + .42 * (1. - smoothstep(top - 26., top + 46., p.y)));
  c = mix(c, ground, dim);
  // a little grain, always the same: without it the dark wall has steps
  c += (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014 * (1. - low * .8);
  color = vec4(c, 1.) * shape;
}`
