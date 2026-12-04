// Inkfield (Ink & Void): ink diffusing through dark water, very slowly, with
// an oil-slick sheen (thin-film colors) along the edges of the clouds.
// Typing lets a drop of ink fall at the caret and spread; Lunaris's moods
// send a ripple through the ink, or a sweep of sheen across it.

/** Thin-film interference: the colors of oil on water, from a film thickness. */
vec3 film(float t) {
  return 0.5 + 0.5 * cos(2.0 * PI * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float quiet = quietMask(p);

  // Rings push the ink outward as they pass.
  vec2 warp = vec2(0.0);
  float rings = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 off = p - u_rings[i].xy;
    float e = ringEdge(length(off), u_rings[i], 160.0, 22.0);
    rings += e;
    warp += normalize(off + 1e-4) * e * 14.0 * px;
  }
  // The pointer drags the ink a little.
  if (u_mouse.x >= 0.0) {
    vec2 off = p - u_mouse;
    warp += normalize(off + 1e-4) * 10.0 * px * exp(-length(off) / (140.0 * px));
  }

  vec2 q = (p - warp) / (460.0 * px);
  float t = u_time * 0.018;
  vec2 w1 = vec2(fbm(q + vec2(0.0, t)), fbm(q + vec2(5.2, 1.3) - t));
  vec2 w2 = vec2(fbm(q + 2.6 * w1 + vec2(1.7, 9.2) + t * 0.6), fbm(q + 2.6 * w1 + vec2(8.3, 2.8) - t * 0.4));
  float dens = fbm(q + 2.2 * w2);

  // Drops from typing: ink that blooms out and thins as it spreads.
  for (int i = 0; i < 5; i++) {
    vec3 f = u_flares[i];
    if (f.z >= FLARE_LIFE) continue;
    float k = f.z / FLARE_LIFE;
    float r = (10.0 + 46.0 * sqrt(k)) * px;
    float edge = fbm((p - f.xy) / (18.0 * px) + float(i) * 3.7) * 0.5;
    dens += (1.0 - k) * 0.35 * smoothstep(r * (1.0 + edge), r * 0.3, length(p - f.xy));
  }

  float ink = smoothstep(0.48, 0.82, dens);
  float ridge = pow(clamp(1.0 - abs(dens - 0.6) / 0.07, 0.0, 1.0), 2.0);

  float sweep = 0.0;
  for (int i = 0; i < 3; i++) sweep += pulseFront(p, u_pulses[i], 700.0, 60.0);

  vec3 sheen = mix(u_colBright, film(dens * 2.4 + w2.x * 0.9 + t), 0.5);
  sheen = mix(sheen, u_colLunaris, lunarisNear(p) * 0.6);
  // Two layers, premultiplied: the ink body, and the sheen over it.
  float aInk = ink * 0.55;
  float aSheen = clamp(ridge * (0.22 + 0.5 * sweep + 0.4 * rings), 0.0, 1.0);
  vec3 inkCol = min(u_colDim * 1.6, vec3(1.0));
  vec3 c = sheen * aSheen + inkCol * aInk * (1.0 - aSheen);
  float a = aSheen + aInk * (1.0 - aSheen);
  float m = clamp(u_amp * quiet, 0.0, 1.0);
  fragColor = vec4(c * m, a * m);
}
