// Streetrain (Yudachi): a quiet street in the evening rain, seen from the
// side. Low rooftops against the sky, a few windows lit, streetlamps along
// the far curb; soft rain falls at three depths, catching the lamps' light,
// and lands on the wet street, where it rings and the lamps' reflections
// stretch and waver. The clock sets the hour. While Lunaris thinks the rain
// eases; near her panel the windows glow a little of her red.

uniform float u_day;          // daylight, 0..1
uniform float u_twilight;     // dawn or dusk, 0..1
uniform vec3  u_colTwilight;  // dusk's color
uniform float u_hush;         // the rain easing while Lunaris thinks, 0..1

const int LAMPS = 4;

/** Where the street starts, px from the top. */
float horizon() { return u_res.y * 0.72; }

/** Lamp i: xy, and how bright (some are out). */
vec3 lamp(int i) {
  float fi = float(i);
  float x = (fi + 0.5 + (hash21(vec2(fi, 2.0)) - 0.5) * 0.5) * u_res.x / float(LAMPS);
  return vec3(x, horizon() - 110.0 * u_scale, step(0.2, hash21(vec2(fi, 8.0))));
}

/** The lamps' glow at p (halos; `stretch` > 1 draws them as reflections, tall and thin). */
float lampGlow(vec2 p, float stretch) {
  float g = 0.0;
  for (int i = 0; i < LAMPS; i++) {
    vec3 l = lamp(i);
    vec2 d = (p - l.xy) / vec2(1.0, stretch);
    g += l.z * (exp(-length(d) / (60.0 * u_scale)) * 0.6 + exp(-length(d) / (8.0 * u_scale)) * 0.9);
  }
  return g * (0.35 + 0.65 * (1.0 - u_day));
}

/** The sky: dark overhead, dusk's color or the city's glow near the rooftops, greyer by day. */
vec3 skyAt(vec2 p) {
  float low = clamp(p.y / horizon(), 0.0, 1.0);
  vec3 c = mix(u_colDim * 0.4, mix(u_colDim * 1.6, u_colTwilight * 0.6, u_twilight * 0.75), smoothstep(0.2, 1.0, low));
  return mix(c, u_colDim * 2.2 + 0.05, u_day * 0.45);
}

/**
 * Rooftops in two rows (far, then near), with lit windows. Returns rgb and how
 * much of a building covers p (a; 0 = sky).
 */
vec4 buildings(vec2 p) {
  vec4 acc = vec4(0.0);
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    float bw = (70.0 + 50.0 * fl) * u_scale;
    float xb = p.x + fl * 37.0 * u_scale;
    float id = floor(xb / bw);
    float top = horizon() - (40.0 + 120.0 * hash21(vec2(id, 5.0 + fl)) + 50.0 * fl) * u_scale;
    if (p.y < top) continue;
    vec3 wall = u_colDim * (0.35 + 0.2 * fl);
    // Windows: a grid in the wall, some lit, fewer by day, warm or cool.
    vec2 cell = vec2(14.0, 18.0) * u_scale * (1.0 + 0.4 * fl);
    vec2 wp = vec2(xb - id * bw, p.y - top) / cell;
    vec2 wi = floor(wp);
    vec2 wf = fract(wp);
    // Soft-edged, as if seen through the rain.
    float inside = smoothstep(0.15, 0.35, wf.x) * smoothstep(0.85, 0.65, wf.x) * smoothstep(0.2, 0.4, wf.y) * smoothstep(0.85, 0.65, wf.y) * step(1.0, wi.x) * step(wi.x * cell.x, bw - 2.0 * cell.x);
    float lit = step(hash21(wi + id * 7.1 + fl * 3.0), 0.22 * (1.0 - 0.6 * u_day));
    vec3 wc = hash21(wi + id + 9.0) < 0.75 ? u_colBright : u_colHeat;
    wc = mix(wc, u_colLunaris, lunarisNear(p) * 0.6);
    acc = vec4(wall + wc * inside * lit * (0.22 + 0.08 * hash21(wi + id + 4.0)), 1.0);
  }
  return acc;
}

/** The scene above the street at p: sky, rooftops, lamps. */
vec3 above(vec2 p) {
  vec4 b = buildings(p);
  vec3 c = mix(skyAt(p), b.rgb, b.a);
  // Mist along the rooftops.
  c += u_colDim * 0.5 * exp(-abs(p.y - horizon()) / (60.0 * u_scale));
  return c + u_colBright * lampGlow(p, 1.0) * 0.55;
}

