#version 300 es
// Moonfield: Selene's sky. Stars at three depths (the canvas's pan and zoom
// and the pointer shift them a little: parallax), tonight's real moon on its
// daily arc, dawn/dusk light along the horizon, stars that gather as words
// are written, and Lunaris's halo. Coordinates are DOM pixels (top-left origin) times the
// render scale. Output is premultiplied (the canvas's default), so a faint
// star shows at its real brightness on every compositor.
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2  u_res;
uniform float u_time;
uniform float u_amp;        // overall brightness
uniform float u_quiet;      // star strength deep inside the workspace
uniform float u_events;     // 1 = meteors allowed
uniform vec4  u_panels[3];  // binder, workspace, Lunaris (xy, size)
uniform vec3  u_colDim;     // earthshine on the moon's dark side, sky tint
uniform vec3  u_colBright;  // stars, moonlight
uniform vec3  u_colHeat;    // meteors
uniform vec3  u_colLunaris; // Lunaris's halo
uniform vec3  u_colTwilight;// the sky at dawn and dusk
uniform vec2  u_mouse;      // px; (-1,-1) = none
uniform vec3  u_moon;       // xy center px, z radius px
uniform float u_moonUp;     // 0 below the horizon .. 1 risen
uniform float u_phase;      // 0 new, 0.5 full
uniform float u_fill;       // today's writing, 0..1: extra stars
uniform float u_halo;       // Lunaris thinking, 0..1
uniform float u_glint;      // a soft flash across the moon, 0..1
uniform vec4  u_newStars[6];// xy birth px, z age s (>= 999 inactive), w seed
uniform vec4  u_meteor;     // xy start px, z age s (>= 0.9 inactive), w angle
uniform float u_twilight;   // dawn/dusk, 0..1
uniform float u_day;        // daytime, 0..1
uniform float u_sunX;       // the sun across the screen (0 left .. 1 right; beyond = off that side)
uniform float u_limb;       // the moon's bright limb: zenith angle, radians anticlockwise from up
uniform float u_north;      // the moon's north pole: zenith angle, radians anticlockwise from up
uniform sampler2D u_face;   // the real near side (scripts/moon-face.py): brightness | slope east | slope north
uniform float u_faceReady;  // 1 once u_face has loaded
uniform vec2  u_view;       // canvas pan, px (0 when parallax is off)
uniform float u_zoom;       // canvas zoom (1 when parallax is off)
uniform vec2  u_tilt;       // pointer from the screen's middle, -1..1 (times render scale)

const float PI = 3.14159265;
// u_face: three squares side by side. The disc's radius as a share of a
// square, the steepest slope stored, and a square's size in texels.
const float FACE_DISC = 0.48;
const float FACE_SLOPE = 0.22;
const float FACE_SIZE = 512.0;
// Slopes are drawn steeper than they are, or the relief would be lost at this size.
const float RELIEF = 2.6;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 43.21);
  return fract(p.x * p.y);
}

// 0..1, as evenly spread among neighboring pixels as noise can be
// (interleaved gradient noise), so it reads as smooth rather than speckled.
float fineNoise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// One layer of stars on a jittered grid: at most one star per cell, kept away
// from cell borders so no neighbor lookups are needed.
float starLayer(vec2 p, float cell, float density, float seed) {
  vec2 g = floor(p / cell);
  vec2 f = fract(p / cell);
  float h = hash(g + seed);
  if (h > density) return 0.0;
  vec2 pos = vec2(hash(g + seed + 1.7), hash(g + seed + 3.1)) * 0.76 + 0.12;
  float d = length((f - pos) * cell);
  // Small and sharp: points of light, not soft blobs. A tight core plus a
  // faint skirt so the smallest still survive the render-scale drop.
  float size = mix(0.42, 1.0, pow(hash(g + seed + 5.3), 1.6));
  float twinkle = 0.8 + 0.2 * sin(u_time * (0.4 + h * 1.6) + h * 40.0);
  float core = exp(-d * d / (size * size));
  float skirt = exp(-d * d / (size * size * 6.0)) * 0.12;
  return (core + skirt) * twinkle * mix(0.4, 1.0, hash(g + seed + 7.7));
}

