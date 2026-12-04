/**
 * The backgrounds built on the shared frame loop (shaderField.ts): each is
 * the common prelude plus its own shader, and its looks.
 */
import type { FieldRenderer } from '../field'
import { createShaderField, STANDARD_LOOKS, type FieldLooks } from '../shaderField'
import COMMON from './common.glsl?raw'
import INKFIELD from './inkfield.glsl?raw'
import ORRERY from './orrery.glsl?raw'
import TRACEFIELD from './tracefield.glsl?raw'

/** The full fragment shader for one field: the prelude, then its body. */
const withCommon = (body: string) => `${COMMON}\n${body}`

/** Each field's complete shader source, by background kind (tests read these). */
export const FIELD_SHADERS = {
  tracefield: withCommon(TRACEFIELD),
  inkfield: withCommon(INKFIELD),
  orrery: withCommon(ORRERY),
} as const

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

/** Astrolabe's brass rings. @returns null without WebGL2. */
export const createOrrery = (canvas: HTMLCanvasElement): FieldRenderer | null =>
  createShaderField(canvas, { name: 'Orrery', frag: FIELD_SHADERS.orrery, looks: STANDARD_LOOKS })
