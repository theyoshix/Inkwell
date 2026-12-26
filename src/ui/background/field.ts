/**
 * What every background renderer offers (hexfield, moonfield, …), and the
 * WebGL2 plumbing they share. BackgroundLayer only talks to this interface.
 */
import type { EffectsLevel } from '../prefs/prefsStore'
import type { DayLight, MoonArc } from '../sky/sky'
import type { FieldColors } from './hexfield/params'

/** A panel's screen rectangle, in CSS pixels. */
export interface PanelRect {
  x: number
  y: number
  w: number
  h: number
}

/** The sky a renderer can show (see ui/sky/sky.ts). */
export interface SkyFrame {
  /** Moon phase, 0 new … 0.5 full. */
  phase: number
  /** How full the sky is with today's writing, 0..1. */
  fill: number
  /** The moon's place in its daily arc. */
  arc: MoonArc
  /** The sun's place in its daily arc. */
  sun: MoonArc
  /** Dawn, dusk and day. */
  light: DayLight
  /** Which way the moon's lit side faces (bright limb's zenith angle, radians anticlockwise from up). */
  limb: number
  /** Which way the moon's north pole points (zenith angle, radians anticlockwise from up). */
  north: number
}

/** A running background. Coordinates are CSS pixels. */
export interface FieldRenderer {
  /** Full, Calm or Still (Still draws one frame and stops). */
  setLevel(level: Exclude<EffectsLevel, 'off'>): void
  setColors(colors: FieldColors): void
  /** Binder, workspace, Lunaris (index 0..2; null = absent) and the focused one (-1 = none). */
  setPanels(panels: (PanelRect | null)[], focused: number): void
  /** Lunaris's tint strength around her panel (0 = off). */
  setLunarisTint(strength: number): void
  /** Pointer position, or null when it leaves the window. */
  setPointer(x: number | null, y: number): void
  /** Something was just typed at (x, y). */
  typingFlare(x: number, y: number): void
  /** An expanding ring (or the renderer's equivalent) from a point. */
  impact(x: number, y: number, strength: number): void
  /** A wave front (or the renderer's equivalent) from a point, travelling at `angle`. */
  syncPulse(x: number, y: number, angle: number): void
  /** The sky's state, for renderers that show one. */
  setSky?(sky: SkyFrame): void
  /** Where the canvas is looking (pan in CSS px, zoom), for renderers with depth. */
  setView?(x: number, y: number, zoom: number): void
  resize(): void
  /** Draw one frame now. */
  redraw(): void
  start(): void
  stop(): void
  dispose(): void
  /** Render scale (1 = full resolution; lowered when frames run slow). */
  readonly scale: number
}

/** One oversized triangle covering the screen, from the vertex id alone. */
export const FULLSCREEN_VERT = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

/**
 * Compile and link a fullscreen fragment shader.
 * @throws with the GPU's error log if it fails.
 */
export function createProgram(gl: WebGL2RenderingContext, fragSrc: string, name: string): WebGLProgram {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) ?? 'unknown error'
      gl.deleteShader(sh)
      throw new Error(`${name} shader failed to compile: ${log}`)
    }
    return sh
  }
  const vs = compile(gl.VERTEX_SHADER, FULLSCREEN_VERT)
  const fs = compile(gl.FRAGMENT_SHADER, fragSrc)
  const program = gl.createProgram()!
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${name} shader failed to link: ${gl.getProgramInfoLog(program)}`)
  return program
}
