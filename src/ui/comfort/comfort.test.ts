import { describe, expect, it } from 'vitest'
import { COMFORT_DEFAULTS, COMFORT_STEPS, comfortStyle, readComfort, type ComfortPrefs } from './comfort'

describe('reading comfort', () => {
  it('offers the normal setting among the steps of each', () => {
    for (const key of Object.keys(COMFORT_STEPS) as (keyof ComfortPrefs)[]) {
      expect(COMFORT_STEPS[key].map((s) => s.value)).toContain(COMFORT_DEFAULTS[key])
    }
  })

  it('reads saved choices, keeping only real steps', () => {
    expect(readComfort(undefined)).toEqual(COMFORT_DEFAULTS)
    expect(readComfort({ uiScale: 1.25, pageScale: 3, lineHeight: '2', letterSpacing: 0.06, pageWidth: 860 })).toEqual({
      ...COMFORT_DEFAULTS,
      uiScale: 1.25,
      letterSpacing: 0.06,
      pageWidth: 860,
    })
  })

  it('comes to the root size and the page variables, normal by default', () => {
    expect(comfortStyle(COMFORT_DEFAULTS)).toEqual({
      'font-size': '14px',
      '--page-scale': '1',
      '--page-line-height': '1.75',
      '--page-letter-spacing': '0em',
      '--page-word-spacing': '0em',
      '--page-width': '720px',
    })
    const wide = comfortStyle({ ...COMFORT_DEFAULTS, uiScale: 1.25, letterSpacing: 0.06 })
    expect(wide['font-size']).toBe('17.5px')
    expect(wide['--page-word-spacing']).toBe(`${0.06 * 3}em`)
  })
})
