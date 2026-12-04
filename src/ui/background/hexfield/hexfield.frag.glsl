#version 300 es
// Hexfield: a living hex lattice behind Inkwell's glass panels.
// Ported from Notepad Omega's HexShield shader ("lit edges, dark smoky
// interiors"; "atmospheric, not noisy"). Inkwell changes: colors come from the
// skin's tokens (u_col*), u_amp/u_events implement the Calm and Static
// levels, and panel 2 is Lunaris (her own hue, her moods).
// Coordinates are DOM pixels (top-left origin) times the render scale.
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2  u_res;
uniform float u_time;
uniform float u_cA;       // center alpha
uniform float u_rA;       // rim alpha
uniform float u_cB;       // corner bonus
uniform float u_sA;       // scan alpha
uniform float u_sFrac;    // scan position [0,1]; -1 = off
uniform float u_hexR;     // hex circumradius px
uniform float u_shimmer;  // warp strength px (0 = still)
uniform float u_amp;      // overall brightness (1 full, lower for calm)
uniform float u_events;   // 1 = random events (burnouts) on, 0 = off
uniform float u_quiet;    // ambient strength deep inside the workspace (the quiet zone), 0..1
uniform vec3  u_colDim;   // field color at rest
uniform vec3  u_colBright;// field color when bright
uniform vec3  u_colHeat;  // events, typing flares
uniform vec3  u_impactA[4];   // xy = px, z = age s
uniform float u_impactStr[4]; // 0 = inactive
uniform vec2  u_mouse;        // px; (-1,-1) = none
uniform vec4  u_panels[3];    // xy = top-left px, zw = size px; zw 0 = none
uniform vec4  u_panelColors[3]; // rgb tint, w = strength (0 = none)
uniform int   u_focusedPanel; // 0 binder, 1 workspace, 2 Lunaris; -1 none
uniform vec3  u_typeFlares[5]; // xy px, z age s (>= 999 inactive)
uniform vec4  u_syncA[3];      // xy origin px, z age s, w angle (z >= 0.8 inactive)

const float PI    = 3.14159265;
const float SQRT3 = 1.7320508;
const float INR   = 0.8660254;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 43.21);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Divergence-free flow: coherent currents that bend the lattice.
vec2 curlFlow(vec2 p, float t) {
  float e = 0.5;
  float n1 = vnoise(p + vec2(0.0, e) + t);
  float n2 = vnoise(p - vec2(0.0, e) + t);
  float n3 = vnoise(p + vec2(e, 0.0) + t);
  float n4 = vnoise(p - vec2(e, 0.0) + t);
  return vec2(n1 - n2, n4 - n3);
}

// Nearest pointy-top hex center; axial coordinates out.
vec2 hexCenter(vec2 px, float R, out vec2 ax) {
  float qf = px.x / (SQRT3 * R) - px.y / (3.0 * R);
  float rf = px.y * (2.0 / 3.0) / R;
  vec3 cr  = round(vec3(qf, rf, -qf - rf));
  vec3 dv  = abs(cr - vec3(qf, rf, -qf - rf));
  if      (dv.x > dv.y && dv.x > dv.z) cr.x = -cr.y - cr.z;
  else if (dv.y > dv.z)                 cr.y = -cr.x - cr.z;
  ax = cr.xy;
  return vec2(SQRT3 * R * (cr.x + cr.y * 0.5), 1.5 * R * cr.y);
}

float hexSDF(vec2 p, float R) {
  p = abs(p);
  return max(p.x, dot(p, vec2(0.5, INR))) - R * INR;
}

vec3 fieldColor(float alpha) {
  float t = clamp(alpha / (u_rA * 0.8), 0.0, 1.0);
  return mix(u_colDim, u_colBright, t);
}

