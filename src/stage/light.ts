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
// a picture that has no edges in its list has none on its way out of it either
uniform float edgeless;
// the bed she uses runs out of her picture on the left: it goes on from there, a little past it
uniform float goes;
uniform vec4 film, clip, room;
// where the wall meets the floor, as a share of the picture; is that where it is in her photograph, too; and does she need the room of her photograph (a wall beside her, a machine)
uniform float line, same, whole, foot;
// on which side the lamp stands, 0 left to 1 right: it goes over when she turns round, so that it always lights her as in her photograph
uniform float lamp;
// how much of her is there, how much of that is the film, how far she has breathed in, and how far that moves her
uniform float her, moving, breathing, reach;
// how warm the lamp of the photograph is at its left and at its right
uniform float warmLeft, warmRight;
// the share of a film picture that is the picture; below it lies her outline, a quarter of the size. 1: an older film without it
uniform float part;
// that film also knows where the muscle is while she moves: then the light goes along with her
uniform float follows;
// the lamp, the dark that comes down for a hold, the shade above (top: where the buttons there end), beside, and over everything
uniform float bright, veil, high, top, side, dim;
// how far the session is: from nothing over a low glow behind her to a whole sunrise. dusk: in bed at night the room is darker than she is
uniform float sun, dusk;
// the colour of the room, and how much of it there is: the wall and the floor take it on, she does not
uniform vec3 tone;
uniform float toned;
// the light in the muscle: is it on, its two stages, and one flash at the end
uniform float glow, early, late, flare;
// the half circle: middle, floor, radius, how much of it is there; marks: how many seconds, how many are over, how thick, strength
uniform vec4 arc, marks;
uniform vec2 press[8];
uniform vec3 lit, faint, ground;
// she is in bed: how much of the floor is a bed, and its linen (first third its flat top, second third the front that hangs down, last third its pillow and the outline of that)
uniform float bed;
uniform sampler2D photo, maps, reel, linen;
out vec4 color;

