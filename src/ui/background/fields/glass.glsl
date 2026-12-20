// Rain on glass, for fields seen through a window (windowrain, and any later
// window view): beads that form and dry, runs that slide down and leave clear
// trails, and the mist between. Comes after common.glsl and declares the
// gentle rains' uniforms.

uniform float u_day;          // daylight, 0..1
uniform float u_twilight;     // dawn or dusk, 0..1
uniform vec3  u_colTwilight;  // dusk's color
uniform float u_hush;         // the rain easing while Lunaris thinks, 0..1

/**
 * One layer of beads on a grid of `cell` px, each forming, sitting a while and
 * drying, then another forming elsewhere in its cell. `wipe` (0..1) clears
 * them. Returns xy: the offset to look through, z: how much bead, w: its
 * highlight minus its dark rim.
 */
vec4 beads(vec2 p, float cell, float seed, float density, float t, float wipe) {
  vec2 g = floor(p / cell);
  vec4 best = vec4(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 cg = g + vec2(float(x), float(y));
      float h = hash21(cg + seed);
      if (h > density) continue;
      float rate = 0.015 + 0.03 * hash21(cg + seed + 1.3);
      float tt = t * rate + h * 5.0;
      float slot = floor(tt);
      float life = fract(tt);
      vec2 c = (cg + 0.15 + 0.7 * vec2(hash21(cg + slot + 2.1), hash21(cg + slot + 4.7))) * cell;
      float size = 0.1 + 0.24 * pow(hash21(cg + slot + 6.1), 2.0);
      float r = cell * size * smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.75, life) * (1.0 - 0.45 * u_hush) * (1.0 - wipe);
      if (r < 0.6 * u_scale) continue;
      vec2 d = (p - c) / r;
      d.y *= 0.92;
      float q = dot(d, d);
      if (q >= 1.0) continue;
      float m = smoothstep(1.0, 0.7, q);
      if (m <= best.z) continue;
      // A glint up top, a bright crescent along the bottom (light gathered
      // through the drop), a dark rim around the rest.
      float spec = exp(-length(d - vec2(-0.32, -0.42)) * 7.0);
      float edge = smoothstep(0.45, 0.95, q);
      float crescent = edge * smoothstep(0.1, 0.8, d.y);
      float rim = edge * smoothstep(0.2, -0.6, d.y);
      // A lens: the scene behind, flipped and gathered from a wider patch.
      best = vec4(-(p - c) * 5.0, m, spec + crescent * 0.6 - rim * 0.7);
    }
  }
  return best;
}

/** Where a run's path is across, at height y, in column `col` (`w` px wide). */
float runX(float y, float col, float w, float h) {
  return (col + 0.3 + 0.4 * h) * w + sin(y / (37.0 * u_scale) + h * 10.0) * 6.0 * u_scale + sin(y / (13.0 * u_scale) + h * 4.0) * 2.0 * u_scale;
}

/**
 * The glass at p: runs and beads. `amount` (0..1) is how much rain is on it;
 * `wipe` clears it (Lunaris's panel). Returns the lens (xy: the offset to look
 * through, z: how much bead, w: highlight minus rim); `clear` says how much a
 * trail has cleared the mist.
 */
vec4 glassAt(vec2 p, float t, float amount, float near, out float clear) {
  float px = u_scale;
  // Runs: in columns, one bead now and then grows heavy and slides down,
  // stuttering, and its trail stays clear for a while.
  float w = 110.0 * px;
  float col = floor(p.x / w);
  clear = 0.0;
  vec4 head = vec4(0.0);
  for (int k = -1; k <= 1; k++) {
    float cc = col + float(k);
    float h = hash21(vec2(cc, 41.0));
    if (hash21(vec2(cc, 7.3)) > 0.25 + 0.35 * u_events) continue;
    float period = 9.0 + 14.0 * hash21(vec2(cc, 3.9));
    float speed = (70.0 + 70.0 * h) * px;
    float tt = t / period + h * 13.0;
    float age = fract(tt) * period;
    float headY = age * speed + 9.0 * px * sin(age * 2.3 + h * 6.0) - 40.0 * px;
    float fade = 1.0 - 0.7 * u_hush;
    float x = runX(p.y, cc, w, h);
    float dx = abs(p.x - x);
    if (p.y < headY) {
      // The trail: a thin clear line, fogging over again in a few seconds.
      float since = (headY - p.y) / speed;
      clear = max(clear, smoothstep(3.2 * px, 1.0 * px, dx) * exp(-since / 5.0) * fade);
    }
    // The heavy bead at its head.
    float r = (4.5 + 2.5 * h) * px;
    vec2 d = (p - vec2(runX(headY, cc, w, h), headY)) / vec2(r, r * 1.35);
    float q = dot(d, d);
    if (q < 1.0) {
      float m = smoothstep(1.0, 0.7, q) * fade;
      if (m > head.z) head = vec4(-(p - vec2(x, headY)) * 4.0, m, exp(-length(d - vec2(-0.3, -0.45)) * 6.0) * 0.9 - smoothstep(0.55, 1.0, q) * 0.5);
    }
  }

  // Beads: many small ones, a few larger; fewer by Lunaris (the glass there is wiped).
  float wipe = clamp(clear * 1.5 + near * 0.9, 0.0, 1.0);
  vec4 b = beads(p, 30.0 * px, 0.0, 0.6 * amount, t, wipe);
  vec4 b2 = beads(p, 72.0 * px, 17.0, 0.45 * amount, t * 0.7, wipe);
  if (b2.z > b.z) b = b2;
  if (head.z > b.z) b = head;

  return b;
}

/** The scene seen through the glass, with the glass on it: gathered light in the beads, mist elsewhere, glints and rims. */
vec3 glassShade(vec3 scene, vec4 b, float clear, float mist) {
  float m = b.z;
  // Inside a bead the light is gathered: a touch brighter.
  scene *= 1.0 + 0.25 * m;
  // The mist on the glass, except where a bead or a trail has cleared it.
  scene = mix(scene, u_colDim * 1.3 + u_colBright * 0.03, mist * (1.0 - max(m, clear)));
  // Highlights and rims.
  scene += (u_colHeat * 0.5 + u_colDim) * max(b.w, 0.0) * 0.55 * m;
  return scene * (1.0 + min(b.w, 0.0) * 0.7 * m);
}
