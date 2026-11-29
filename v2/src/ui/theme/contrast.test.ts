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