const float PI = 3.14159265;
float box(vec2 p, vec4 r, float c) { vec2 h = r.zw * .5, d = abs(p - r.xy - h) - h + c; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - c; }
vec3 dodge(vec3 b, vec3 s) { return min(vec3(1.), b / max(1. - s, 1e-3)); }
vec3 screen(vec3 b, vec3 s) { return b + s - b * s; }
// linen keeps a little of its own colour in every room
float own = 0.;
vec3 painted(vec3 x) { return mix(x, dot(x, vec3(.3, .59, .11)) * tone, toned * (1. - own)); }
// the one room, as a formula: a wall with one lamp on it, and a dark floor that mirrors it a little. u: across, a: how high above the floor, d: how far in front of the wall
// (studio/oneroom.py lays her photographs into exactly the same room)
float hill(float u, float a, vec4 s) { vec2 x = (vec2(u, a) - s.xy) / s.zw; return exp(-dot(x, x)); }
vec3 wallAt(float u, float a) {
  return vec3(0.0788, 0.0664, 0.0581)
    + vec3(0.2376, 0.1379, 0.0653) * hill(u, a, vec4(0.0466, 0.2812, 0.3391, 0.2488))
    + vec3(0.1983, 0.1329, 0.1020) * hill(u, a, vec4(0.3895, 0.2594, 0.4441, 0.2943))
    + vec3(0.1071, 0.0594, 0.0301) * hill(u, a, vec4(0.2709, 0.0223, 0.4498, 0.0437));
}
vec3 floorAt(float u, float d) {
  float x = (u - 0.12) / 0.42;
  return (0.0314 + 0.0451 * (1. - exp(-d / 0.22)) + 0.0157 * exp(-x * x)) * vec3(1.1300, 0.9700, 0.8000) + wallAt(u, d * 1.15) * 0.13 * exp(-d / 0.15);
}
vec3 empty(vec2 r) { float a = line - r.y; return mix(wallAt(r.x, max(a, 0.)), floorAt(r.x, max(-a, 0.)), smoothstep(-.0085, .0085, -a)); }
// in bed the same wall, and before it a bed that goes on to both sides. Its near edge lies a little in front of her
const float EDGE = .795;
vec3 bedAt(vec2 r) {
  float d = r.y - line, v = r.y < EDGE ? .5 * d / (EDGE - line) : .5 + .5 * (r.y - EDGE) / .16, x = (r.x - .40) / .50;
  vec3 cloth = textureGrad(linen, vec2(r.x, clamp(v, .004, .992) * .6667), vec2(1. / (room.z * dpr), 0.), vec2(0., (r.y < EDGE ? .5 / (EDGE - line) : 3.1) * .6667 / (room.w * dpr))).rgb;
  // the lamp stands at the front left; towards the wall and over the near edge its light falls off
  float light = (.40 + .60 * exp(-x * x)) * (.42 + .58 * smoothstep(-.01, .13, d)) * mix(1., .16, smoothstep(EDGE - .03, EDGE + .055, r.y));
  // sand coloured, not brown; its folds a little deeper than the photograph has them
  float l = dot(cloth, vec3(.3, .59, .11));
  return mix(l * vec3(1.19, 1., .81), cloth, .30) * pow(l / .46, .9) * .80 * light + vec3(.012, .009, .007);
}
// its one pillow leans on the wall, far behind her, and never where she lies. a: how much of it is here, and in front of that how dark it makes what lies behind it
vec4 pillowAt(vec2 r, float turned, out float dark) {
  const float WIDE = .34;
  float high = WIDE / 1.59 * room.z / room.w;
  vec2 t = vec2((r.x - .655) / WIDE, 1. - (line + .017 - r.y) / high);
  dark = 0.;
  if (t.x < -.2 || t.x > 1.2 || t.y < -.2 || t.y > 1.25) return vec4(0.);
  vec2 u = vec2(turned > .5 ? 1. - t.x : t.x, t.y), a = vec2(.5, .6667), one = vec2(.5, .3333);
  bool in_ = t.x > .0 && t.x < 1. && t.y > .0 && t.y < 1.;
  // the shade it throws: on the linen below it, and softly on the wall away from the lamp
  for (int i = 0; i < 8; i++) { float w = float(i) * .7854; vec2 s = u + vec2(turned > .5 ? .035 : -.035, -.05) + vec2(cos(w), sin(w)) * vec2(.05, .08); if (s.x > .0 && s.x < 1. && s.y > .0 && s.y < 1.) dark += textureLod(linen, a + clamp(s, .01, .99) * one, 3.).r / 8.; }
  if (!in_) return vec4(0.);
  vec2 dx = vec2(.5 / (WIDE * room.z * dpr), 0.), dy = vec2(0., .3333 / (high * room.w * dpr));
  vec3 cloth = textureGrad(linen, vec2(0., .6667) + clamp(u, .006, .994) * one, dx, dy).rgb;
  float x = ((turned > .5 ? 1. - r.x : r.x) - .40) / .50, l = dot(cloth, vec3(.3, .59, .11));
  // it stands upright: brighter at the top than where it sinks into the bed
  float light = (.40 + .60 * exp(-x * x)) * mix(.62, .34, smoothstep(.35, 1., t.y));
  return vec4(mix(l * vec3(1.26, 1., .74), cloth, .12) * pow(l / .46, 1.15) * .80 * light + vec3(.012, .009, .007), textureGrad(linen, a + clamp(u, .006, .994) * one, dx, dy).r);
}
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
  // the film knows her outline only coarsely: its edge is drawn as sharp as that of the photograph, or a dark ring lies around her
  film *= .25; if (blur < 1.) film = smoothstep(.22, .78, film);
  return mix(still, film, moving);
}

// how close she is, fading out softly over a wide ring: her mirror image on the floor ends without an edge
float near(vec2 q, vec2 k) {
  float still = outline(k, 5.);
  if (moving <= 0. || part > .99) return still;
  // the same places for every point: with a turn by chance her toes and her mirror image were full of specks
  float sum = 0., all = 0.;
  for (int i = 0; i < 22; i++) {
    float r = sqrt((float(i) + .5) / 22.), a = float(i) * 2.39996, w = 1. - .75 * r;
    sum += w * texture(reel, vec2(0., part) + clamp(q + r * vec2(cos(a) * .085, sin(a) * .11), .004, .996) * vec2(.25, 1. - part)).r; all += w;
  }
  return mix(still, sum / all, moving);
}

