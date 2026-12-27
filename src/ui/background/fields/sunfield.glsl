// Sunfield (Solaris): the real sun over the writer's place, on its daily arc
// across the workspace. A ball, not a disc: it turns slowly on a tilted axis,
// its surface boils (granulation), spots form, drift across and fade in the two
// bands where real ones do, and it deepens to orange at the rim. Small arcs
// of fire (prominences) rise and fall at the edge, inside a corona with
// streamers. A warm haze by day, a rose band along the bottom at dawn and
// dusk. Typing sends up a mote of sunlight; while Lunaris thinks, the moon
// crosses the sun: the corona opens, and light bursts from the edge just
// before and after it is covered (the diamond ring).

uniform vec3  u_sun;          // xy center px, z radius px
uniform float u_sunUp;        // 0 below the horizon .. 1 risen
uniform float u_day;          // daylight, 0..1
uniform float u_twilight;     // dawn/dusk, 0..1
uniform float u_eclipse;      // 0 none .. 1 the moon centered on the sun
uniform vec3  u_colTwilight;

const int   SPOT_GROUPS = 8;
const float SPOT_LIFE = 320.0;   // s a group of spots lasts
const int   ARCS = 6;
const float ARC_LIFE = 46.0;     // s an arc at the edge lasts
const float TURN = 0.007;        // rad/s: once round in about 15 minutes
const float MOON = 1.03;         // the moon's radius, in suns

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(hash31(i), hash31(i + o.yxx), f.x), mix(hash31(i + o.xyx), hash31(i + o.yyx), f.x), f.y),
    mix(mix(hash31(i + o.xxy), hash31(i + o.yxy), f.x), mix(hash31(i + o.xyy), hash31(i + o.yyy), f.x), f.y),
    f.z);
}

/** Granulation: bright cells with dark lanes between, slowly boiling. In 3D, so it bends with the ball. */
float granules(vec3 q, float t) {
  vec3 i = floor(q);
  vec3 f = fract(q);
  float d1 = 9.0;
  float d2 = 9.0;
  for (int z = -1; z <= 1; z++) {
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec3 g = vec3(float(x), float(y), float(z));
        float h = hash31(i + g);
        vec3 o = 0.5 + 0.38 * sin(t + 6.2831 * vec3(h, fract(h * 57.3), fract(h * 113.7)));
        vec3 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
  }
  return smoothstep(0.0, 0.4, sqrt(d2) - sqrt(d1));
}

/** The point of the turning ball seen at `n` (x right, y up, z toward the reader). */
vec3 onSurface(vec3 n) {
  float cr = cos(0.2), sr = sin(0.2);
  n = vec3(n.x * cr + n.y * sr, n.y * cr - n.x * sr, n.z);
  float cb = cos(0.12), sb = sin(0.12);
  n = vec3(n.x, n.y * cb - n.z * sb, n.z * cb + n.y * sb);
  float a = -u_time * TURN;
  return vec3(n.x * cos(a) + n.z * sin(a), n.y, n.z * cos(a) - n.x * sin(a));
}

vec3 atLatLon(float lat, float lon) { return vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon)); }

/** Sunspots at a surface point: x the dark core, y the softer edge round it, z the bright patch the group sits in. */
vec3 sunspots(vec3 s) {
  vec3 seen = vec3(0.0);
  // The ragged outline spots have.
  float ragged = (noise3(s * 26.0) - 0.5) * 0.034 + (noise3(s * 60.0) - 0.5) * 0.016;
  for (int i = 0; i < SPOT_GROUPS; i++) {
    float fi = float(i);
    float life = u_time / SPOT_LIFE + hash21(vec2(fi, 3.7));
    float seed = floor(life);
    float k = fract(life);
    float grown = smoothstep(0.0, 0.2, k) * smoothstep(1.0, 0.72, k);
    float h1 = hash21(vec2(fi * 1.7 + 0.3, seed + 1.1));
    float h2 = hash21(vec2(fi * 2.3 + 5.1, seed + 7.9));
    // Two bands, north and south; spread around so some are always in view.
    float lat = (i % 2 == 0 ? 1.0 : -1.0) * mix(0.14, 0.52, h1);
    float lon = (fi + 0.7 * h2) * 2.0 * PI / float(SPOT_GROUPS);
    float size = mix(0.045, 0.1, h2 * h2) * grown;
    vec3 heart = atLatLon(lat, lon);
    float near = length(s - heart);
    if (near > 0.6) continue;
    // A leader, a smaller one trailing it, and a speck between.
    for (int j = 0; j < 3; j++) {
      float fj = float(j);
      float r = size * (j == 0 ? 1.0 : j == 1 ? 0.62 : 0.34);
      vec3 at = atLatLon(lat + (h1 - 0.5) * 0.12 * fj, lon - (j == 1 ? 0.24 : 0.13) * fj * (j == 1 ? 1.0 : 0.5) - 0.03 * fj);
      float d = length(s - at) + ragged * smoothstep(0.0, 0.03, r);
      seen.x = max(seen.x, smoothstep(r * 0.58, r * 0.36, d) * step(0.004, r));
      seen.y = max(seen.y, smoothstep(r * 1.08, r * 0.86, d) * step(0.004, r));
    }
    seen.z = max(seen.z, exp(-near * near / 0.045) * grown);
  }
  return seen;
}

