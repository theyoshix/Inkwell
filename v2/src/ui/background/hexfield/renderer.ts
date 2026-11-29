/**
 * The Hexfield renderer: raw WebGL2, one fullscreen triangle, the ported
 * fragment shader, and the event schedulers (impacts, sync pulses, typing
 * flares) that feed it.
 *
 * What it adds over Omega's original: an FPS cap, a render-scale that drops
 * automatically if frames run long, a Static level that draws one frame, and
 * start/stop so the caller can pause it when the window is hidden.
 */
import FRAG_SRC from './hexfield.frag.glsl?raw'
import type { FieldRenderer } from '../field'
import { CALM, FALLBACK_COLORS, FULL, STATIC, type HexfieldLook } from './params'

const VERT_SRC = `#version 300 es
out vec2 v_uv;
void main() {
  // One oversized triangle covering the screen, from the vertex id alone.
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/** The hexfield: the common renderer API plus direct control of its look. */
export interface Hexfield extends FieldRenderer {
  /** Use a specific look (level + timing). A look with fps 0 draws one frame and stops. */
  setLook(look: HexfieldLook): void
}

const UNIFORMS = [
  'u_res', 'u_time', 'u_cA', 'u_rA', 'u_cB', 'u_sA', 'u_sFrac', 'u_hexR', 'u_shimmer', 'u_amp', 'u_events', 'u_quiet',
  'u_colDim', 'u_colBright', 'u_colHeat', 'u_impactA', 'u_impactStr', 'u_mouse', 'u_panels', 'u_panelColors',
  'u_focusedPanel', 'u_typeFlares', 'u_syncA',
] as const

/** Uniform names the renderer sets; a test checks the shader declares exactly these. */
export const HEXFIELD_UNIFORMS: readonly string[] = UNIFORMS

const IMPACTS = 4
const IMPACT_LIFE = 2.5
const FLARES = 5
const FLARE_LIFE = 0.6
const SYNCS = 3
const SYNC_LIFE = 0.8
const between = (a: number, b: number) => a + Math.random() * (b - a)

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh) ?? 'unknown error'
    gl.deleteShader(sh)
    throw new Error(`Hexfield shader failed to compile: ${log}`)
  }
  return sh
}

/**
 * Start the field on a canvas.
 * @returns the controller, or null if WebGL2 isn't available or the shader
 *   fails (the caller then shows the CSS fallback).
 */
export function createHexfield(canvas: HTMLCanvasElement): Hexfield | null {
  // Premultiplied, like the shader's output (color × coverage) and like what
  // WebView2 assumes anyway; declaring it keeps every compositor in agreement.
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null

  let program: WebGLProgram
  try {
    const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
    program = gl.createProgram()!
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Hexfield shader failed to link: ${gl.getProgramInfoLog(program)}`)
  } catch (err) {
    console.error(err)
    return null
  }
  const loc = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
  const vao = gl.createVertexArray()

  let look = FULL
  let colors = FALLBACK_COLORS
  let lunarisTint = 1
  let scale = 1
  const panels = new Float32Array(12)
  let focused = -1
  const mouse = new Float32Array([-1, -1])
  const impacts = Array.from({ length: IMPACTS }, () => ({ x: 0, y: 0, birth: 0, strength: 0, next: performance.now() / 1000 + Math.random() * 3 }))
  const flares = Array.from({ length: FLARES }, () => ({ x: 0, y: 0, birth: -1 }))
  const syncs = Array.from({ length: SYNCS }, () => ({ x: 0, y: 0, angle: 0, birth: -1, next: performance.now() / 1000 + Math.random() * 5, manual: false }))
  const impactA = new Float32Array(IMPACTS * 3)
  const impactStr = new Float32Array(IMPACTS)
  const flareA = new Float32Array(FLARES * 3)
  const syncA = new Float32Array(SYNCS * 4)
  const panelColors = new Float32Array(12)

  // Elapsed field time, advanced by real time × timeScale (so Calm slows smoothly).
  let fieldTime = 20 + Math.random() * 40
  let lastNow = performance.now()
  const scanStart = performance.now()
  let raf = 0
  let lastDraw = 0
  let running = false
  // Frame pacing watchdog: if frames keep arriving late, render at lower resolution.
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

  const schedule = (now: number) => {
    const w = canvas.width
    const h = canvas.height
    for (const imp of impacts) {
      if (imp.strength > 0 && now - imp.birth > IMPACT_LIFE) {
        imp.strength = 0
        imp.next = now + between(4, 9)
      }
      if (look.events && imp.strength <= 0 && now >= imp.next) {
        Object.assign(imp, { x: Math.random() * w, y: Math.random() * h, birth: now, strength: between(0.35, 0.6) })
      }
    }
    for (const sp of syncs) {
      if (sp.birth > 0 && now - sp.birth >= SYNC_LIFE) {
        sp.birth = -1
        sp.manual = false
        sp.next = now + between(6, 14)
      }
      if (look.events && sp.birth < 0 && now >= sp.next) {
        Object.assign(sp, { x: Math.random() * w, y: Math.random() * h, angle: Math.random() * Math.PI * 2, birth: now, manual: false })
      }
    }
  }

  const draw = (now: number) => {
    const sec = now / 1000
    fieldTime += ((now - lastNow) / 1000) * look.timeScale
    lastNow = now
    schedule(sec)
    resize()
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)
    gl.bindVertexArray(vao)

    impacts.forEach((imp, i) => {
      impactA.set([imp.x, imp.y, imp.strength > 0 ? Math.max(0, sec - imp.birth) : 0], i * 3)
      impactStr[i] = imp.strength
    })
    flares.forEach((f, i) => flareA.set([f.x, f.y, f.birth < 0 ? 999 : sec - f.birth], i * 3))
    syncs.forEach((s, i) => syncA.set([s.x, s.y, s.birth > 0 ? sec - s.birth : 999, s.angle], i * 4))
    panelColors.set([...colors.lunaris, lunarisTint], 8)

    gl.uniform2f(loc.u_res, canvas.width, canvas.height)
    gl.uniform1f(loc.u_time, fieldTime)
    gl.uniform1f(loc.u_cA, look.centerAlpha)
    gl.uniform1f(loc.u_rA, look.rimAlpha)
    gl.uniform1f(loc.u_cB, look.cornerBonus)
    gl.uniform1f(loc.u_sA, look.scanAlpha)
    gl.uniform1f(loc.u_sFrac, look.scanPeriod > 0 ? ((now - scanStart) % look.scanPeriod) / look.scanPeriod : -1)
    gl.uniform1f(loc.u_hexR, look.hexR * scale)
    gl.uniform1f(loc.u_shimmer, look.shimmer * scale)
    gl.uniform1f(loc.u_amp, look.amp)
    gl.uniform1f(loc.u_events, look.events ? 1 : 0)
    gl.uniform1f(loc.u_quiet, look.quiet)
    gl.uniform3fv(loc.u_colDim, colors.dim)
    gl.uniform3fv(loc.u_colBright, colors.bright)
    gl.uniform3fv(loc.u_colHeat, colors.heat)
    gl.uniform3fv(loc.u_impactA, impactA)
    gl.uniform1fv(loc.u_impactStr, impactStr)
    gl.uniform2fv(loc.u_mouse, mouse)
    gl.uniform4fv(loc.u_panels, panels)
    gl.uniform4fv(loc.u_panelColors, panelColors)
    gl.uniform1i(loc.u_focusedPanel, focused)
    gl.uniform3fv(loc.u_typeFlares, flareA)
    gl.uniform4fv(loc.u_syncA, syncA)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const frame = (now: number) => {
    if (!running) return
    raf = requestAnimationFrame(frame)
    const interval = 1000 / look.fps
    const late = now - lastDraw
    if (late < interval - 2) return
    // More than twice the budget, repeatedly: the GPU is struggling. Drop resolution.
    if (lastDraw && late > interval * 2.2) {
      onTime = 0
      if (++slowFrames > 45 && scale > 0.5) {
        scale = Math.max(0.5, scale - 0.25)
        slowFrames = 0
      }
    } else {
      slowFrames = Math.max(0, slowFrames - 1)
      // Recover from a passing slow spell: after ~20 s on time, try a sharper scale.
      if (++onTime > look.fps * 20 && scale < 1) {
        scale = Math.min(1, scale + 0.25)
        onTime = 0
      }
    }
    lastDraw = now
    draw(now)
  }

  // Coordinates arrive in CSS px; the canvas may be scaled down.
  const toField = (v: number) => v * scale

  const api: Hexfield = {
    get scale() {
      return scale
    },
    setLevel(level) {
      api.setLook(level === 'full' ? FULL : level === 'calm' ? CALM : STATIC)
    },
    setLook(next) {
      look = next
      if (next.fps === 0) {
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
        panels.set(r ? [toField(r.x), toField(r.y), toField(r.w), toField(r.h)] : [0, 0, 0, 0], i * 4)
      }
      focused = focusedIndex
    },
    setLunarisTint(strength) {
      lunarisTint = strength
    },
    setPointer(x, y) {
      if (x === null) mouse.set([-1, -1])
      else mouse.set([toField(x), toField(y)])
    },
    typingFlare(x, y) {
      const sec = performance.now() / 1000
      let target = 0
      let oldest = -1
      for (let i = 0; i < FLARES; i++) {
        const age = flares[i].birth < 0 ? Infinity : sec - flares[i].birth
        if (age >= FLARE_LIFE) {
          target = i
          break
        }
        if (age > oldest) {
          oldest = age
          target = i
        }
      }
      Object.assign(flares[target], { x: toField(x), y: toField(y), birth: sec })
    },
    impact(x, y, strength) {
      const sec = performance.now() / 1000
      const slot = impacts.find((i) => i.strength <= 0) ?? impacts.reduce((a, b) => (a.birth < b.birth ? a : b))
      Object.assign(slot, { x: toField(x), y: toField(y), birth: sec, strength })
    },
    syncPulse(x, y, angle) {
      const sec = performance.now() / 1000
      const slot = syncs.find((s) => s.birth < 0) ?? syncs.reduce((a, b) => (a.birth < b.birth ? a : b))
      Object.assign(slot, { x: toField(x), y: toField(y), angle, birth: sec, manual: true })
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
      // Free the GL objects but keep the context: React (dev) may mount the same
      // canvas again, and a deliberately lost context can't be used twice.
      gl.deleteProgram(program)
      gl.deleteVertexArray(vao)
    },
  }
  return api
}
