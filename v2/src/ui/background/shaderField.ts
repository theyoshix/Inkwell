/**
 * The frame loop the newer backgrounds share (tracefield, inkfield, orrery,
 * sunfield, rainfield):
 * one fragment shader, one fixed set of uniforms, and the runtime rules every
 * field follows: an FPS cap, Still draws one frame, the render scale drops
 * while frames run late, start/stop for hidden windows. Each field is then
 * only its shader and its looks.
 *
 * Coordinates passed to the shader are canvas pixels (CSS px × scale), with
 * y down like the DOM; shaders flip `gl_FragCoord.y` themselves.
 *
 * Every shader written for this loop declares exactly SHADER_FIELD_UNIFORMS
 * and outputs premultiplied color (WebView2 composites canvases that way).
 */
import { createProgram, type FieldRenderer, type PanelRect, type SkyFrame } from './field'
import { FALLBACK_COLORS, type FieldColors } from './hexfield/params'

/** How a field moves at one effects level. */
export interface FieldLook {
  /** Overall strength, 0..1. */
  amp: number
  /** Strength left deep inside the workspace, 0..1 (the quiet zone behind the writer's work). */
  quiet: number
  /** Multiplier on elapsed time (lower = slower; 0 = frozen). */
  timeScale: number
  /** Random rings and pulses of its own (reactions to Lunaris and typing show either way). */
  events: boolean
  /** Frames per second cap; 0 = one still frame. */
  fps: number
}

/** A field's looks at the three levels that draw anything. */
export type FieldLooks = Record<'full' | 'calm' | 'static', FieldLook>

/** Calm is slower and eventless; Still is one frame. The usual looks, for fields that need nothing else. */
export const STANDARD_LOOKS: FieldLooks = {
  full: { amp: 1, quiet: 0.25, timeScale: 1, events: true, fps: 30 },
  calm: { amp: 0.8, quiet: 0.2, timeScale: 0.45, events: false, fps: 24 },
  static: { amp: 0.8, quiet: 0.2, timeScale: 0, events: false, fps: 0 },
}

/** What the loop sets; a shader for it declares exactly these (a test checks each one). */
export const SHADER_FIELD_UNIFORMS = [
  'u_res', 'u_time', 'u_amp', 'u_quiet', 'u_events', 'u_scale',
  'u_panels', 'u_focusedPanel', 'u_mouse',
  'u_colDim', 'u_colBright', 'u_colHeat', 'u_colLunaris', 'u_tint',
  'u_flares', 'u_rings', 'u_pulses',
] as const

/** Typing flares kept at once (`u_flares[i]` = x, y, age in s; age ≥ 999 = none). */
export const FLARES = 5
/** Rings kept at once (`u_rings[i]` = x, y, age in s, strength 0..1; strength 0 = none). */
export const RINGS = 4
/** Pulses kept at once (`u_pulses[i]` = x, y, age in s, angle; age ≥ 999 = none). */
export const PULSES = 3
/** How long a typing flare lasts, s (shaders fade it over this; common.glsl repeats these). */
export const FLARE_LIFE = 0.8
/** How long a ring lasts, s. */
export const RING_LIFE = 2.5
/** How long a pulse lasts, s. */
export const PULSE_LIFE = 1.2

/** What a field's own uniforms are worked out from, each frame. */
export interface FieldFrame {
  /** Seconds since the last frame (0 for a still frame). */
  dt: number
  /** Canvas size, px, and the render scale (CSS px × scale = canvas px). */
  width: number
  height: number
  scale: number
  /** The panels in CSS px (binder, workspace, Lunaris; null = absent). */
  panels: readonly (PanelRect | null)[]
  /** The sky, once BackgroundLayer has sent it. */
  sky: SkyFrame | null
  /** The skin's field colors (twilight included, which the shared uniforms leave out). */
  colors: FieldColors
  /** Seconds since the newest pulse (Infinity if none yet): Lunaris thinking sends one every 1.8 s. */
  sincePulse: number
}

/** A field's own uniforms, beyond the shared ones: their names (declared in its shader) and how to set them. */
export interface FieldExtras {
  names: readonly string[]
  /** Called before every draw; set each uniform with `gl.uniform…(loc(name), …)`. */
  set(gl: WebGL2RenderingContext, loc: (name: string) => WebGLUniformLocation | null, frame: FieldFrame): void
}