void main() {
  vec2 px = vec2(v_uv.x, 1.0 - v_uv.y) * u_res;
  vec2 w  = u_res;

  // Panels: calm interiors, refractive edges, focus.
  float panelInterior = 0.0;
  float panelEdge     = 0.0;
  float focusedInside = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 r = u_panels[i];
    if (r.z <= 0.0) continue;
    vec2 pmin = r.xy, pmax = r.xy + r.zw;
    vec2 inside = step(pmin, px) * step(px, pmax);
    float ins = inside.x * inside.y;
    panelInterior = max(panelInterior, ins);
    float dToEdge = min(min(px.x - pmin.x, pmax.x - px.x), min(px.y - pmin.y, pmax.y - px.y));
    panelEdge = max(panelEdge, 1.0 - smoothstep(0.0, 25.0, abs(dToEdge)));
    if (u_focusedPanel == i) focusedInside = max(focusedInside, ins);
  }

  if (u_shimmer > 0.0) {
    // Heat shimmer: calmer inside panels so text stays crisp, squeezed at their edges.
    vec2 shimmer = vec2(
      vnoise(px * 0.004 + vec2(u_time * 0.13, u_time * 0.09)),
      vnoise(px * 0.004 + vec2(u_time * 0.07 + 50.0, u_time * 0.11 + 50.0))
    ) - 0.5;
    float warpMul = mix(mix(1.0, 0.30, panelInterior), 3.5, panelEdge);
    px += shimmer * u_shimmer * warpMul;

    // Broad flow plus finer per-cell jitter.
    vec2  flow        = curlFlow(px * 0.003, u_time * 0.08);
    float flowDensity = smoothstep(0.20, 0.65, vnoise(px * 0.0015 + u_time * 0.04));
    float flowMul     = mix(14.0, 3.0, panelInterior) * (1.0 + panelEdge * 0.8);
    px += flow * flowDensity * flowMul;
    vec2 jitter = curlFlow(px * 0.018, u_time * 0.30);
    px += jitter * mix(5.0, 1.0, panelInterior);
  }

  // The lattice leans gently toward the cursor.
  if (u_mouse.x >= 0.0) {
    vec2  toMouse = u_mouse - px;
    float pull    = exp(-dot(toMouse, toMouse) * 0.00012) * 6.0;
    px += normalize(toMouse + vec2(1e-5)) * pull;
  }

  float rearHaze = vnoise(px * 0.0008 + vec2(u_time * 0.04, u_time * 0.03)) - 0.5;

  vec2  vpNorm   = (px - u_res * 0.5) / (u_res * 0.5 + 1.0);
  float depthMul = mix(0.45, 1.0, pow(min(1.0, length(vpNorm)), 1.5));
  float focusMul = mix(1.0, 0.25, focusedInside);
  float dynamicMul = depthMul * focusMul;

  fragColor = vec4(0.0);

  vec2 ax;
  vec2 ctr = hexCenter(px, u_hexR, ax);
  float heatBias = 0.0;

  float h1 = hash(ax);
  float h2 = hash(ax * 1.73 + 0.5);
  float phase      = h1 * 2.0 * PI;
  float freq       = 0.4 + h2 * 0.8;
  float groupPhase = hash(floor(ax / 3.0)) * 2.0 * PI;

  // A few dead cells, more toward the center.
  vec2  norm       = (ctr - w * 0.5) / (w * 0.5 + 1.0);
  float centerness = 1.0 - min(1.0, length(norm));
  if (hash(ax * 2.71 + 1.23) * 100.0 < 3.0 + centerness * 9.0) return;

  // Breathing: 60% with the cell's group, 40% on its own.
  float cellOsc  = 0.5 + 0.5 * sin(phase + u_time * freq * PI * 2.0);
  float groupOsc = 0.5 + 0.5 * sin(groupPhase + u_time * PI / 1.4);
  float alpha = u_cA * (0.6 + 0.4 * (cellOsc * 0.4 + groupOsc * 0.6));

  // Brighter rim (Fresnel-like), slow tension and far-field banding.
  float distC = min(1.0, length(norm));
  alpha += distC * distC * (u_rA - alpha);
  alpha *= 0.70 + vnoise(px * 0.0006 + vec2(u_time * 0.025, u_time * 0.02)) * 0.70;
  alpha *= 0.92 + vnoise(px * 0.00035 + vec2(u_time * 0.012, 0.0)) * 0.16;

  // Panel edges glow; gaps between two panels glow more.
  alpha = min(1.0, alpha + panelEdge * 0.20);
  float panelEdge2nd = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 r = u_panels[i];
    if (r.z <= 0.0) continue;
    vec2 pmin = r.xy, pmax = r.xy + r.zw;
    float dI = min(min(px.x - pmin.x, pmax.x - px.x), min(px.y - pmin.y, pmax.y - px.y));
    float influence = 1.0 - smoothstep(0.0, 25.0, abs(dI));
    if (influence < panelEdge - 0.001) panelEdge2nd = max(panelEdge2nd, influence);
  }
  alpha = min(1.0, alpha + panelEdge * panelEdge2nd * 0.18);

  // The focused panel radiates a halo outside its bounds.
  if (u_focusedPanel >= 0) {
    vec4 fr = u_focusedPanel == 0 ? u_panels[0] : (u_focusedPanel == 1 ? u_panels[1] : u_panels[2]);
    if (fr.z > 0.0) {
      vec2 q = max(fr.xy - px, max(vec2(0.0), px - (fr.xy + fr.zw)));
      float halo = 1.0 - smoothstep(0.0, 80.0, length(q));
      alpha = min(1.0, alpha + halo * (1.0 - focusedInside) * 0.15);
    }
  }

  // Some cells periodically dissolve with broken edges.
  float dissolveSeed = hash(ax * 4.13 + 6.28);
  if (dissolveSeed > 0.75) {
    float cycle = 8.0 + dissolveSeed * 22.0;
    float ph    = mod(u_time + dissolveSeed * cycle, cycle);
    float dissolve = smoothstep(0.0, 1.5, ph) * (1.0 - smoothstep(1.5, 3.0, ph));
    if (dissolve > 0.0) {
      float edgeNoise = vnoise(px * 0.08 + u_time * 0.5) - 0.5;
      alpha *= 1.0 - dissolve * (0.85 + edgeNoise * 0.30);
    }
  }

  alpha *= 1.0 + rearHaze * 0.25;

  // Quiet zone (Inkwell): behind the workspace, where the writer reads, the
  // ambient lattice fades to u_quiet, ramping in over 70px so the workspace's
  // edges stay lit. Reactions below (pointer, typing, pulses, impacts) are
  // added after this, so they still show inside it.
  float quietMul = 1.0;
  vec4 wr = u_panels[1];
  if (wr.z > 0.0) {
    float inside = min(min(px.x - wr.x, wr.x + wr.z - px.x), min(px.y - wr.y, wr.y + wr.w - px.y));
    quietMul = mix(1.0, u_quiet, smoothstep(0.0, 70.0, inside));
  }
  alpha *= quietMul;

  // Cursor: the few cells right around it brighten.
  if (u_mouse.x >= 0.0) {
    float dM = length(ctr - u_mouse);
    float reach = u_hexR * 2.5;
    if (dM < reach) alpha = min(1.0, alpha + (1.0 - dM / reach) * 0.12);
  }

  // Typing: the cell at the caret flickers, like a key registering.
  for (int i = 0; i < 5; i++) {
    vec3 tf = u_typeFlares[i];
    if (tf.z >= 0.6) continue;
    if (length(ctr - tf.xy) > u_hexR * 1.2) continue;
    float t = 1.0 - tf.z / 0.6;
    float a = t * t * 0.55;
    alpha = min(1.0, alpha + a);
    heatBias = max(heatBias, a * 0.6);
  }

  // Burnouts: rare single cells flash hot (events only).
  if (u_events > 0.5) {
    float seed  = hash(ax * 7.31 + 2.18);
    float cycle = 20.0 + seed * 35.0;
    float since = mod(u_time + seed * cycle, cycle);
    if (since < 1.5) {
      float bt = since / 1.5;
      float a  = (1.0 - bt) * (1.0 - bt) * 0.95 * dynamicMul;
      alpha = min(1.0, alpha + a);
      heatBias = max(heatBias, a * 0.7);
    }
  }

  // Sync pulses: straight wave fronts sweeping the lattice.
  for (int i = 0; i < 3; i++) {
    vec4 sp = u_syncA[i];
    if (sp.z >= 0.8) continue;
    vec2  dir   = vec2(cos(sp.w), sin(sp.w));
    float front = dot(px - sp.xy, dir) - sp.z * 900.0;
    float band  = exp(-front * front * 0.0008);
    alpha = min(1.0, alpha + band * (1.0 - sp.z / 0.8) * 0.45);
  }

  // Impacts: expanding rings.
  for (int i = 0; i < 4; i++) {
    float str = u_impactStr[i];
    if (str <= 0.0) continue;
    vec3  imp  = u_impactA[i];
    float age  = imp.z;
    float dImp = length(ctr - imp.xy);
    float ringPeak = exp(-abs(dImp - age * 380.0) * 0.025);
    float coreGlow = exp(-dImp * 0.012) * exp(-age * 2.5);
    float a = (ringPeak + coreGlow * 0.6) * exp(-age * 1.3) * str * dynamicMul;
    alpha = min(1.0, alpha + a * (1.0 - alpha));
    heatBias = max(heatBias, a);
  }

  // Corner and edge-midpoint emitters.
  float cd = min(min(length(ctr), length(w - ctr)), min(length(vec2(w.x - ctr.x, ctr.y)), length(vec2(ctr.x, w.y - ctr.y))));
  if (cd < u_hexR * 6.0) alpha = min(1.0, alpha + (1.0 - cd / (u_hexR * 6.0)) * u_cB * quietMul);
  float ed = min(min(length(vec2(ctr.x - w.x * 0.5, ctr.y)), length(vec2(ctr.x - w.x * 0.5, w.y - ctr.y))),
                 min(length(vec2(ctr.x, ctr.y - w.y * 0.5)), length(vec2(w.x - ctr.x, ctr.y - w.y * 0.5))));
  if (ed < u_hexR * 3.5) alpha = min(1.0, alpha + (1.0 - ed / (u_hexR * 3.5)) * u_cB * 0.55 * quietMul);

  // Slow diagonal scan.
  if (u_sFrac >= 0.0) {
    float diag  = w.x + w.y;
    float scanW = diag * 0.12;
    float sd    = abs((ctr.x + ctr.y) - u_sFrac * diag);
    if (sd < scanW) alpha = min(1.0, alpha + (1.0 - sd / scanW) * max(0.0, u_sA - alpha) * quietMul);
  }

  alpha *= u_amp;

  // Stroke from the distance to the lattice boundary (two nearest centers),
  // which stays continuous under distortion: no 1px shimmer.
  float d   = hexSDF(px - ctr, u_hexR);
  float dC1 = length(px - ctr);
  float dC2 = 1e10;
  vec2  secondCtr = ctr;
  vec2 nbrs[6] = vec2[6](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0));
  for (int i = 0; i < 6; i++) {
    vec2 axN = ax + nbrs[i];
    vec2 cN  = vec2(SQRT3 * u_hexR * (axN.x + axN.y * 0.5), 1.5 * u_hexR * axN.y);
    float dN = length(px - cN);
    if (dN < dC2) { dC2 = dN; secondCtr = cN; }
  }
  float dEdge = (dC2 - dC1) * 0.5;

  // Some single edges fade out now and then.
  vec2  toC2 = secondCtr - ctr;
  float edgeIdx = mod(floor((atan(toC2.y, toC2.x) + PI) / (PI / 3.0)), 6.0);
  float edgeSeed = hash(ax * 13.7 + vec2(edgeIdx * 7.3, edgeIdx * 3.1));
  float edgeAlphaMul = 1.0;
  if (edgeSeed > 0.85) {
    float ph = mod(u_time + edgeSeed * 18.0, 18.0);
    float fade = smoothstep(0.0, 1.2, ph) * (1.0 - smoothstep(1.3, 2.5, ph));
    if (fade > 0.0) edgeAlphaMul = 1.0 - fade * (0.9 + (vnoise(px * 0.12 + u_time * 0.7) - 0.5) * 0.35);
  }

  float edgeWidth = mix(1.6, 1.0, panelEdge);
  float stroke    = (1.0 - smoothstep(0.0, edgeWidth, dEdge)) * min(1.0, alpha * 1.35) * edgeAlphaMul;
  float innerHaze = step(d, 0.0) * alpha * 0.05 * (0.5 + 0.5 * vnoise(px * 0.05 + u_time * 0.15));
  float glow = alpha > u_rA * 0.88 ? exp(-max(0.0, d) * 0.40) * alpha * 0.55 : 0.0;

  vec3 col = fieldColor(alpha);
  // Panel tints (Lunaris's hue around her panel), feathered 40px.
  for (int i = 0; i < 3; i++) {
    vec4 cz = u_panelColors[i];
    if (cz.w <= 0.0) continue;
    vec4 r = u_panels[i];
    if (r.z <= 0.0) continue;
    vec2 q = max(r.xy - ctr, max(vec2(0.0), ctr - (r.xy + r.zw)));
    col = mix(col, cz.xyz, (1.0 - smoothstep(0.0, 40.0, length(q))) * cz.w * 0.55);
  }
  if (heatBias > 0.0) col = mix(col, u_colHeat, smoothstep(0.0, 1.0, heatBias));

  // Same output as Omega's (color times coverage, on a non-premultiplied
  // canvas): dim strokes fall off faster, which the look was tuned around.
  float contrib = min(1.0, stroke + innerHaze + glow);
  fragColor = vec4(col * contrib, contrib);
}
