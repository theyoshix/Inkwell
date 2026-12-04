// Tracefield (Hardlight): circuit traces on a fine grid, brightest in the
// gutters between panels. Now and then a packet of light runs along a trace;
// typing lights the traces near the caret, and Lunaris's moods send a square
// HUD ring (or a sweep) across them.

const float GRID = 24.0;     // lane spacing, px
const float SEG = 7.0;       // cells per lane segment slot

/** The nearest horizontal (or, transposed, vertical) trace: distance, brightness of any packet, and a pad at either end. */
vec3 lane(vec2 p, float g, float density, float seed) {
  float j = floor(p.y / g);
  float y = (j + 0.5) * g;
  float slot = floor(p.x / (g * SEG));
  float h = hash21(vec2(j, slot) + seed);
  if (h > density) return vec3(1e5, 0.0, 1e5);
  float a = (slot * SEG + floor(hash21(vec2(slot, j) + seed + 3.1) * 2.0) + 0.5) * g;
  float b = a + (2.0 + floor(hash21(vec2(j, slot) + seed + 7.7) * 4.0)) * g;
  float d = segDist(p, vec2(a, y), vec2(b, y));
  float pad = min(length(p - vec2(a, y)), length(p - vec2(b, y)));
  // A packet runs end to end for a while, then the trace rests.
  float cycle = u_time * 0.07 + hash21(vec2(slot, j) + seed + 1.9);
  float sending = step(0.93, fract(cycle * 0.5));
  float pos = a + fract(cycle * 3.0) * (b - a);
  float behind = pos - p.x;
  float packet = sending * step(abs(p.y - y), 2.0 * u_scale) * step(a, p.x) * step(p.x, b) * (behind >= 0.0 ? exp(-behind / (18.0 * u_scale)) : exp(behind / (2.0 * u_scale)));
  return vec3(d, packet, pad);
}

void main() {
  vec2 p = fieldPos();
  float g = GRID * u_scale;
  float quiet = quietMask(p);

  vec3 h = lane(p, g, 0.24, 0.0);
  vec3 v = lane(p.yx + vec2(g * 0.5, 0.0), g, 0.12, 11.0);
  float d = min(h.x, v.x);
  float pad = min(h.z, v.z);
  float packet = max(h.y, v.y);

  float px = u_scale;
  float trace = smoothstep(1.1 * px, 0.2 * px, d);
  float padRing = smoothstep(1.0 * px, 0.0, abs(pad - 2.6 * px));
  // A faint dot at every grid crossing: the HUD's reference grid.
  vec2 cell = mod(p, g) - g * 0.5;
  float dot0 = smoothstep(0.9 * px, 0.2 * px, length(cell)) * 0.35;

  // What lights traces up: the pointer, typing, rings, pulses.
  float lift = 0.0;
  if (u_mouse.x >= 0.0) lift += 0.6 * exp(-length(p - u_mouse) / (110.0 * px));
  for (int i = 0; i < 5; i++) lift += 1.6 * flareGlow(p, u_flares[i], 70.0);
  float heat = 0.0;
  float rings = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 q = abs(p - u_rings[i].xy);
    float e = ringEdge(max(q.x, q.y), u_rings[i], 220.0, 3.0);
    rings += e;
    heat += u_rings[i].w > 0.8 ? e : 0.0;
  }
  float sweep = 0.0;
  for (int i = 0; i < 3; i++) sweep += pulseFront(p, u_pulses[i], 900.0, 26.0);
  lift += rings * 2.0 + sweep * 1.5;

  float base = (trace * 0.13 + padRing * 0.2 + dot0 * 0.1) * (1.0 + lift);
  float bright = packet * 0.55 + (trace + padRing) * min(lift, 2.0) * 0.18 + rings * 0.12;

  vec3 col = mix(u_colDim * 2.2, u_colBright, clamp(bright * 1.5 + 0.15, 0.0, 1.0));
  col = mix(col, u_colHeat, clamp(heat, 0.0, 1.0));
  col = mix(col, u_colLunaris, lunarisNear(p) * 0.7);
  // In the gutters between panels the traces show at full strength: that's
  // where they're meant to be seen (behind panels the glass hides them anyway).
  // With no panels (the welcome screen) everything stays at the calm level.
  float edge = min(min(panelDist(p, u_panels[0]), panelDist(p, u_panels[1])), panelDist(p, u_panels[2]));
  float gutter = u_panels[1].z > 0.0 ? step(0.0, edge) : 0.0;
  float alpha = (base + bright) * mix(1.0, 2.6, gutter) * u_amp * quiet;
  fragColor = out4(col, alpha);
}
