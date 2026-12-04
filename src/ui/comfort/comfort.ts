/**
 * Reading comfort: how big the interface is, and how the page's text is set
 * (size, line spacing, letter spacing, width). Kept in preferences
 * (`comfort`) and applied as CSS variables on <html>, so every page that
 * shows prose (the writing view, reading mode, split view) follows them.
 * Each setting is a short list of steps rather than a slider.
 */

/** The writer's reading-comfort choices. */
export interface ComfortPrefs {
  /** The whole interface, as a share of normal (scales everything sized in rem). */
  uiScale: number
  /** The page's text, as a share of normal, on top of the interface size. */
  pageScale: number
  /** Line height of the page's text. */
  lineHeight: number
  /** Extra space between letters (em); word spacing grows with it. */
  letterSpacing: number
  /** How wide the page's text runs (CSS px). */
  pageWidth: number
}

/** Normal settings: the page as it has always been. */
export const COMFORT_DEFAULTS: ComfortPrefs = { uiScale: 1, pageScale: 1, lineHeight: 1.75, letterSpacing: 0, pageWidth: 720 }

/** A choice for one setting. */
export interface ComfortStep {
  value: number
  label: string
}

/** The steps each setting offers. */
export const COMFORT_STEPS: Record<keyof ComfortPrefs, ComfortStep[]> = {
  uiScale: [
    { value: 0.9, label: '90%' },
    { value: 1, label: '100%' },
    { value: 1.1, label: '110%' },
    { value: 1.25, label: '125%' },
    { value: 1.4, label: '140%' },
  ],
  pageScale: [
    { value: 0.9, label: '90%' },
    { value: 1, label: '100%' },
    { value: 1.15, label: '115%' },
    { value: 1.3, label: '130%' },
    { value: 1.5, label: '150%' },
    { value: 1.75, label: '175%' },
  ],
  lineHeight: [
    { value: 1.5, label: 'Close' },
    { value: 1.75, label: 'Normal' },
    { value: 2, label: 'Relaxed' },
    { value: 2.3, label: 'Loose' },
  ],
  letterSpacing: [
    { value: 0, label: 'Normal' },
    { value: 0.03, label: 'Wide' },
    { value: 0.06, label: 'Wider' },
    { value: 0.1, label: 'Widest' },
  ],
  pageWidth: [
    { value: 600, label: 'Narrow' },
    { value: 720, label: 'Normal' },
    { value: 860, label: 'Wide' },
    { value: 1000, label: 'Widest' },
  ],
}

/** The interface's normal root size (px); theme.css starts with it. */
const ROOT_PX = 14

/** Saved choices, each falling back to normal when missing or not one of its steps. */
export function readComfort(v: unknown): ComfortPrefs {
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  const pick = (k: keyof ComfortPrefs) => (COMFORT_STEPS[k].some((s) => s.value === o[k]) ? (o[k] as number) : COMFORT_DEFAULTS[k])
  return { uiScale: pick('uiScale'), pageScale: pick('pageScale'), lineHeight: pick('lineHeight'), letterSpacing: pick('letterSpacing'), pageWidth: pick('pageWidth') }
}

/** The CSS a set of choices comes to: the root font size and the page's variables. */
export function comfortStyle(c: ComfortPrefs): Record<string, string> {
  return {
    'font-size': `${ROOT_PX * c.uiScale}px`,
    '--page-scale': String(c.pageScale),
    '--page-line-height': String(c.lineHeight),
    '--page-letter-spacing': `${c.letterSpacing}em`,
    // Wider letters read best with wider gaps between words too.
    '--page-word-spacing': `${c.letterSpacing * 3}em`,
    '--page-width': `${c.pageWidth}px`,
  }
}

/** Apply choices to an element (normally <html>). */
export function applyComfort(c: ComfortPrefs, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(comfortStyle(c))) root.style.setProperty(name, value)
}
