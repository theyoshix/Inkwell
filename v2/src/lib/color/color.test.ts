import { describe, expect, it } from 'vitest'
import { contrastRatio, formatColor, hsvToRgb, over, parseColor, rgbToHsv } from './color'

describe('colors', () => {
  it('reads the forms skins use, and nothing else', () => {
    expect(parseColor('#00dcff')).toEqual({ r: 0, g: 220, b: 255, a: 1 })
    expect(parseColor(' #FFF ')).toEqual({ r: 255, g: 255, b: 255, a: 1 })
    expect(parseColor('#00000080')?.a).toBeCloseTo(0.502, 3)
    expect(parseColor('rgb(184 199 224 / 0.16)')).toEqual({ r: 184, g: 199, b: 224, a: 0.16 })
    expect(parseColor('rgba(28, 74, 90, 0.5)')).toEqual({ r: 28, g: 74, b: 90, a: 0.5 })
    expect(parseColor('rgb(10 20 30 / 40%)')?.a).toBe(0.4)
    for (const v of ['transparent', 'linear-gradient(#000, #fff)', '#12345', 'red', 'rgb(1 2)']) expect(parseColor(v)).toBeNull()
  })

  it('writes hex when opaque and rgb() with alpha otherwise', () => {
    expect(formatColor({ r: 0, g: 220, b: 255, a: 1 })).toBe('#00dcff')
    expect(formatColor({ r: 184.4, g: 199, b: 224, a: 0.163 })).toBe('rgb(184 199 224 / 0.16)')
    for (const v of ['#d23c58', 'rgb(14 16 22 / 0.5)']) expect(formatColor(parseColor(v)!)).toBe(v)
  })

  it('goes to hue, saturation and value and back', () => {
    for (const v of ['#d23c58', '#00dcff', '#808080', '#000000', '#ffffff', '#e8b86d']) {
      expect(formatColor(hsvToRgb(rgbToHsv(parseColor(v)!)))).toBe(v)
    }
    expect(rgbToHsv(parseColor('#ff0000')!)).toEqual({ h: 0, s: 1, v: 1, a: 1 })
    expect(Math.round(rgbToHsv(parseColor('#0000ff')!).h)).toBe(240)
  })

  it('measures contrast as WCAG does, with see-through colors painted over what is under them', () => {
    const black = parseColor('#000')!
    const white = parseColor('#fff')!
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5)
    expect(contrastRatio(white, white)).toBe(1)
    expect(over({ ...white, a: 0.5 }, black)).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 })
  })
})
