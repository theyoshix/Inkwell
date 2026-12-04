/**
 * How readable a skin's text is: the WCAG contrast of its text, muted text
 * and accent on its panels and pages (the glass over the background). The
 * skin editor shows these as you change colors; contrast.test.ts holds the
 * built-in skins to the same minimums.
 */
import { contrastRatio, over, parseColor, type Rgba } from '@/lib/color/color'
import type { ThemeTokens } from './themes'

/** One readability check. */
export interface ReadabilityCheck {
  id: 'text-panel' | 'text-page' | 'muted-panel' | 'accent-panel' | 'button-text'
  /** What is checked, in a few words. */
  label: string
  /** The contrast ratio, or null when a color can't be read (a gradient, say). */
  ratio: number | null
  /** The least that reads well (WCAG AA). */
  min: number
  ok: boolean
}

/**
 * The checks for a set of tokens. Colors with alpha are painted over what
 * they sit on, as the screen does.
 */
export function readability(t: Pick<ThemeTokens, 'bg' | 'glass-panel' | 'glass-page' | 'text' | 'text-muted' | 'accent' | 'accent-contrast'>): ReadabilityCheck[] {
  const bg = parseColor(t.bg)
  const opaqueBg = bg ? { ...bg, a: 1 } : null
  const surface = (glass: string) => {
    const c = parseColor(glass)
    return c && opaqueBg ? over(c, opaqueBg) : null
  }
  const panel = surface(t['glass-panel'])
  const page = surface(t['glass-page'])
  const accent = parseColor(t.accent)
  const on = (fg: string | Rgba | null, under: Rgba | null) => {
    const c = typeof fg === 'string' ? parseColor(fg) : fg
    return c && under ? contrastRatio(over(c, under), under) : null
  }
  const check = (id: ReadabilityCheck['id'], label: string, ratio: number | null, min: number): ReadabilityCheck => ({ id, label, ratio, min, ok: ratio === null || ratio >= min })
  return [
    check('text-panel', 'Text on panels', on(t.text, panel), 4.5),
    check('text-page', 'Text on the page', on(t.text, page), 4.5),
    check('muted-panel', 'Muted text', on(t['text-muted'], panel), 4.5),
    check('accent-panel', 'Accent on panels', on(accent, panel), 3),
    check('button-text', 'Text on accent buttons', on(t['accent-contrast'], accent && panel ? over(accent, panel) : null), 4.5),
  ]
}