/** Rain: thin streaks down slanted columns `w` px apart (speed px/s, length px). */
float rain(vec2 p, float w, float speed, float len, float seed, float t) {
  float x = p.x + p.y * 0.08;
  float cl = floor(x / w);
  float h = hash21(vec2(cl, seed));
  if (hash21(vec2(seed, cl)) > 0.55 * (1.0 - 0.5 * u_hush)) return 0.0;
  float dx = abs(x - (cl + 0.2 + 0.6 * h) * w);
  float period = len * (5.0 + 6.0 * hash21(vec2(cl, seed + 2.0)));
  float f = fract((p.y - t * speed * (0.85 + 0.3 * h)) / period + h * 7.0);
  return smoothstep(1.0 - len / period, 1.0, f) * smoothstep(0.9 * u_scale, 0.1 * u_scale, dx);
}

/** Drops landing on the street: flattened rings (seen at an angle), larger nearer. Returns the rings' wobble (x) and sheen (y). */
vec2 splashes(vec2 p, float t) {
  float depth = clamp((p.y - horizon()) / (u_res.y - horizon()), 0.0, 1.0);
  vec2 cell = vec2(60.0, 22.0) * u_scale;
  vec2 g = floor(p / cell);
  vec2 acc = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 cg = g + vec2(float(x), float(y));
      float h = hash21(cg + 4.0);
      float period = 1.2 + 1.8 * hash21(cg + 1.9);
      float tt = t / period + h * 9.0;
      float slot = floor(tt);
      float age = fract(tt) * period;
      float has = smoothstep(0.55 * (1.0 - 0.5 * u_hush), 0.45 * (1.0 - 0.5 * u_hush), hash21(cg + vec2(slot * 1.7, 3.0)));
      if (has <= 0.0) continue;
      vec2 c = (cg + vec2(hash21(cg + slot + 2.3), hash21(cg + slot + 5.9))) * cell;
      float dist = length((p - c) * vec2(1.0, 3.2));
      float R = age * (14.0 + 26.0 * depth) * u_scale;
      float e = exp(-abs(dist - R) / (1.4 * u_scale)) * exp(-age * 1.8) * has;
      acc += vec2(cos((dist - R) / (2.0 * u_scale)) * e, e);
    }
  }
  return acc;
}

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float t = u_time;
  float quiet = quietMask(p);
  float hz = horizon();
  vec3 c;

  if (p.y < hz) {
    c = above(p);
  } else {
    // The wet street: dark, mirroring what's above (wavering), the lamps' reflections drawn out tall.
    float depth = (p.y - hz) / (u_res.y - hz);
    vec2 sp = splashes(p, t);
    float waver = sin(p.y / (4.0 * px) + t * 1.6) * 1.5 * px + sp.x * 3.0 * px;
    vec2 m = vec2(p.x + waver, hz - (p.y - hz) * 1.6);
    vec3 refl = above(m) * 0.45;
    refl += u_colBright * lampGlow(vec2(p.x + waver, hz - (p.y - hz) * 0.5), 5.0) * 0.4;
    vec3 asphalt = u_colDim * (0.25 + 0.12 * fbm(p / vec2(30.0 * px, 6.0 * px)));
    c = asphalt + refl * mix(1.0, 0.55, depth) + u_colHeat * sp.y * 0.12;
    // The curb's edge.
    c += u_colDim * 0.6 * exp(-(p.y - hz) / (2.0 * px));
  }

  // The rain, near to far; lit by the lamps.
  float drops = rain(p, 15.0 * px, 520.0 * px, 40.0 * px, 1.0, t) * 0.14
    + rain(p, 9.0 * px, 380.0 * px, 26.0 * px, 7.0, t) * 0.09
    + rain(p, 5.0 * px, 260.0 * px, 16.0 * px, 13.0, t) * 0.06;
  float lit = clamp(lampGlow(p, 1.0) * 1.5, 0.0, 1.5);
  c += mix(u_colDim * 2.0 + 0.25, u_colBright, clamp(lit, 0.0, 1.0)) * drops * (1.0 + lit) * (1.0 - 0.5 * u_hush);

  fragColor = out4(c, 0.92) * u_amp * quiet;
}