// where one lies the linen is darker: right below her, softly around that, and away from the lamp. In a film one look at her outline for every place, not more: this runs for every point of the bed
float lying(vec2 q) { return texture(reel, vec2(0., part) + clamp(q, .004, .996) * vec2(.25, 1. - part)).r; }
float under(vec2 q, vec2 k) {
  vec2 below = vec2(0., -.006), away = vec2(mix(-1., 1., flip > .5 ? 1. - lamp : lamp) * .030, -.022);
  bool films = moving > 0. && part < .99;
  float close = 0., wide = 0.;
  if (!films || moving < 1.) {
    close = (outline(k + below + vec2(-.007, 0.), 2.6) + outline(k + below + vec2(.007, 0.), 2.6)) * .5;
    wide = (outline(k + away + vec2(-.034, -.012), 4.6) + outline(k + away + vec2(.034, -.012), 4.6) + outline(k + away + vec2(0., .024), 4.6)) / 3.;
  }
  if (films) {
    float c = 0., w = 0., turn = 6.2832 * fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 9; i++) {
      float r = sqrt((float(i) + .5) / 9.), a = float(i) * 2.39996 + turn; vec2 o = r * vec2(cos(a), sin(a) * .67);
      if (i < 4) c += lying(q + below + o * .018);
      w += lying(q + away + o * .066);
    }
    close = mix(close, c * .25, moving); wide = mix(wide, w / 9., moving);
  }
  return (1. - .62 * smoothstep(.0, .9, close)) * (1. - .60 * smoothstep(.02, .85, wide));
}

// on the floor there is only a shadow where she stands or lies on it: right below her, never beside a leg that stands up
float below(vec2 q, vec2 k) {
  float still = 0., film = 0.; bool films = moving > 0. && part < .99;
  for (int i = 0; i < 6; i++) {
    vec2 o = vec2((float(i % 3) - 1.) * .0045, i < 3 ? -.006 : -.013);
    if (!films || moving < 1.) still += outline(k + o, 1.6) / 6.;
    if (films) film += lying(q + o) / 6.;
  }
  return 1. - .55 * smoothstep(.10, .95, films ? mix(still, film, moving) : still);
}

