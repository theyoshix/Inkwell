import { describe, expect, it } from 'vitest'
import { THEMES, type ThemeTokens } from './themes'

type Rgba = [number, number, number, number]

/** Parse #rrggbb or rgb(r g b / a) (the forms our tokens use). */
function parse(value: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim())
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as Rgba
  const fn = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+))?/.exec(value.trim())
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3]), fn[4] === undefined ? 1 : Number(fn[4])]
  throw new Error(`can't parse ${value}`)
}

/** Paint `top` over an opaque `bottom`. */
const over = (top: Rgba, bottom: Rgba): Rgba => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3])).concat(1) as Rgba

function luminance([r, g, b]: Rgba): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio between two opaque colors. */
function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * The surface text actually sits on: the glass over the skin's background.
 * (The field behind is dim and the glass blurs it, so the plain background is the honest base.)
 */
const surfaces = (t: ThemeTokens) => {
  const bg = parse(t.bg)
  return { panel: over(parse(t['glass-panel']), bg), page: over(parse(t['glass-page']), bg) }
}

describe('readable text in every skin (WCAG AA)', () => {
  for (const theme of THEMES) {
    const t = theme.tokens
    const { panel, page } = surfaces(t)
    it(`${theme.name}: body text ≥ 4.5:1 on panels and pages`, () => {
      expect(contrast(over(parse(t.text), panel), panel)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(over(parse(t.text), page), page)).toBeGreaterThanOrEqual(4.5)
    })
    it(`${theme.name}: muted text ≥ 4.5:1 on panels`, () => {
      expect(contrast(over(parse(t['text-muted']), panel), panel)).toBeGreaterThanOrEqual(4.5)
    })
    it(`${theme.name}: accent ≥ 3:1 for controls and large text`, () => {
      expect(contrast(over(parse(t.accent), panel), panel)).toBeGreaterThanOrEqual(3)
    })
  }
})

describe('the high-contrast skin', () => {
  const theme = THEMES.find((t) => t.id === 'contrast')!
  const t = theme.tokens
  const { panel, page } = surfaces(t)
  it('reaches AAA (7:1) for body and muted text, and 4.5:1 for the accent and edges', () => {
    for (const surface of [panel, page]) {
      expect(contrast(parse(t.text), surface)).toBeGreaterThanOrEqual(7)
      expect(contrast(parse(t['text-muted']), surface)).toBeGreaterThanOrEqual(7)
      expect(contrast(parse(t.accent), surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(parse(t.border), surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(parse(t['focus-ring']), surface)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('keeps text readable on search highlights and selected controls', () => {
    for (const mark of ['find-match', 'find-current', 'accent-soft'] as const) {
      const under = over(parse(t[mark]), page)
      expect(contrast(parse(t.text), under)).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(parse(t['accent-contrast']), parse(t.accent))).toBeGreaterThanOrEqual(7)
  })
})

/** CIE Lab of an opaque color (D65), for how different two colors look. */
function lab([r, g, b]: Rgba): [number, number, number] {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047)
  const Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B)
  const Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]
}
const deltaE = (a: Rgba, b: Rgba) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]))

describe("Lunaris's red", () => {
  for (const theme of THEMES) {
    it(`${theme.name}: stands out on the panels and never reads as danger`, () => {
      const t = theme.tokens
      const red = parse(t['field-lunaris'])
      // A UI color (edges, tints, her crescent): 3:1 against the panel glass.
      expect(contrast(red, surfaces(t).panel)).toBeGreaterThanOrEqual(3)
      // Clearly a different red from the one that warns of deleting things.
      expect(deltaE(red, parse(t.danger))).toBeGreaterThanOrEqual(23)
    })
  }
})

