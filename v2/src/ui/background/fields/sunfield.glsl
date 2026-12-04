// Sunfield (Solaris): the real sun over the writer's place, on its daily arc
// across the workspace, with a slowly boiling surface (granulation), a dimmer
// rim (limb darkening) and a soft corona. A warm haze by day, a rose band
// along the bottom at dawn and dusk. Typing sends up a mote of sunlight; while
// Lunaris thinks, the moon slides across the sun and the corona shows.

uniform vec3  u_sun;          // xy center px, z radius px
uniform float u_sunUp;        // 0 below the horizon .. 1 risen
uniform float u_day;          // daylight, 0..1
uniform float u_twilight;     // dawn/dusk, 0..1
uniform float u_eclipse;      // 0 none .. 1 the moon centered on the sun
uniform vec3  u_colTwilight;

/** Paint a layer of `col` at alpha `a` over what's there (premultiplied). */
void over(inout vec4 acc, vec3 col, float a) {
  a = clamp(a, 0.0, 1.0);
  acc = vec4(col * a + acc.rgb * (1.0 - a), a + acc.a * (1.0 - a));
}

/** Granulation: bright cells with dark lanes between, drifting slowly. */
float granules(vec2 q, float t) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  float d1 = 9.0;
  float d2 = 9.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 h = vec2(hash21(i + g), hash21(i + g + 17.3));
      vec2 o = 0.5 + 0.4 * sin(t + 6.2831 * h);
      float d = length(g + o - f);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return smoothstep(0.0, 0.35, d2 - d1);
}

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float quiet = quietMask(p);
  vec4 acc = vec4(0.0);

  vec2 c = u_sun.xy;
  float R = u_sun.z;
  vec2 rel = p - c;
  float d = length(rel);
  float up = u_sunUp;

  // Day: a warm haze around the sun, wide and faint.
  over(acc, u_colBright, exp(-d / (R * 5.0)) * 0.22 * u_day * up * quiet);
  // Dawn and dusk: a rose band along the bottom.
  float band = smoothstep(u_res.y * 0.35, u_res.y, p.y);
  over(acc, u_colTwilight, band * u_twilight * 0.22 * quiet);

  // The moon's place during an eclipse: in from the upper left, centered at 1.
  float e = clamp(u_eclipse, 0.0, 1.0);
  vec2 mc = c + vec2(-1.0, -0.35) * (1.0 - e) * R * 2.3;
  float moonCover = e > 0.001 ? smoothstep(R * 1.01, R * 0.99, length(p - mc)) : 0.0;
  // How much of the disc is hidden: the corona shows as the light goes.
  float hidden = e * e;

  // Corona: a soft glow with faint streamers, stronger as the disc is covered.
  float ang = atan(rel.y, rel.x);
  float streamers = 0.55 + 0.45 * fbm(vec2(ang * 2.5, u_time * 0.03 + d / (R * 2.0)));
  float outside = max(d - R, 0.0);
  float corona = exp(-outside / (R * (0.45 + 0.5 * hidden))) * streamers;
  // Gold, so it shows against a light sky; paler as the disc is covered. The
  // moon blocks the glow behind it (outside the disc it's otherwise unseen).
  over(acc, mix(u_colBright, u_colHeat, hidden * 0.7), corona * (0.5 + 0.35 * hidden) * (1.0 - moonCover) * up);

  // The disc: white-gold at the center to gold at the rim (limb darkening as
  // deeper color, not brown: it's a light sky), with granulation as a faint shimmer.
  float disc = smoothstep(R, R - 1.2 * px, d);
  float mu = sqrt(max(0.0, 1.0 - (d / R) * (d / R)));
  float gran = granules(rel / (R * 0.085), u_time * 0.12);
  vec3 surface = mix(u_colBright, u_colHeat, pow(mu, 0.7)) * (0.97 + 0.05 * gran);
  over(acc, min(surface, vec3(1.0)), disc * up);

  // The moon in front: seen only where it covers the sun (a daylight sky
  // hides the rest), a deep warm brown rather than black on a light skin, with
  // Lunaris's color catching its edge once it's nearly centered.
  over(acc, u_colDim * 0.7, moonCover * smoothstep(R * 1.04, R * 0.98, d) * 0.92 * up);
  float rim = e > 0.001 ? exp(-abs(length(p - mc) - R) / (1.5 * px)) * hidden * smoothstep(R * 1.25, R, d) : 0.0;
  over(acc, mix(vec3(1.0), u_colLunaris, 0.35 + 0.4 * u_tint), rim * 0.8 * up);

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