/** Arcs of fire standing at the edge: how bright they are at `q` (sun radii, y up), `d` from the center. */
float prominences(vec2 q, float d) {
  float h = d - 1.0;
  if (h < -0.02 || h > 0.34) return 0.0;
  float ang = atan(q.y, q.x);
  float glow = 0.0;
  for (int i = 0; i < ARCS; i++) {
    float fi = float(i);
    float life = u_time / ARC_LIFE + hash21(vec2(fi, 9.2));
    float seed = floor(life);
    float k = fract(life);
    float risen = smoothstep(0.0, 0.35, k) * smoothstep(1.0, 0.6, k);
    float h1 = hash21(vec2(fi * 3.1 + 0.9, seed + 2.3));
    float h2 = hash21(vec2(fi * 1.3 + 4.4, seed + 6.1));
    float at = (fi + h1) * 2.0 * PI / float(ARCS);
    float along = mod(ang - at + PI, 2.0 * PI) - PI;
    float wide = mix(0.05, 0.12, h2);
    float tall = mix(0.08, 0.22, h1 * h1) * risen;
    if (tall < 0.01 || abs(along) > wide * 2.0) continue;
    // A leaning arch, its strands unravelling.
    float drift = noise3(vec3(along * 13.0, h * 13.0 - u_time * 0.1, fi * 7.0 + seed));
    float wisp = noise3(vec3(along * 40.0, h * 22.0 - u_time * 0.25, fi * 5.0 + seed));
    vec2 a = vec2((along + (h2 - 0.5) * h * 0.9) / wide, h / tall);
    float r = length(a) + (drift - 0.5) * 0.45;
    // Bright along the arch, thicker at its feet, a thin veil under it.
    float ring = (r - 0.8) / mix(0.36, 0.23, clamp(a.y, 0.0, 1.0));
    float strand = exp(-ring * ring) * (0.45 + 0.75 * wisp) + 0.3 * smoothstep(0.95, 0.5, r) * wisp;
    glow = max(glow, strand * risen);
  }
  return glow * smoothstep(-0.02, 0.0, h);
}

