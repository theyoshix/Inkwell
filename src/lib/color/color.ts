/**
 * Colors as skins write them (`#rrggbb`, `#rgb`, `rgb(r g b / a)`,
 * `rgba(r, g, b, a)`), turned into numbers and back, plus the WCAG contrast
 * math the skin editor and the skin tests use.
 */

/** A color: red, green and blue 0..255, alpha 0..1. */
export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

/** Hue 0..360, saturation and value 0..1, alpha 0..1. */
export interface Hsva {
  h: number
  s: number
  v: number
  a: number
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/**
 * Read a color in one of the forms skins use, or null for anything else
 * (gradients, `transparent`, named colors, shadows).
 */
export function parseColor(value: string): Rgba | null {
  const v = value.trim().toLowerCase()
  const hex = /^#([0-9a-f]{3,8})$/.exec(v)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('')
    if (h.length !== 6 && h.length !== 8) return null
    const byte = (i: number) => parseInt(h.slice(i, i + 2), 16)
    return { r: byte(0), g: byte(2), b: byte(4), a: h.length === 8 ? Math.round((byte(6) / 255) * 1000) / 1000 : 1 }
  }
  const fn = /^rgba?\(\s*([\d.]+)(?:\s+|\s*,\s*)([\d.]+)(?:\s+|\s*,\s*)([\d.]+)(?:\s*[/,]\s*([\d.]+)(%?))?\s*\)$/.exec(v)
  if (fn) {
    const channel = (s: string) => clamp(Number(s), 0, 255)
    let a = fn[4] === undefined ? 1 : Number(fn[4])
    if (fn[5] === '%') a /= 100
    return { r: channel(fn[1]), g: channel(fn[2]), b: channel(fn[3]), a: clamp(a, 0, 1) }
  }
  return null
}

/** Write a color the way skins do: `#rrggbb` when opaque, else `rgb(r g b / a)`. */
export function formatColor({ r, g, b, a }: Rgba): string {
  const [R, G, B] = [r, g, b].map((c) => Math.round(clamp(c, 0, 255)))
  if (a >= 1) return `#${[R, G, B].map((c) => c.toString(16).padStart(2, '0')).join('')}`
  return `rgb(${R} ${G} ${B} / ${Math.round(clamp(a, 0, 1) * 100) / 100})`
}

/** The same color as hue, saturation and value. */
export function rgbToHsv({ r, g, b, a }: Rgba): Hsva {
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const max = Math.max(R, G, B)
  const d = max - Math.min(R, G, B)
  let h = 0
  if (d) {
    if (max === R) h = ((G - B) / d) % 6
    else if (max === G) h = (B - R) / d + 2
    else h = (R - G) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max ? d / max : 0, v: max, a }
}

/** The same color as red, green and blue. */
export function hsvToRgb({ h, s, v, a }: Hsva): Rgba {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255
  }
  return { r: f(5), g: f(3), b: f(1), a }
}

/** Paint `top` over an opaque `bottom`; the result is opaque. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const mix = (t: number, b: number) => t * top.a + b * (1 - top.a)
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 }
}

/** WCAG relative luminance of an opaque color. */
export function luminance({ r, g, b }: Rgba): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio between two opaque colors (1 to 21). */
export function contrastRatio(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
