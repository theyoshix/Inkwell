// Windowrain (Shigure): an evening city out of focus beyond a pane of glass,
// with rain beaded on it. Each bead is a little lens: it shows the lights
// behind it upside down and sharper. Now and then a bead grows heavy and runs
// down, leaving a clear trail through the mist that slowly fogs over again.
// The clock sets the hour (grey late afternoon, dusk, night). While Lunaris
// thinks the rain eases, and the glass by her panel is wiped clearer.

/** The sky beyond the glass: dark overhead, the city's glow low down, greyer by day, dusk's color at dusk. */
vec3 skyAt(vec2 p) {
  float low = clamp(p.y / u_res.y, 0.0, 1.0);
  vec3 top = u_colDim * 0.35;
  vec3 glow = mix(u_colDim * 1.5, u_colTwilight * 0.55, u_twilight * 0.7);
  vec3 c = mix(top, glow, smoothstep(0.1, 1.0, low));
  return mix(c, u_colDim * 2.2 + 0.04, u_day * 0.45);
}

/**
 * Lights beyond the glass on a jittered grid of `cell` px: mostly lamp amber,
 * some window white, a few in dusk's color; fewer toward the top and by day.
 * `sharp` 0 = out of focus, 1 = crisp (seen through a bead).
 */
vec4 cityLights(vec2 p, float cell, float seed, float sharp) {
  vec2 i = floor(p / cell);
  vec4 acc = vec4(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = i + vec2(float(x), float(y));
      float h = hash21(g + seed);
      float low = clamp((g.y + 0.5) * cell / u_res.y, 0.0, 1.0);
      if (h > (0.06 + 0.34 * low * low) * (1.0 - 0.35 * u_day)) continue;
      vec2 c = (g + 0.2 + 0.6 * vec2(hash21(g + seed + 3.7), hash21(g + seed + 9.1))) * cell;
      float r = cell * mix(0.16 + 0.16 * hash21(g + seed + 5.3), 0.07, sharp);
      float d = length(p - c);
      float s = smoothstep(r, r * mix(0.25, 0.8, sharp), d) * mix(0.8, 1.4, sharp);
      s *= 0.75 + 0.25 * sin(u_time * (0.08 + 0.15 * h) + h * 30.0);
      float hc = hash21(g + seed + 7.7);
      vec3 col = hc < 0.62 ? u_colBright : (hc < 0.9 ? u_colHeat : u_colTwilight);
      acc += vec4(col * s, s);
    }
  }
  return acc;
}

/** The city as seen at p: sky, then far and near lights. */
vec3 cityAt(vec2 p, float sharp) {
  vec3 c = skyAt(p);
  vec4 far = cityLights(p + vec2(u_time * 1.5 * u_scale, 0.0), 46.0 * u_scale, 11.0, sharp);
  vec4 near = cityLights(p, 120.0 * u_scale, 0.0, sharp);
  c += far.rgb * 0.18 + near.rgb * 0.32;
  // Lunaris's red among the lights near her panel.
  return mix(c, c + u_colLunaris * (far.a * 0.1 + near.a * 0.2), lunarisNear(p));
}

void main() {
  vec2 p = fieldPos();
  float t = u_time;
  float quiet = quietMask(p);
  float clear;
  vec4 b = glassAt(p, t, 1.0, lunarisNear(p), clear);
  vec3 scene = cityAt(p + b.xy * smoothstep(0.2, 0.7, b.z), b.z);
  scene = glassShade(scene, b, clear, 0.22 - 0.06 * u_day);
  fragColor = out4(scene, 0.92) * u_amp * quiet;
}