/** The corona at `q` (sun radii), `d` from the center: 1 at the edge, thinning outward in streamers as the disc is `hidden`. */
float coronaAt(vec2 q, float d, float hidden) {
  vec2 dir = q / max(d, 0.001);
  float h = max(d - 1.0, 0.0);
  // Noise over the direction itself, so there's no seam where an angle wraps.
  float broad = noise3(vec3(dir * 1.7, u_time * 0.012 + 4.0));
  float fine = noise3(vec3(dir * 9.0, h * 0.8 - u_time * 0.03));
  float hair = noise3(vec3(dir * 26.0, h * 0.5 + u_time * 0.02));
  float reach = mix(0.36, 0.72, hidden) * (0.55 + 0.95 * broad * broad + 0.2 * abs(dir.x));
  float strands = mix(0.85, 0.5 + 0.7 * fine * (0.6 + 0.8 * hair), 0.35 + 0.65 * hidden);
  return exp(-h / reach) * strands;
}

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float quiet = quietMask(p);
  vec4 acc = vec4(0.0);

  vec2 c = u_sun.xy;
  float R = u_sun.z;
  vec2 q = vec2(p.x - c.x, c.y - p.y) / R;  // sun radii, y up
  float d = length(q);
  float edge = 1.2 * px / R;
  float up = u_sunUp;
  // Gold deepened toward orange: the rim, the arcs, and spots start from it.
  vec3 ember = u_colBright * mix(vec3(1.0), u_colBright, 0.85);

  // The moon's path in an eclipse: in from the upper left, slowing as it
  // settles. How far it still is from the sun's center, in radii.
  float e = clamp(u_eclipse / 0.97, 0.0, 1.0);
  float away = 2.3 * (1.0 - e) * (1.0 - e);
  vec2 from = normalize(vec2(-1.0, 0.35));
  float toMoon = length(q - from * away);
  float moonCover = e > 0.001 ? smoothstep(MOON + edge, MOON, toMoon) : 0.0;
  float hidden = e > 0.001 ? smoothstep(1.2, 0.04, away) : 0.0;
  // Once the light has dimmed enough, the whole moon shows, not only what covers the sun.
  float whole = smoothstep(0.78, 0.96, hidden);

  // Day: a warm haze around the sun, wide and faint, thinner in an eclipse.
  over(acc, u_colBright, exp(-d / 5.0) * 0.22 * u_day * up * quiet * (1.0 - 0.5 * hidden));
  // Dawn and dusk: a rose band along the bottom.
  float band = smoothstep(u_res.y * 0.35, u_res.y, p.y);
  over(acc, u_colTwilight, band * u_twilight * 0.22 * quiet);
  // An eclipse's small dusk, close around the sun, so the corona has something to shine in.
  over(acc, mix(u_colTwilight, u_colDim, 0.45), hidden * 0.34 * smoothstep(3.4, 0.6, d) * up);

  if (d < 6.0) {
    float corona = coronaAt(q, d, hidden);
    over(acc, mix(u_colBright, u_colHeat, hidden * 0.85), corona * (0.55 + 0.4 * hidden) * (1.0 - moonCover * whole) * up);
  }

  // The ball.
  if (d < 1.0 + edge) {
    float mu = sqrt(max(0.0, 1.0 - d * d));   // 1 facing the reader .. 0 at the rim
    vec3 s = onSurface(vec3(q, mu));
    vec3 spot = sunspots(s);
    float gran = granules(s * 13.0, u_time * 0.1);
    float mottle = noise3(s * 5.0 + 3.1) * 0.6 + noise3(s * 11.0) * 0.4;
    // White-gold facing us, gold, then orange at the rim: limb darkening as
    // deeper color rather than brown, since the sky behind is light.
    vec3 surface = mix(ember, u_colBright, smoothstep(0.0, 0.42, mu));
    surface = mix(surface, u_colHeat, 0.92 * smoothstep(0.25, 1.0, mu));
    // Lanes and mottling as deeper gold: darkening them would turn the pale middle gray.
    surface = mix(surface, u_colBright, (0.26 * (1.0 - gran) + 0.34 * smoothstep(0.62, 0.3, mottle)) * (0.35 + 0.65 * mu));
    // Bright patches round the spots, seen best toward the rim, as they are.
    float veins = smoothstep(0.5, 0.78, noise3(s * 17.0 + 9.0));
    surface = mix(surface, u_colHeat, veins * (0.25 + 0.75 * spot.z) * (1.0 - mu) * 0.75);
    surface = mix(surface, ember * 0.93, spot.y * 0.72);
    surface = mix(surface, mix(ember, u_colDim, 0.72), spot.x * 0.85);
    over(acc, min(surface, vec3(1.0)), smoothstep(1.0 + edge, 1.0, d) * up);
  }

  // Arcs at the edge: small and orange by day, rose and plain to see in an eclipse.
  float arcs = prominences(q, d);
  float covered = 1.0 - moonCover * max(whole, smoothstep(1.08, 1.04, d));
  vec3 fire = mix(ember, mix(ember, u_colTwilight, 0.55), hidden);

  // The moon in front: at first only where it covers the sun (a daylight sky
  // hides the rest), a deep warm brown rather than black on a light skin.
  over(acc, u_colDim * 0.7, moonCover * max(whole, smoothstep(1.06, 1.03, d)) * up);
  over(acc, fire, arcs * (0.62 + 0.38 * hidden) * covered * up);
  if (hidden > 0.0) {
    // The thin rose line of the sun's lower air, and Lunaris's color on the moon's edge.
    over(acc, mix(u_colTwilight, u_colHeat, 0.3), exp(-abs(d - 1.005) * R / (1.6 * px)) * (1.0 - moonCover) * hidden * hidden * 0.8 * up);
    float rim = exp(-abs(toMoon - MOON + 0.012) * R / (1.5 * px)) * hidden * max(whole, smoothstep(1.03, 1.0, d));
    over(acc, mix(vec3(1.0), u_colLunaris, 0.35 + 0.4 * u_tint), rim * 0.7 * up);
    // The diamond ring: the last and first light, bursting from the edge the moon reaches last.
    float burst = smoothstep(0.02, 0.09, away) * smoothstep(0.42, 0.12, away);
    if (burst > 0.0) {
      vec2 b = q + from * 1.0;
      float bd = length(b);
      float rays = exp(-abs(b.x) * 26.0 - abs(b.y) * 3.4) + exp(-abs(b.y) * 26.0 - abs(b.x) * 3.4);
      over(acc, u_colHeat, burst * (exp(-bd * 4.2) * 0.75 + rays * 0.8) * up);
      over(acc, vec3(1.0), burst * smoothstep(0.13, 0.04, bd) * up);
    }
  }

  // Motes of sunlight from typing: small warm sparks that rise and fade.
  for (int i = 0; i < 5; i++) {
    vec3 f = u_flares[i];
    if (f.z >= FLARE_LIFE) continue;
    float k = f.z / FLARE_LIFE;
    vec2 at = f.xy + vec2(0.0, -28.0 * px * k);
    float spark = exp(-length(p - at) / (3.0 * px)) * (1.0 - k);
    over(acc, u_colHeat, spark * 0.9);
  }
  // Rings: a heat shimmer passing outward.
  for (int i = 0; i < 4; i++) over(acc, u_colHeat, ringEdge(length(p - u_rings[i].xy), u_rings[i], 180.0, 6.0) * 0.18);
  // Lunaris's hue around her panel, by day only a blush.
  over(acc, u_colLunaris, lunarisNear(p) * 0.05);

  fragColor = acc * u_amp;
}