/** What makes one field: its name (for errors), shader, looks, and any uniforms of its own. */
export interface ShaderFieldSpec {
  name: string
  frag: string
  looks: FieldLooks
  extras?: FieldExtras
}

const between = (a: number, b: number) => a + Math.random() * (b - a)

/**
 * Start a field on a canvas.
 * @returns the controller, or null if WebGL2 isn't available or the shader
 *   fails (the caller then shows the skin's CSS fallback).
 */
export function createShaderField(canvas: HTMLCanvasElement, spec: ShaderFieldSpec): FieldRenderer | null {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  let program: WebGLProgram
  try {
    program = createProgram(gl, spec.frag, spec.name)
  } catch (err) {
    console.error(err)
    return null
  }
  const loc = Object.fromEntries(SHADER_FIELD_UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<
    (typeof SHADER_FIELD_UNIFORMS)[number],
    WebGLUniformLocation | null
  >
  const extraLoc = new Map((spec.extras?.names ?? []).map((n) => [n, gl.getUniformLocation(program, n)]))
  const vao = gl.createVertexArray()

  let look = spec.looks.full
  let sky: SkyFrame | null = null
  const panelsCss: (PanelRect | null)[] = [null, null, null]
  let colors: FieldColors = FALLBACK_COLORS
  let tint = 1
  let scale = 1
  const panels = new Float32Array(12)
  let focused = -1
  const mouse = new Float32Array([-1, -1])
  const now0 = performance.now() / 1000
  const flares = Array.from({ length: FLARES }, () => ({ x: 0, y: 0, birth: -1 }))
  const rings = Array.from({ length: RINGS }, () => ({ x: 0, y: 0, birth: -1, strength: 0 }))
  const pulses = Array.from({ length: PULSES }, () => ({ x: 0, y: 0, birth: -1, angle: 0 }))
  let nextRing = now0 + between(3, 8)
  let nextPulse = now0 + between(6, 12)
  const flareA = new Float32Array(FLARES * 3)
  const ringA = new Float32Array(RINGS * 4)
  const pulseA = new Float32Array(PULSES * 4)

  let fieldTime = 20 + Math.random() * 40
  let lastNow = performance.now()
  let raf = 0
  let lastDraw = 0
  let running = false
  let slowFrames = 0
  let onTime = 0

  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * scale))
    const h = Math.max(1, Math.round(canvas.clientHeight * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
  }

  /** The free slot, or the oldest one. */
  const slot = <T extends { birth: number }>(list: T[], free: (t: T) => boolean) => list.find(free) ?? list.reduce((a, b) => (a.birth < b.birth ? a : b))

  // The field's own events, when the look has them.
  const schedule = (sec: number) => {
    if (!look.events) return
    if (sec >= nextRing) {
      Object.assign(slot(rings, (r) => r.strength <= 0 || sec - r.birth > RING_LIFE), { x: Math.random() * canvas.width, y: Math.random() * canvas.height, birth: sec, strength: between(0.25, 0.5) })
      nextRing = sec + between(5, 12)
    }
    if (sec >= nextPulse) {
      Object.assign(slot(pulses, (p) => p.birth < 0 || sec - p.birth > PULSE_LIFE), { x: Math.random() * canvas.width, y: Math.random() * canvas.height, birth: sec, angle: Math.random() * Math.PI * 2 })
      nextPulse = sec + between(8, 16)
    }
  }

  const draw = (now: number) => {
    const sec = now / 1000
    const dt = running ? Math.min(250, now - lastNow) / 1000 : 0
    fieldTime += dt * look.timeScale
    lastNow = now
    schedule(sec)
    resize()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)
    gl.bindVertexArray(vao)

    const age = (birth: number) => (birth < 0 ? 999 : Math.max(0, sec - birth))
    flares.forEach((f, i) => flareA.set([f.x, f.y, age(f.birth)], i * 3))
    rings.forEach((r, i) => ringA.set([r.x, r.y, age(r.birth), sec - r.birth > RING_LIFE ? 0 : r.strength], i * 4))
    pulses.forEach((p, i) => pulseA.set([p.x, p.y, age(p.birth), p.angle], i * 4))

    gl.uniform2f(loc.u_res, canvas.width, canvas.height)
    gl.uniform1f(loc.u_time, fieldTime)
    gl.uniform1f(loc.u_amp, look.amp)
    gl.uniform1f(loc.u_quiet, look.quiet)
    gl.uniform1f(loc.u_events, look.events ? 1 : 0)
    gl.uniform1f(loc.u_scale, scale)
    gl.uniform4fv(loc.u_panels, panels)
    gl.uniform1i(loc.u_focusedPanel, focused)
    gl.uniform2fv(loc.u_mouse, mouse)
    gl.uniform3fv(loc.u_colDim, colors.dim)
    gl.uniform3fv(loc.u_colBright, colors.bright)
    gl.uniform3fv(loc.u_colHeat, colors.heat)
    gl.uniform3fv(loc.u_colLunaris, colors.lunaris)
    gl.uniform1f(loc.u_tint, tint)
    gl.uniform3fv(loc.u_flares, flareA)
    gl.uniform4fv(loc.u_rings, ringA)
    gl.uniform4fv(loc.u_pulses, pulseA)
    if (spec.extras) {
      const newest = Math.max(...pulses.map((p) => p.birth))
      spec.extras.set(gl, (n) => extraLoc.get(n) ?? null, {
        dt,
        width: canvas.width,
        height: canvas.height,
        scale,
        panels: panelsCss,
        sky,
        colors,
        sincePulse: newest < 0 ? Infinity : sec - newest,
      })
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const frame = (now: number) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    const interval = 1000 / look.fps
    const late = now - lastDraw
    if (late < interval - 2) return
    // More than twice the budget, again and again: the GPU is struggling. Drop resolution.
    if (lastDraw && late > interval * 2.2) {
      onTime = 0
      if (++slowFrames > 45 && scale > 0.5) {
        scale = Math.max(0.5, scale - 0.25)
        slowFrames = 0
      }
    } else {
      slowFrames = Math.max(0, slowFrames - 1)
      // After ~20 s on time, try a sharper scale again.
      if (++onTime > look.fps * 20 && scale < 1) {
        scale = Math.min(1, scale + 0.25)
        onTime = 0
      }
    }
    lastDraw = now
    draw(now)
  }

  const toField = (v: number) => v * scale

  const api: FieldRenderer = {
    get scale() {
      return scale
    },
    setLevel(level) {
      look = spec.looks[level]
      if (look.fps === 0) {
        api.stop()
        draw(performance.now())
      }
    },
    setColors(next) {
      colors = next
      if (!running) draw(performance.now())
    },
    setPanels(rects, focusedIndex) {
      for (let i = 0; i < 3; i++) {
        const r = rects[i]
        panelsCss[i] = r ?? null
        panels.set(r ? [toField(r.x), toField(r.y), toField(r.w), toField(r.h)] : [0, 0, 0, 0], i * 4)
      }
      focused = focusedIndex
    },
    setSky(next) {
      sky = next
      if (!running) draw(performance.now())
    },
    setLunarisTint(strength) {
      tint = strength
    },
    setPointer(x, y) {
      if (x === null) mouse.set([-1, -1])
      else mouse.set([toField(x), toField(y)])
    },
    typingFlare(x, y) {
      const sec = performance.now() / 1000
      Object.assign(slot(flares, (f) => f.birth < 0 || sec - f.birth >= FLARE_LIFE), { x: toField(x), y: toField(y), birth: sec })
    },
    impact(x, y, strength) {
      const sec = performance.now() / 1000
      Object.assign(slot(rings, (r) => r.strength <= 0 || sec - r.birth > RING_LIFE), { x: toField(x), y: toField(y), birth: sec, strength })
    },
    syncPulse(x, y, angle) {
      const sec = performance.now() / 1000
      Object.assign(slot(pulses, (p) => p.birth < 0 || sec - p.birth > PULSE_LIFE), { x: toField(x), y: toField(y), birth: sec, angle })
    },
    resize() {
      resize()
      if (!running) draw(performance.now())
    },
    redraw() {
      draw(performance.now())
    },
    start() {
      if (running || look.fps === 0) return
      running = true
      lastNow = performance.now()
      lastDraw = 0
      raf = requestAnimationFrame(frame)
    },
    stop() {
      running = false
      cancelAnimationFrame(raf)
    },
    dispose() {
      api.stop()
      // Keep the context: React (dev) may mount the same canvas again.
      gl.deleteProgram(program)
      gl.deleteVertexArray(vao)
    },
  }
  return api
}
