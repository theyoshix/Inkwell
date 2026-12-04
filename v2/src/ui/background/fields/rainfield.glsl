// Rainfield (Neon Rain): a city's signs out of focus behind falling rain,
// thicker low down, with a purple smog over the street and the signs
// reflected in it. Now and then a sign buzzes. The rain catches the light of
// the signs near it and of the pointer; typing lands a raindrop that ripples;
// Lunaris's moods light a ring like a sign switching on, and while she thinks
// a sweep of her color runs through the rain.

uniform vec3 u_colSign;       // the third sign color (amber), beside bright and heat

/** One of the sign colors, picked by `h` in 0..1: mostly magenta, some cyan, a little amber. */
vec3 signColor(float h) {
  return h < 0.55 ? u_colBright : (h < 0.85 ? u_colHeat : u_colSign);
}

/**
 * Out-of-focus lights on a jittered grid of `cell` px, fewer toward the top.
 * Returns the summed color (rgb, weighted) and strength (a); `halo` collects a
 * wider glow, for lighting the rain.
 */
vec4 bokeh(vec2 p, float cell, float seed, float t, inout float halo) {
  vec2 i = floor(p / cell);
  vec4 acc = vec4(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = i + vec2(float(x), float(y));
      float h = hash21(g + seed);
      float low = clamp((g.y + 0.5) * cell / u_res.y, 0.0, 1.0);
      if (h > 0.12 + 0.3 * low) continue;
      vec2 c = (g + 0.2 + 0.6 * vec2(hash21(g + seed + 3.7), hash21(g + seed + 9.1))) * cell;
      float r = cell * (0.12 + 0.2 * hash21(g + seed + 5.3));
      float d = length(p - c);
      float disc = smoothstep(r, r * 0.55, d) * 0.75 + exp(-abs(d - r * 0.9) / (1.5 * u_scale)) * 0.3;
      // A slow breathing; now and then (with events on) a sign buzzes off and on.
      float k = 0.65 + 0.35 * sin(t * (0.25 + h) + h * 40.0);
      float buzzing = step(0.985, fract(t * 0.02 + hash21(g + seed + 1.1))) * u_events;
      k *= 1.0 - buzzing * step(0.5, hash21(vec2(floor(t * 16.0), h)));
      float s = disc * k;
      acc += vec4(signColor(hash21(g + seed + 7.7)) * s, s);
      halo += exp(-d / (r * 2.5)) * k;
    }
  }
  return acc;
}

/** Rain: thin streaks falling down slanted columns `w` px apart (speed px/s, length px); brightest at the drop's head. */
float rain(vec2 p, float w, float speed, float len, float seed, float t) {
  float x = p.x + p.y * 0.16;
  float col = floor(x / w);
  float h = hash21(vec2(col, seed));
  if (hash21(vec2(seed, col)) > 0.6) return 0.0;
  float dx = abs(x - (col + 0.2 + 0.6 * h) * w);
  float period = len * (5.0 + 6.0 * hash21(vec2(col, seed + 2.0)));
  float f = fract((p.y - t * speed * (0.85 + 0.3 * h)) / period + h * 7.0);
  float streak = smoothstep(1.0 - len / period, 1.0, f);
  return streak * smoothstep(0.9 * u_scale, 0.1 * u_scale, dx);
}

void main() {
  vec2 p = fieldPos();
  float px = u_scale;
  float t = u_time;
  float quiet = quietMask(p);
  vec4 acc = vec4(0.0);

  // The smog: the city's glow, purple, thicker toward the street.
  over(acc, u_colDim, smoothstep(0.3, 1.0, p.y / u_res.y) * 0.32);

  // The signs: two depths, the far one drifting.
  float halo = 0.0;
  vec4 b = bokeh(p, 120.0 * px, 0.0, t, halo);
  b += bokeh(p + vec2(t * 3.0 * px, 0.0), 70.0 * px, 31.0, t, halo) * 0.6;
  // The wet street: the lowest signs mirrored, stretched and wavering.
  float street = u_res.y * 0.86;
  if (p.y > street) {
    float depth = p.y - street;
    vec2 m = vec2(p.x + sin(p.y / (5.0 * px) + t * 1.7) * 2.0 * px, street - depth * 0.35);
    float unused = 0.0;
    b += bokeh(m, 120.0 * px, 0.0, t, unused) * 0.5 * exp(-depth / (u_res.y * 0.08));
  }
  vec3 lightCol = b.a > 0.001 ? b.rgb / b.a : u_colBright;
  // Near Lunaris's panel the signs take her red.
  lightCol = mix(lightCol, u_colLunaris, lunarisNear(p));
  over(acc, lightCol, b.a * 0.14);

  // The rain, near and far; lit by the signs, the pointer and her thinking sweep.
  float drops = rain(p, 14.0 * px, 700.0 * px, 46.0 * px, 1.0, t) * 0.16 + rain(p, 8.0 * px, 480.0 * px, 28.0 * px, 7.0, t) * 0.08;
  float lift = clamp(halo, 0.0, 1.5);
  if (u_mouse.x >= 0.0) lift += 0.8 * exp(-length(p - u_mouse) / (120.0 * px));
  float sweep = 0.0;
  for (int i = 0; i < 3; i++) sweep += pulseFront(p, u_pulses[i], 700.0, 40.0);
  vec3 rainCol = mix(u_colDim * 2.0 + 0.3, lightCol, clamp(halo, 0.0, 1.0));
  rainCol = mix(rainCol, u_colLunaris, clamp(sweep, 0.0, 1.0));
  over(acc, rainCol, drops * (1.0 + lift + sweep * 3.0));

  // Typing: a raindrop lands where you type and ripples out (an ellipse: seen at an angle).
  for (int i = 0; i < 5; i++) {
    vec3 f = u_flares[i];
    if (f.z >= FLARE_LIFE) continue;
    float k = f.z / FLARE_LIFE;
    float d = length((p - f.xy) * vec2(1.0, 2.2));
    over(acc, u_colBright, exp(-abs(d - k * 26.0 * px) / (1.2 * px)) * (1.0 - k) * 0.5);
  }
  // Moods: a ring lit like a sign switching on; amber when it's strong (concern).
  for (int i = 0; i < 4; i++) {
    float e = ringEdge(length(p - u_rings[i].xy), u_rings[i], 200.0, 3.0);
    over(acc, u_rings[i].w > 0.8 ? u_colSign : u_colBright, e * 0.5);
  }
  over(acc, u_colLunaris, lunarisNear(p) * 0.08);

  fragColor = acc * u_amp * quiet;
}
