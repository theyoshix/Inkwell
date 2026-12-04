#version 300 es
// The start of every shader run by shaderField.ts: its uniforms and shared
// helpers. Positions are DOM pixels (top-left origin) times the render scale.
// Output is premultiplied (see out4).
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2  u_res;
uniform float u_time;
uniform float u_amp;          // overall strength
uniform float u_quiet;        // strength left deep inside the workspace
uniform float u_events;       // 1 = the field's own events run
uniform float u_scale;        // render scale (px sizes are multiplied by it)
uniform vec4  u_panels[3];    // binder, workspace, Lunaris (xy, size; size 0 = absent)
uniform int   u_focusedPanel; // -1 = none
uniform vec2  u_mouse;        // px; (-1,-1) = none
uniform vec3  u_colDim;
uniform vec3  u_colBright;
uniform vec3  u_colHeat;
uniform vec3  u_colLunaris;
uniform float u_tint;         // Lunaris's hue around her panel, 0..1
uniform vec3  u_flares[5];    // typing: xy px, z age s (>= 999 none)
uniform vec4  u_rings[4];     // xy px, z age s, w strength (0 none)
uniform vec4  u_pulses[3];    // xy px, z age s (>= 999 none), w angle

const float PI = 3.14159265;
const float FLARE_LIFE = 0.8;
const float RING_LIFE = 2.5;
const float PULSE_LIFE = 1.2;

/** This fragment's position: DOM pixels × scale, y down. */
vec2 fieldPos() { return vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y); }

/** Signed distance to a panel's rectangle (negative inside); far away if it's absent. */
float panelDist(vec2 p, vec4 r) {
  if (r.z <= 0.0) return 1e5;
  vec2 d = abs(p - (r.xy + r.zw * 0.5)) - r.zw * 0.5;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

/** Full strength in the gutters, `u_quiet` deep inside the workspace. */
float quietMask(vec2 p) {
  float inside = smoothstep(0.0, 140.0 * u_scale, -panelDist(p, u_panels[1]));
  return mix(1.0, u_quiet, inside);
}

/** How much Lunaris's hue shows here: strongest along her panel, gone ~200 px away. */
float lunarisNear(vec2 p) {
  float d = panelDist(p, u_panels[2]);
  if (d > 1e4) return 0.0;
  return u_tint * exp(-max(d, 0.0) / (200.0 * u_scale)) * 0.8;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.4);
    a *= 0.5;
  }
  return v;
}

/** Distance from p to the segment a-b. */
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

/** Premultiplied output of a color at an alpha. */
vec4 out4(vec3 color, float alpha) {
  float a = clamp(alpha, 0.0, 1.0);
  return vec4(color * a, a);
}

/** Paint a layer of `col` at alpha `a` over what's there (premultiplied). */
void over(inout vec4 acc, vec3 col, float a) {
  a = clamp(a, 0.0, 1.0);
  acc = vec4(col * a + acc.rgb * (1.0 - a), a + acc.a * (1.0 - a));
}

/** A pulse's straight wave front (speed px/s, width px): 1 on the front, fading with age; 0 when none. */
float pulseFront(vec2 p, vec4 pulse, float speed, float width) {
  if (pulse.z >= PULSE_LIFE) return 0.0;
  vec2 dir = vec2(cos(pulse.w), sin(pulse.w));
  float along = dot(p - pulse.xy, dir) - pulse.z * speed * u_scale;
  return exp(-abs(along) / (width * u_scale)) * (1.0 - pulse.z / PULSE_LIFE);
}

/** A ring's expanding edge (speed px/s, width px): its strength on the edge, fading with age; 0 when none. */
float ringEdge(float dist, vec4 ring, float speed, float width) {
  if (ring.w <= 0.0 || ring.z >= RING_LIFE) return 0.0;
  float r = ring.z * speed * u_scale;
  return ring.w * exp(-abs(dist - r) / (width * u_scale)) * (1.0 - ring.z / RING_LIFE);
}

/** A typing flare's glow at distance `dist` (radius px): bright at first, gone after FLARE_LIFE. */
float flareGlow(vec2 p, vec3 flare, float radius) {
  if (flare.z >= FLARE_LIFE) return 0.0;
  float k = 1.0 - flare.z / FLARE_LIFE;
  return k * k * exp(-length(p - flare.xy) / (radius * u_scale));
}

// ---- the field itself follows ----
