/**
 * Hexfield tunables and the pure helpers the renderer uses. Values start
 * from Notepad Omega's HexShield `global` variant, retuned in Inkwell for
 * legibility (see FULL).
 */

/** Look of the lattice at one effects level. */
export interface HexfieldLook {
  /** Hex circumradius, px. */
  hexR: number
  centerAlpha: number
  rimAlpha: number
  cornerBonus: number
  scanAlpha: number
  /** Diagonal scan period, ms (0 = no scan). */
  scanPeriod: number
  /** Domain warp strength, px. */
  shimmer: number
  /** Overall brightness multiplier. */
  amp: number
  /** Multiplier on elapsed time (lower = slower). */
  timeScale: number
  /** Random impacts, sync pulses and burnouts. */
  events: boolean
  /** Frames per second cap. */
  fps: number
  /** Ambient strength deep inside the workspace (0..1): the quiet zone behind the writer's work. */
  quiet: number
}

/**
 * Full: Omega's field with every event, retuned for legibility: bigger,
 * fainter cells (Omega: r 22, center .22, rim .55) and a quiet zone behind the
 * workspace, so the lattice frames the work instead of sitting under it.
 */
export const FULL: HexfieldLook = {
  hexR: 32, centerAlpha: 0.16, rimAlpha: 0.42, cornerBonus: 0.3, scanAlpha: 0.5, scanPeriod: 18000,
  shimmer: 2.5, amp: 1, timeScale: 1, events: true, fps: 30, quiet: 0.2,
}

/** Calm: slower, dimmer breathing; no random events (reactions still show). */
export const CALM: HexfieldLook = { ...FULL, centerAlpha: 0.12, rimAlpha: 0.34, cornerBonus: 0.2, scanAlpha: 0.32, shimmer: 1.2, amp: 0.8, timeScale: 0.45, events: false, fps: 24, quiet: 0.15 }

/** Static: one still frame of the calm look. */
export const STATIC: HexfieldLook = { ...CALM, scanPeriod: 0, shimmer: 0, events: false, fps: 0 }

/** An RGB color with channels 0..1. */
export type Rgb = [number, number, number]

/**
 * Parse a CSS color as written in tokens: `#rgb`, `#rrggbb`(`aa`), `rgb(r g b)`,
 * `rgb(r, g, b)` with optional alpha (ignored).
 * @returns channels 0..1, or null if the format isn't recognized.
 */
export function parseCssColor(value: string): Rgb | null {
  const v = value.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3,8})$/.exec(v)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb
  }
  const fn = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(v)
  if (fn) return [fn[1], fn[2], fn[3]].map((n) => Math.min(255, Number(n)) / 255) as Rgb
  return null
}

/** Field colors read from the skin's tokens. */
export interface FieldColors {
  dim: Rgb
  bright: Rgb
  heat: Rgb
  lunaris: Rgb
  /** The sky at dawn and dusk (Moonfield, Solaris); Neon Rain's third sign color. */
  twilight: Rgb
}

/** Omega's HexShield colors, used if a token can't be read. */
export const FALLBACK_COLORS: FieldColors = {
  dim: [28 / 255, 74 / 255, 90 / 255],
  bright: [0, 220 / 255, 1],
  heat: [1, 0.92, 0.55],
  lunaris: [0.91, 0.55, 1],
  twilight: [0.73, 0.65, 1],
}

/** Read the field colors from CSS custom properties (the active skin's tokens). */
export function readFieldColors(style: Pick<CSSStyleDeclaration, 'getPropertyValue'>): FieldColors {
  const read = (name: string, fallback: Rgb) => parseCssColor(style.getPropertyValue(name)) ?? fallback
  return {
    dim: read('--field-dim', FALLBACK_COLORS.dim),
    bright: read('--field-bright', FALLBACK_COLORS.bright),
    heat: read('--field-heat', FALLBACK_COLORS.heat),
    lunaris: read('--field-lunaris', FALLBACK_COLORS.lunaris),
    twilight: read('--field-twilight', FALLBACK_COLORS.twilight),
  }
}