// Where a star layer at `depth` samples the screen: nearer layers follow the
// canvas's pan and zoom and the pointer more (0.02 far .. 0.08 near).
vec2 atDepth(vec2 px, float depth) {
  vec2 c = u_res * 0.5;
  vec2 p = c + (px - c) / pow(max(u_zoom, 0.05), depth);
  return p - u_view * depth - u_tilt * depth * 100.0;
}

// One square of u_face at `m` on the disc (-1..1, north up).
float faceAt(vec2 m, float square, float lod) {
  vec2 uv = vec2(0.5 + FACE_DISC * m.x, 0.5 - FACE_DISC * m.y);
  return textureLod(u_face, vec2((uv.x + square) / 3.0, uv.y), lod).r;
}

// The real moon, in Selene's light: how bright the sunlit ground is (x) and
// the ground's own brightness (y). `n` is the surface and `L` the light, on screen.
vec2 realMoon(vec3 n, vec3 L, float R) {
  // Turn both into the moon's own frame: x east, y north, z toward us.
  vec2 up = vec2(-sin(u_north), -cos(u_north));
  vec2 right = vec2(cos(u_north), -sin(u_north));
  n = vec3(dot(n.xy, right), dot(n.xy, up), n.z);
  L = vec3(dot(L.xy, right), dot(L.xy, up), L.z);
  float lod = max(0.0, log2(FACE_SIZE * FACE_DISC / R) - 0.35);
  float ground = mix(0.36, 1.12, pow(faceAt(n.xy, 0.0, lod), 0.8));
  vec2 slope = (vec2(faceAt(n.xy, 1.0, lod), faceAt(n.xy, 2.0, lod)) * 255.0 - 128.0) / 127.0 * FACE_SLOPE;
  vec3 east = normalize(vec3(n.z + 1e-4, 0.0, -n.x));
  vec3 bumpy = normalize(n - RELIEF * (slope.x * east + slope.y * cross(n, east)));
  // Moon dust throws light back the way it came, so a full moon is evenly
  // bright to its edge (Lommel-Seeliger) rather than shaded like a ball.
  float sun = max(0.0, dot(bumpy, L));
  float dust = 2.0 * sun / (sun + max(n.z, 0.05));
  // The power lifts the dim ground by the shadow line, as an eye would.
  float light = pow(mix(sun, min(dust, 1.2), 0.6), 0.75);
  // Peaks just past the shadow line still catch the sun; further on it's night.
  light *= smoothstep(-0.05, 0.06, dot(n, L));
  return vec2(ground * light, ground);
}