// the seconds at p: x = how much of one is here, y = how much of it is lit. One piece for every second, so close that from the mat they are one band
// z = something is pressed in this second
vec3 ticks(vec2 p, float soft) {
  vec2 d = vec2(p.x - arc.x, arc.y - p.y);
  float r = length(d), n = marks.x, u = (PI - atan(max(d.y, 0.), d.x)) / PI * n, i = clamp(floor(u), 0., n - 1.), thick = marks.z;
  if (r > arc.z + 2. + soft || r < arc.z - thick * 1.2 - soft || d.y < -soft) return vec3(0.);
  float hot = 0.;
  for (int k = 0; k < 8; k++) if (press[k].y > 0. && i + .5 > press[k].x && i + .5 < press[k].y) hot = 1.;
  vec2 h = vec2(max(PI * r / n - (n < 40. ? 4. : 2.6), 1.6), thick) * .5, x = abs(vec2((u - i - .5) * PI * r / n, r - arc.z + h.y)) - h + min(2.4, h.x);
  float here = clamp(.5 - (length(max(x, 0.)) + min(max(x.x, x.y), 0.) - min(2.4, h.x)) / soft, 0., 1.) * clamp(arc.w * (n + 6.) - i, 0., 1.);
  return vec3(here, clamp(marks.y - i, 0., 1.), hot);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, page.y * dpr - gl_FragCoord.y) / dpr;
  float shape = clamp(.5 - box(p, clip, corner) * dpr, 0., 1.);
  if (edgeless > 0.) shape *= mix(1., smoothstep(0., .22, (p.y - clip.y) / clip.w) * smoothstep(0., .26, 1. - (p.y - clip.y) / clip.w), edgeless);
  if (shape <= 0.) { color = vec4(0.); return; }

  // the empty room goes on to all sides; she has her place in it. The floor of both is the same line
  vec2 r = (p - room.xy) / room.zw, q = (p - film.xy) / film.zw;
  // she can lie the other way round; the room never does. f: the same place in the room of her photograph
  vec2 f = vec2(flip > .5 ? 1. - r.x : r.x, r.y);
  if (flip > .5) q.x = 1. - q.x;
  if (whole > .5) r = f;
  vec2 over = vec2(1. - r.x, r.y);
  vec3 bare = whole > .5 || lamp <= 0. ? empty(r) : lamp >= 1. ? empty(over) : mix(empty(r), empty(over), lamp);
  // nobody lies on a bed in front of a wall she leans on
  float soft = whole > .5 ? 0. : bed * smoothstep(-.0028, .0028, r.y - line);
  if (soft > 0.) { bare = mix(bare, mix(bedAt(r), bedAt(over), lamp), soft); own = .3 * soft; }
  if (bed > 0. && whole < .5) {
    float a = 0., b = 0.; vec4 k = pillowAt(r, 0., a);
    if (lamp > 0.) { vec4 o = pillowAt(r, 1., b); k = mix(k, o, lamp); a = mix(a, b, lamp); }
    bare = mix(bare * (1. - .42 * a * bed), k.rgb, k.a * bed); own = max(own, .3 * k.a * bed);
  }
  vec3 c = painted(bare), deep = painted(vec3(.0235, .0157, .0118));
  bool inside = q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.;
  // the lamp lies on the floor around her, too: so black cloth stands out against it, and one sees where her hips are
  vec2 lies = (q - vec2(.5, .75)) / vec2(.46, .13);
  float pool = mix(2., .30, bed) * exp(-dot(lies, lies)) * smoothstep(-.012, .03, r.y - line) * (1. - whole) * her;
  float past = 1.;
  if (goes > .5 && q.x < .004) { past = smoothstep(-.12, -.055, q.x); q.x = .004; inside = past > 0. && q.y > 0. && q.y < 1.; }
  // the wall she leans on goes on beside her picture, softer the further away
  if (!inside && her > 0. && whole > .5) {
    vec2 e = clamp(q, vec2(.004), vec2(.996));
    c = mix(c, painted(textureLod(photo, e, clamp(length((q - e) * film.zw) / film.z * 45., 0., 5.5)).rgb), her);
  }
  if (inside && her > 0.) {
    vec2 b = vec2(textureLod(maps, at(q, vec2(0., .5)), 0.).r, textureLod(maps, at(q, vec2(.25, .5)), 0.).r) - .498;
    vec2 k = q - b * 2. * reach * breathing / vec2(1248., 1872.);
    vec3 she = texture(photo, k).rgb;
    float shot = 0.;
    if (moving > 0.) {
      she = mix(she, texture(reel, vec2(q.x, min(q.y, .999) * part)).rgb, moving);
      if (glow > 0.) for (int i = 0; i < 9; i++) { float a = float(i) * 2.39996, o = .016 * sqrt((float(i) + .5) / 9.); shot += dot(texture(reel, vec2(clamp(q.x + cos(a) * o, 0., 1.), clamp(q.y + sin(a) * o * .67, 0., .999) * part)).rgb, vec3(.3, .59, .11)) / 9.; }
    }
    float hers = smoothstep(mix(.18, .40, toned), mix(.78, .93, toned), shade(q, k, .4));
    if (toned > 0. && whole < .5) { float w = max(mix(warmLeft, warmRight, smoothstep(.25, .75, q.x)) / 1.27, 1.); she *= mix(vec3(1.), vec3(pow(w, -.45), 1., pow(w, .55)), toned * hers); }
    // her shadow is drawn, on linen and on the floor: that of the photograph is so faint that only torn pieces of it are left
    if (whole < .5 && hers < .99 && r.y > line - .01) bare *= soft > 0. ? mix(1., under(q, k), max(soft, .62 * smoothstep(-.01, .03, r.y - line))) : mix(1., below(q, k), smoothstep(-.01, .03, r.y - line));
    if ((flip > .5 || lamp > 0. || bed > 0.) && whole < .5) she = max(she + (bare - empty(f)) * (1. - hers), 0.);
    // a picture knows the dark floor only in coarse steps: where nothing but the room is seen, the room is drawn.
    // What is left is her mirror image, close to her and with a soft end; single specks further away are none
    vec3 o = she - bare; float up = max(o.r, max(o.g, o.b)), by = whole < .5 && soft < 1. && up > .011 && hers < .99 ? smoothstep(.0, .20, near(q, k)) : 0.;
    if (whole < .5) she = mix(bare, she, max(hers, (1. - soft) * smoothstep(.014, .075, up) * by));
    if (whole < .5) she = mix(max(she, bare), she, hers);
    // against a coloured wall she needs a little more light on her, or she looks cut out
    if (toned > 0.) she = mix(she, screen(she * 1.30, vec3(.026, .016, .009)), toned * hers);
    if (toned > 0.) she = mix(painted(she), she, max(hers * mix(.80, 1., smoothstep(.10, .45, dot(she, vec3(.3, .59, .11)))), smoothstep(mix(.05, .13, moving), mix(.16, .24, moving), dot(she - bare, vec3(.3, .59, .11))) * by));
    // and the room shines on her: a little on all of her, more along the edge that is turned to the lamp
    if (toned > 0. && whole < .5) {
      vec2 d = vec2(.012, 0.);
      float edge = (shade(q + d, k + d, 2.5) - shade(q - d, k - d, 2.5)) * (flip > .5 ? -1. : 1.) * mix(1., -1., lamp);
      vec3 cool = tone / max(max(tone.r, tone.g), max(tone.b, 1e-3));
      she = mix(she, mix(she, she * (.55 + .6 * cool), .72), toned * hers);
      she = screen(she, cool * (.030 + .26 * smoothstep(.05, .75, edge)) * toned * hers * smoothstep(.08, .30, dot(she, vec3(.3, .59, .11))));
    }
    // a bed that runs out of her picture ends softly there, not with a cut
    // while the camera still moves only she herself is seen; once it stands, her shadow and her mirror image on the floor, too
    vec2 e = min(q, 1. - q); float side = goes > .5 ? 1. - q.x : e.x;
    c = mix(c, she, her * past * max(whole, max(same * smoothstep(0., .13, min(e.x, e.y)), smoothstep(.1, .6, shade(q, k, .4)) * smoothstep(0., .035, side))));
    c *= 1. + pool * (1. - smoothstep(.34, .70, shade(q, k, .4)));
    // the dark for a hold; the same line stands below for the wall beside her picture
    c = mix(c, deep, veil * mix(.55 - .12 * pool, .04, smoothstep(.42, .92, shade(q, k, .8))));
    // the room goes dark, she does not: what lies in the shade on her skin is lifted, so that from the mat one still sees each leg
    if (veil > 0.) { float l = dot(c, vec3(.3, .59, .11)); c *= mix(1., pow(max(l, .02), -.27), .85 * veil * smoothstep(.72, .99, shade(q, k, .8)) * smoothstep(.05, .14, l)); }

    if (glow > 0.) {
      // a warm light from inside, on skin. Through dark cloth it only comes where that is lit anyway: its folds turn warm, black stays black
      float goes = follows * moving, still = dot(textureLod(photo, k, 3.4).rgb, vec3(.3, .59, .11));
      float here = min(mix(outline(k, .6), 1., goes), shade(q, k, .6)), lum = mix(min(still, mix(1., shot, moving)), mix(still, shot, moving), follows), skin = smoothstep(.05, .30, lum) * here;
      float m = texture(maps, at(k, vec2(0.))).r, w = texture(maps, at(k, vec2(.25, 0.))).r;
      if (goes > 0.) { vec2 s = vec2(clamp(q.x, .004, .996) * .25, part + clamp(q.y, .004, .996) * (1. - part)); m = mix(m, texture(reel, s + vec2(.25, 0.)).r, goes); w = mix(w, texture(reel, s + vec2(.5, 0.)).r, goes); }
      float wide = pow(max(m, .8 * w) * skin, 1.1), core = pow(max(m, .55 * w) * skin, 2.2);
      float g = glow * her * (1. + .5 * dusk) * (1. + .45 * veil);
      // everything else on her steps back a little
      c *= 1. - .16 * glow * her * here * (1. - clamp(wide * 1.6, 0., 1.));
      c *= 1. + vec3(.95, .58, .28) * pow(max(m, .8 * w), 1.1) * here * (1. - smoothstep(.07, .20, lum)) * g * max(early * .8, late);
      // and right over the muscle the cloth itself glows a little, with its folds: so the light is one, and does not break off at her shorts
      c = screen(c, vec3(.21, .088, .030) * smoothstep(.40, 1., max(m, .8 * w)) * max(m, .8 * w) * here * (1. - smoothstep(.07, .20, lum)) * (.55 + 7. * min(lum, .10)) * clamp(g, 0., 1.3) * max(early * .8, late));
      c = mix(c, dodge(c, vec3(.46, .29, .12)), clamp(max(core * early, wide * late) * g * (1. + flare * .5), 0., 1.));
      c = screen(c, vec3(1., .50, .21) * clamp(wide * (.09 * early + .27 * late + .20 * flare) * g, 0., 1.));
      c = screen(c, vec3(1., .70, .44) * clamp(core * (.30 * early + .21 * late + .30 * flare) * g, 0., 1.));
    }
  }
  else c = mix(c * (1. + pool), deep, veil * (.55 - .12 * pool));
  // the sun comes up where the wall meets the floor, behind her, and the floor mirrors it
  if (sun > 0.) {
    vec2 d = vec2(p.x - arc.x, room.y + line * room.w - p.y) / arc.z;
    float behind = 1. - (inside ? smoothstep(.1, .8, shade(q, q, .6)) * her : 0.), wall = smoothstep(-.03, .03, d.y), far = dot(d, d);
    vec3 s = (vec3(1., .50, .20) * exp(-far * mix(3.4, 1.0, sun)) * .50 + vec3(1., .74, .42) * exp(-far * mix(9., 4.2, sun)) * .34) * wall
      + vec3(1., .50, .22) * exp(-d.x * d.x * 1.9 + min(d.y, 0.) * 3.2) * (1. - wall) * .24;
    // in a coloured room it begins in the colour of the room: a little orange on blue is only mud
    s = mix(s, dot(s, vec3(.3, .59, .11)) * tone * 1.25, toned * (1. - smoothstep(.2, .85, sun)));
    c = screen(c, s * sun * behind * (1. - veil * .4));
  }
  c *= bright * (dusk > 0. ? mix(.74, 1.75, inside ? smoothstep(.35, .85, shade(q, q, .3)) * her : 0.) : 1.);
  // on its side: dark beside her, where the words stand
  c = mix(c, ground, side * (1. - smoothstep(.36, .68, p.x / page.x)));

  if (arc.w > 0.) {
    float free = 1. - smoothstep(.04, .42, inside ? shade(q, q, 1.2) * her : 0.);
    vec3 t = ticks(p, 1. / dpr);
    c = mix(c, mix(faint, lit, max(t.y, t.z)), t.x * marks.w * mix(mix(.34, .52, t.z), 1., t.y) * free);
    // a trace of it on the polished floor
    if (p.y > arc.y) {
      vec3 m = ticks(vec2(p.x, 2. * arc.y - p.y), 5.);
      c += lit * m.x * m.y * .10 * (1. - bed) * marks.w * exp(-(p.y - arc.y) / 34.) * free;
    }
    // and a breath of light around the lit ones
    float d = length(vec2(p.x - arc.x, arc.y - p.y)) - arc.z + marks.z * .5, u = (PI - atan(max(arc.y - p.y, 0.), p.x - arc.x)) / PI * marks.x;
    c += lit * exp(-d * d / 110.) * .05 * marks.w * smoothstep(0., 2., marks.y - u) * free * (1. - smoothstep(-10., 12., p.y - arc.y));
  }

  // into the ground: below her, above for the clock of the phone, beside her when the phone lies on its side
  float low = clamp((r.y - .70) / .30, 0., 1.) * foot;
  c = mix(c, ground, low);
  // where the clock of the phone and the buttons are the light falls off, evenly
  c *= 1. - high * .38 * pow(clamp(1. - p.y / (top + 190.), 0., 1.), 1.4);
  c = mix(c, ground, dim);
  // a little grain, always the same: without it the dark wall has steps
  c += (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014 * (1. - low * .8);
  color = vec4(c, 1.) * shape;
}`
