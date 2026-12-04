// Orrery (Astrolabe): engraved brass rings around the workspace, each with
// its own tick scale turning slowly, planets on some of them, and faint
// rete lines through the center. Typing strikes a small glint at the caret;
// Lunaris's moods send a circle out across the rings, or a sweep that
// brightens them as it passes.

const float RINGS_N = 9.0;

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float quiet = quietMask(p);

  // Centered on the workspace (or the screen).
  vec4 ws = u_panels[1];
  vec2 c = ws.z > 0.0 ? ws.xy + ws.zw * 0.5 : u_res * 0.5;
  vec2 rel = p - c;
  float r = length(rel);
  float ang = atan(rel.y, rel.x);
  float base = 150.0 * px;

  float lines = 0.0;
  float bright = 0.0;
  for (float k = 1.0; k <= RINGS_N; k += 1.0) {
    float rk = base * pow(k, 1.12);
    float dr = r - rk;
    // The ring: a hairline, doubled on every third.
    float ring = smoothstep(1.0 * px, 0.2 * px, abs(dr));
    if (mod(k, 3.0) == 0.0) ring += smoothstep(0.8 * px, 0.1 * px, abs(dr - 4.0 * px));
    // Its tick scale, just outside, turning at its own pace and direction.
    float spin = u_time * 0.006 * (mod(k, 2.0) == 0.0 ? 1.0 : -1.0) / k;
    float a = (ang + spin) / (2.0 * PI);
    float fine = 72.0 + 24.0 * mod(k, 2.0);
    float tf = abs(fract(a * fine + 0.5) - 0.5) * 2.0 * PI * r / fine;
    float tc = abs(fract(a * 12.0 + 0.5) - 0.5) * 2.0 * PI * r / 12.0;
    float band = step(0.0, dr) * step(dr, 5.0 * px);
    float bandLong = step(0.0, dr) * step(dr, 10.0 * px);
    float ticks = band * smoothstep(0.9 * px, 0.2 * px, tf) * 0.6 + bandLong * smoothstep(1.2 * px, 0.3 * px, tc);
    lines += ring * 0.7 + ticks * 0.5;
    // A planet on every other ring, with a short fading trail behind it.
    if (mod(k, 2.0) == 0.0) {
      float pa = hash21(vec2(k, 4.2)) * 2.0 * PI + u_time * 0.02 / k;
      vec2 pp = c + rk * vec2(cos(pa), sin(pa));
      float body = smoothstep(3.4 * px, 2.0 * px, length(p - pp));
      float behind = mod(pa - ang + 2.0 * PI, 2.0 * PI);
      float trail = smoothstep(1.4 * px, 0.2 * px, abs(dr)) * exp(-behind * rk / (60.0 * px)) * step(behind, 1.5);
      bright += body + trail * 0.6;
    }
  }
  // The rete: twelve faint lines through the center, turning slower than anything.
  float spoke = abs(fract((ang + u_time * 0.002) / (2.0 * PI) * 12.0 + 0.5) - 0.5) * 2.0 * PI * r / 12.0;
  lines += smoothstep(0.7 * px, 0.1 * px, spoke) * smoothstep(base * 0.6, base * 1.2, r) * 0.25;

  // What brightens the brass: the pointer, typing, rings, sweeps.
  float lift = 0.0;
  if (u_mouse.x >= 0.0) lift += 0.5 * exp(-length(p - u_mouse) / (130.0 * px));
  float glint = 0.0;
  for (int i = 0; i < 5; i++) {
    float g = flareGlow(p, u_flares[i], 10.0);
    vec2 o = abs(p - u_flares[i].xy);
    // A four-pointed star: thin arms along the axes.
    float arms = u_flares[i].z < FLARE_LIFE ? exp(-min(o.x, o.y) / (0.8 * px)) * exp(-max(o.x, o.y) / (16.0 * px)) * (1.0 - u_flares[i].z / FLARE_LIFE) : 0.0;
    glint += g + arms;
    lift += 1.2 * flareGlow(p, u_flares[i], 60.0);
  }
  float heat = 0.0;
  for (int i = 0; i < 4; i++) {
    float e = ringEdge(length(p - u_rings[i].xy), u_rings[i], 200.0, 2.5);
    bright += e * 0.6;
    lift += e * 2.5;
    heat += u_rings[i].w > 0.8 ? e : 0.0;
  }
  for (int i = 0; i < 3; i++) lift += 1.5 * pulseFront(p, u_pulses[i], 800.0, 40.0);

  float alpha = (lines * 0.2 * (1.0 + lift) + bright * 0.75 + glint * 0.8) * u_amp * quiet;
  vec3 col = mix(u_colDim * 2.4, u_colBright, clamp((bright + glint) * 1.2 + lift * 0.25 + 0.2, 0.0, 1.0));
  col = mix(col, u_colHeat, clamp(heat + glint * 0.6, 0.0, 1.0));
  col = mix(col, u_colLunaris, lunarisNear(p) * 0.6);
  fragColor = out4(min(col, vec3(1.0)), alpha);
}