void main() {
  vec2 px = vec2(v_uv.x, 1.0 - v_uv.y) * u_res;
  vec3 col = vec3(0.0);
  float a = 0.0;

  // Quiet zone behind the workspace, as in the hexfield.
  float quietMul = 1.0;
  vec4 wr = u_panels[1];
  if (wr.z > 0.0) {
    float inside = min(min(px.x - wr.x, wr.x + wr.z - px.x), min(px.y - wr.y, wr.y + wr.w - px.y));
    quietMul = mix(1.0, u_quiet, smoothstep(0.0, 70.0, inside));
  }

  // Points of light go out behind the side panels, where words sit over them.
  // (Those panels are clear glass, not frosted: a blur rounds the sky back to
  // whole shades, and the bands the grain below removes return.)
  float open = 1.0;
  if (wr.z > 0.0 && px.y > wr.y && px.y < wr.y + wr.w) {
    open = 1.0 - smoothstep(0.0, 8.0, max(wr.x - px.x, px.x - wr.x - wr.z));
  }

  // Stars: three depths drifting very slowly, plus today's writing.
  float stars = 0.0;
  stars += starLayer(atDepth(px, 0.02) + vec2(u_time * 0.6, u_time * 0.15), 46.0, 0.30, 1.0) * 0.6;
  stars += starLayer(atDepth(px, 0.04) + vec2(u_time * 1.2, u_time * 0.3), 78.0, 0.24, 9.0) * 0.85;
  stars += starLayer(atDepth(px, 0.08) + vec2(u_time * 2.0, u_time * 0.5), 130.0, 0.18, 17.0) * 1.05;
  stars += starLayer(atDepth(px, 0.03) + vec2(u_time * 0.9, u_time * 0.2), 38.0, u_fill * 0.32, 23.0) * 0.75;
  if (u_mouse.x >= 0.0) stars *= 1.0 + 0.8 * exp(-dot(px - u_mouse, px - u_mouse) / (90.0 * 90.0));
  // Points of light aren't noisy the way a lattice is: only a light hush behind the work.
  stars *= mix(1.0, quietMul, 0.35);
  // Daylight and the glow of dawn and dusk wash the faint ones out.
  stars *= (1.0 - 0.55 * u_day) * (1.0 - 0.2 * u_twilight) * open;
  col += u_colBright * stars;
  a += stars;

  // Dawn and dusk: a violet glow rising from the bottom edge, warm at the
  // very horizon. Daytime: a faint lift, strongest low (a real day sky pales
  // toward the horizon) and nearly black overhead, so the top of the
  // workspace keeps Selene's black instead of a flat haze.
  float down = px.y / u_res.y; // 0 top .. 1 bottom
  float horizon = smoothstep(0.3, 1.0, down);
  // Brightest on the sun's side (east at dawn, west at dusk).
  float side = mix(0.45, 1.0, exp(-pow((px.x / u_res.x - clamp(u_sunX, -0.2, 1.2)) / 0.45, 2.0)));
  float glow = u_twilight * horizon * horizon * 0.16 * side * mix(1.0, quietMul, 0.4);
  col += mix(u_colTwilight, u_colHeat, smoothstep(0.8, 1.0, down) * 0.55) * glow;
  a += glow;
  float lift = u_day * (0.04 + 0.07 * down * down);
  col += mix(u_colDim, u_colBright, 0.15) * lift;
  a += lift;

  // Words being written: each new star flashes where it's born, drifts outward, settles.
  for (int i = 0; i < 6; i++) {
    vec4 s = u_newStars[i];
    if (s.z >= 8.0) continue;
    vec2 away = normalize(s.xy - u_res * 0.5 + vec2(0.001));
    vec2 pos = s.xy + away * s.z * 14.0;
    float d = length(px - pos);
    float bright = mix(1.0, 0.45, smoothstep(0.0, 2.0, s.z)) * (1.0 - smoothstep(6.0, 8.0, s.z));
    float star = exp(-d * d / 2.2) * bright + exp(-d / 6.0) * 0.12 * (1.0 - smoothstep(0.0, 1.5, s.z));
    col += mix(u_colBright, u_colHeat, 0.15) * star;
    a += star;
  }

  // A rare meteor: a bright head with a fading trail.
  if (u_events > 0.5 && u_meteor.z < 0.9) {
    vec2 dir = vec2(cos(u_meteor.w), sin(u_meteor.w));
    vec2 head = u_meteor.xy + dir * u_meteor.z * 700.0;
    vec2 rel = px - head;
    float along = -dot(rel, dir);
    float across = length(rel + dir * along);
    if (along > -2.0 && along < 140.0) {
      float m = exp(-across * across / 1.5) * (1.0 - along / 140.0) * (1.0 - u_meteor.z / 0.9) * open;
      col += mix(u_colBright, u_colHeat, 0.4) * m;
      a += m;
    }
  }

  // The moon: a lit sphere at u_phase, with its real face.
  vec2 dm = px - u_moon.xy;
  float R = u_moon.z;
  float r = length(dm) / R;
  float theta = 2.0 * PI * u_phase;
  // Light from the sun's direction: across the disc toward the bright limb
  // (screen y is down), and from behind at new moon / in front at full.
  vec2 limbDir = vec2(-sin(u_limb), -cos(u_limb));
  vec3 L = vec3(limbDir * abs(sin(theta)), -cos(theta));
  float illum = (1.0 - cos(theta)) * 0.5;
  // Halo (the bloom): grows with the lit fraction; Lunaris's color while
  // she's thinking. All of it belongs to the moon: with the moon down there
  // is no halo (a ring of her light around an invisible moon read as a
  // black eclipse disc). Her thinking still shows in her window. Linear in
  // strength: on the writer's machine this is the bloom they liked
  // (WebView2 was already reading the old output as premultiplied).
  float halo = exp(-max(r - 1.0, 0.0) * R / 40.0) * ((0.08 + 0.22 * illum) * (1.0 - 0.5 * u_day) + 0.45 * u_halo + 0.2 * u_glint) * u_moonUp;
  // It reaches just under the disc's soft edge, or that edge drew a dark ring.
  halo *= smoothstep(0.98, 0.99, r);
  // Coverage matches the light it adds: a halo is light, not a veil, so it
  // never darkens what's behind it (the dusk glow).
  col += mix(u_colBright, u_colLunaris, clamp(u_halo * 0.9, 0.0, 1.0)) * halo;
  a += halo;
  if (r < 1.0) {
    vec3 n = vec3(dm / R, sqrt(1.0 - r * r));
    vec3 moon;
    if (u_faceReady > 0.5) {
      vec2 m = realMoon(n, L, R);
      // Earthshine: brightest beside a thin crescent, nearly gone by half.
      float earth = 0.1 + 0.6 * pow(1.0 - illum, 2.5);
      moon = u_colBright * m.x + u_colDim * earth * m.y;
    } else {
      // The picture is missing: a made-up face of noise.
      float lit = smoothstep(-0.03, 0.12, dot(n, L));
      vec2 uv = n.xy * 3.0 + 7.0;
      float maria = smoothstep(0.42, 0.62, fbm(uv * 0.7)) * 0.32;
      float craters = smoothstep(0.62, 0.8, vnoise(uv * 2.6)) * 0.16;
      float surface = (0.86 + 0.14 * fbm(uv * 3.0)) - maria - craters;
      float limb = mix(0.72, 1.0, n.z);
      vec3 day = u_colBright * surface * limb;
      vec3 night = u_colDim * 0.55 * limb;  // earthshine
      moon = mix(night, day, lit);
    }
    // x0.85: the moon's look was tuned under the old color-times-coverage output.
    moon = (moon + u_colBright * u_glint * 0.25) * 0.85;
    moon *= 1.0 - 0.2 * u_day; // a daytime moon is paler
    float edge = (1.0 - smoothstep(0.985, 1.0, r)) * u_moonUp;
    col = mix(col, moon, edge);
    a = max(a, edge * 0.92);
  }

  // Premultiplied output: `col` already is each light's color times its
  // strength, which is exactly what premultiplied color means. (Straight
  // color, col / a, looked right in Chrome but some WebView2 compositors
  // treat every canvas as premultiplied, turning a faint white halo pixel into
  // solid white: a hard ring.) Color never exceeds coverage, as premultiplied
  // color must.
  a = min(1.0, a) * u_amp;
  // The sky's glows are so faint that a screen has only a handful of shades for
  // them, and each showed as a wide flat band. A grain finer than one shade
  // decides which of two shades a pixel gets, so they melt into each other.
  // The same for color and coverage (color stays within it), still rather than
  // flickering, and black stays black.
  float grain = (fineNoise(gl_FragCoord.xy) - 0.5) / 255.0;
  fragColor = vec4(min(col * u_amp, vec3(a)), a) + grain;
}
