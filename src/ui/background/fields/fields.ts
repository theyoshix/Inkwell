/**
 * The backgrounds built on the shared frame loop (shaderField.ts): each is
 * the common prelude plus its own shader, and its looks.
 */
import { moonPlacement } from '../../sky/placement'
import { moonVisibility } from '../../sky/sky'
import type { FieldRenderer } from '../field'
import { createShaderField, STANDARD_LOOKS, type FieldExtras, type FieldLooks } from '../shaderField'
import COMMON from './common.glsl?raw'
import INKFIELD from './inkfield.glsl?raw'
import ORRERY from './orrery.glsl?raw'
import GLASS from './glass.glsl?raw'
import RAINFIELD from './rainfield.glsl?raw'
import STREETRAIN from './streetrain.glsl?raw'
import SUNFIELD from './sunfield.glsl?raw'
import TRACEFIELD from './tracefield.glsl?raw'
import WINDOWRAIN from './windowrain.glsl?raw'

/** The full fragment shader for one field: the prelude, then its body. */
const withCommon = (body: string) => `${COMMON}\n${body}`

/** A field seen through wet glass: the prelude, the glass (glass.glsl), then its body. (Kept apart so a later window view can share it.) */
const throughGlass = (body: string) => withCommon(`${GLASS}\n${body}`)

/** Each field's complete shader source, by background kind (tests read these). */
export const FIELD_SHADERS = {
  tracefield: withCommon(TRACEFIELD),
  inkfield: withCommon(INKFIELD),
  orrery: withCommon(ORRERY),
  sunfield: withCommon(SUNFIELD),
  rainfield: withCommon(RAINFIELD),
  windowrain: throughGlass(WINDOWRAIN),
  streetrain: withCommon(STREETRAIN),
} as const

/** The gentle rains' own uniforms (the hour, dusk's color, and the rain easing while Lunaris thinks). */
const GENTLE_RAIN_UNIFORMS = ['u_day', 'u_twilight', 'u_colTwilight', 'u_hush'] as const

/** Uniforms a field declares beyond the shared ones (tests check each shader against these). */
export const FIELD_EXTRA_UNIFORMS: Record<keyof typeof FIELD_SHADERS, readonly string[]> = {
  tracefield: [],
  inkfield: [],
  orrery: [],
  sunfield: ['u_sun', 'u_sunUp', 'u_day', 'u_twilight', 'u_eclipse', 'u_colTwilight'],
  rainfield: ['u_colSign'],
  windowrain: GENTLE_RAIN_UNIFORMS,
  streetrain: GENTLE_RAIN_UNIFORMS,
}

/** How long after Lunaris's last thinking pulse the eclipse holds, s (she sends one every 1.8 s). */
export const ECLIPSE_HOLD = 2.6

/** How far the eclipse moves toward `target` (0 or 1) in `dt` seconds: a slow slide, about 3 s across. */
export function easeEclipse(current: number, target: number, dt: number): number {
  return current + (target - current) * Math.min(1, dt * 0.9)
}

/** Solaris's sun: where it is (the moon's placement rules, on the sun's arc), how risen, the day's light, and the eclipse. */
function sunExtras(): FieldExtras {
  let eclipse = 0
  return {
    names: FIELD_EXTRA_UNIFORMS.sunfield,
    set(gl, loc, f) {
      const ws = f.panels[1]
      const screen = { w: f.width / f.scale, h: f.height / f.scale }
      const arc = f.sky?.sun ?? { progress: 0.7, altitude: 0.6 }
      const sun = moonPlacement(ws, screen, arc)
      eclipse = easeEclipse(eclipse, f.sincePulse < ECLIPSE_HOLD ? 1 : 0, f.dt)
      gl.uniform3f(loc('u_sun'), sun.x * f.scale, sun.y * f.scale, sun.r * f.scale)
      gl.uniform1f(loc('u_sunUp'), moonVisibility(arc.altitude))
      gl.uniform1f(loc('u_day'), f.sky?.light.day ?? 1)
      gl.uniform1f(loc('u_twilight'), f.sky?.light.twilight ?? 0)
      gl.uniform1f(loc('u_eclipse'), eclipse)
      gl.uniform3fv(loc('u_colTwilight'), f.colors.twilight)
    },
  }
}

/** Neon Rain's third sign color (amber), from the skin's twilight token. */
const rainExtras = (): FieldExtras => ({
  names: FIELD_EXTRA_UNIFORMS.rainfield,
  set(gl, loc, f) {
    gl.uniform3fv(loc('u_colSign'), f.colors.twilight)
  },
})

/**
 * The gentle rains' uniforms: the hour from the sky, dusk's color from the
 * skin, and `u_hush`, which eases toward 1 while Lunaris thinks (the rain
 * lightens) and back after, at the eclipse's pace.
 */
function gentleRainExtras(): FieldExtras {
  let hush = 0
  return {
    names: GENTLE_RAIN_UNIFORMS,
    set(gl, loc, f) {
      hush = easeEclipse(hush, f.sincePulse < ECLIPSE_HOLD ? 1 : 0, f.dt)
      gl.uniform1f(loc('u_day'), f.sky?.light.day ?? 0)
      gl.uniform1f(loc('u_twilight'), f.sky?.light.twilight ?? 0)
      gl.uniform3fv(loc('u_colTwilight'), f.colors.twilight)
      gl.uniform1f(loc('u_hush'), hush)
    },
  }
}

/** Rain keeps falling at every level that moves; Calm slows it and skips most runs and splashes. */
const RAIN_LOOKS: FieldLooks = {
  full: { ...STANDARD_LOOKS.full, quiet: 0.45 },
  calm: { ...STANDARD_LOOKS.calm, quiet: 0.4, timeScale: 0.6 },
  static: { ...STANDARD_LOOKS.static, quiet: 0.4 },
}

/** The sun holds still; nothing of its own happens at random (an eclipse is Lunaris's). */
const SUN_LOOKS: FieldLooks = {
  full: { ...STANDARD_LOOKS.full, events: false, quiet: 0.3 },
  calm: { ...STANDARD_LOOKS.calm, quiet: 0.3 },
  static: { ...STANDARD_LOOKS.static, quiet: 0.3 },
}

/** Ink moves slowly anyway; Calm slows it further rather than dimming it much. */
const INK_LOOKS: FieldLooks = {
  ...STANDARD_LOOKS,
  full: { ...STANDARD_LOOKS.full, quiet: 0.35 },
  calm: { ...STANDARD_LOOKS.calm, amp: 0.9, quiet: 0.3, timeScale: 0.35 },
  static: { ...STANDARD_LOOKS.static, amp: 0.9, quiet: 0.3 },
}

/** Hardlight's circuit traces. @returns null without WebGL2 (see createShaderField). */
export const createTracefield = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Tracefield', frag: FIELD_SHADERS.tracefield, looks: STANDARD_LOOKS })

/** Ink & Void's ink and oil sheen. @returns null without WebGL2. */
export const createInkfield = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Inkfield', frag: FIELD_SHADERS.inkfield, looks: INK_LOOKS })

/** Solaris's sun. @returns null without WebGL2. */
export const createSunfield = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Sunfield', frag: FIELD_SHADERS.sunfield, looks: SUN_LOOKS, extras: sunExtras() })

/** Neon Rain's city lights behind the rain. @returns null without WebGL2. */
export const createRainfield = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Rainfield', frag: FIELD_SHADERS.rainfield, looks: STANDARD_LOOKS, extras: rainExtras() })

/** Astrolabe's brass rings. @returns null without WebGL2. */
export const createOrrery = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Orrery', frag: FIELD_SHADERS.orrery, looks: STANDARD_LOOKS })

/** Trial (Shigure): rain beading and running on a window, a city out of focus beyond. @returns null without WebGL2. */
export const createWindowrain = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Windowrain', frag: FIELD_SHADERS.windowrain, looks: RAIN_LOOKS, extras: gentleRainExtras() })


/** Trial (Yudachi): a street in the evening rain, lamps reflected on the wet road. @returns null without WebGL2. */
export const createStreetrain = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Streetrain', frag: FIELD_SHADERS.streetrain, looks: RAIN_LOOKS, extras: gentleRainExtras() })
