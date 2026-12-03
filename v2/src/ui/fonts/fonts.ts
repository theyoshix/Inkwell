/**
 * Fonts by role. A skin picks a default font for each role; the writer can
 * override any of them (prefsStore). The chosen fonts are written to CSS
 * variables, so components only ever say `var(--font-ui)` and so on.
 *
 * Bundled fonts come from @fontsource packages (all SIL Open Font License),
 * so they work offline, and each is loaded only when something uses it.
 */

/** Where a font is used. */
export type FontRole = 'ui' | 'display' | 'manuscript'

/** The CSS variable each role writes. (`--font-serif` is the manuscript's, kept for existing CSS.) */
export const FONT_ROLE_VARIABLE: Record<FontRole, string> = {
  ui: '--font-ui',
  display: '--font-display',
  manuscript: '--font-serif',
}

/** Labels for each role, for settings. */
export const FONT_ROLE_LABEL: Record<FontRole, string> = {
  ui: 'Interface',
  display: 'Headings',
  manuscript: 'Manuscript',
}

/** A font the writer can choose. */
export interface FontOption {
  id: string
  label: string
  /** CSS font-family value, with fallbacks. */
  family: string
  /** A word to describe it in the picker. */
  style: 'sans' | 'techno' | 'serif' | 'engraved' | 'mono' | 'readable'
  /** Loads the font's files (CSS @font-face from fontsource). Absent for system fonts. */
  load?: () => Promise<unknown>
}

const all = (...loaders: (() => Promise<unknown>)[]) => () => Promise.all(loaders.map((l) => l()))

/** Every font on offer, system ones first. */
export const FONTS: FontOption[] = [
  { id: 'system-sans', label: 'System sans', family: "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif", style: 'sans' },
  { id: 'system-serif', label: 'Book serif', family: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif", style: 'serif' },
  {
    id: 'inter',
    label: 'Inter',
    family: "'Inter', 'Segoe UI', system-ui, sans-serif",
    style: 'sans',
    load: all(() => import('@fontsource/inter/400.css'), () => import('@fontsource/inter/500.css'), () => import('@fontsource/inter/600.css'), () => import('@fontsource/inter/700.css')),
  },
  {
    // Roman inscriptional capitals: the observatory-plaque feel of Selene's headings.
    id: 'marcellus',
    label: 'Marcellus',
    family: "'Marcellus', 'Iowan Old Style', Georgia, serif",
    style: 'engraved',
    load: () => import('@fontsource/marcellus/400.css'),
  },
  {
    id: 'chakra-petch',
    label: 'Chakra Petch',
    family: "'Chakra Petch', 'Segoe UI', system-ui, sans-serif",
    style: 'techno',
    load: all(() => import('@fontsource/chakra-petch/400.css'), () => import('@fontsource/chakra-petch/500.css'), () => import('@fontsource/chakra-petch/600.css'), () => import('@fontsource/chakra-petch/700.css')),
  },
  {
    id: 'rajdhani',
    label: 'Rajdhani',
    family: "'Rajdhani', 'Segoe UI', system-ui, sans-serif",
    style: 'techno',
    load: all(() => import('@fontsource/rajdhani/500.css'), () => import('@fontsource/rajdhani/600.css'), () => import('@fontsource/rajdhani/700.css')),
  },
  {
    id: 'orbitron',
    label: 'Orbitron',
    family: "'Orbitron', 'Segoe UI', system-ui, sans-serif",
    style: 'techno',
    load: all(() => import('@fontsource/orbitron/500.css'), () => import('@fontsource/orbitron/600.css'), () => import('@fontsource/orbitron/700.css')),
  },
  {
    id: 'literata',
    label: 'Literata',
    family: "'Literata', 'Iowan Old Style', Georgia, serif",
    style: 'serif',
    load: all(
      () => import('@fontsource/literata/400.css'),
      () => import('@fontsource/literata/400-italic.css'),
      () => import('@fontsource/literata/600.css'),
      () => import('@fontsource/literata/700.css'),
      () => import('@fontsource/literata/700-italic.css'),
    ),
  },
  {
    id: 'eb-garamond',
    label: 'EB Garamond',
    family: "'EB Garamond', 'Iowan Old Style', Georgia, serif",
    style: 'serif',
    load: all(
      () => import('@fontsource/eb-garamond/400.css'),
      () => import('@fontsource/eb-garamond/400-italic.css'),
      () => import('@fontsource/eb-garamond/600.css'),
      () => import('@fontsource/eb-garamond/700.css'),
      () => import('@fontsource/eb-garamond/700-italic.css'),
    ),
  },
  {
    // Made for low-vision readers by the Braille Institute: letters that can't be mistaken for each other.
    id: 'atkinson-hyperlegible',
    label: 'Atkinson Hyperlegible',
    family: "'Atkinson Hyperlegible', 'Segoe UI', system-ui, sans-serif",
    style: 'readable',
    load: all(
      () => import('@fontsource/atkinson-hyperlegible/400.css'),
      () => import('@fontsource/atkinson-hyperlegible/400-italic.css'),
      () => import('@fontsource/atkinson-hyperlegible/700.css'),
      () => import('@fontsource/atkinson-hyperlegible/700-italic.css'),
    ),
  },
  {
    // Weighted bottoms and distinct shapes, for readers with dyslexia.
    id: 'opendyslexic',
    label: 'OpenDyslexic',
    family: "'OpenDyslexic', 'Segoe UI', system-ui, sans-serif",
    style: 'readable',
    load: all(
      () => import('@fontsource/opendyslexic/400.css'),
      () => import('@fontsource/opendyslexic/400-italic.css'),
      () => import('@fontsource/opendyslexic/700.css'),
      () => import('@fontsource/opendyslexic/700-italic.css'),
    ),
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    family: "'JetBrains Mono', Consolas, monospace",
    style: 'mono',
    load: all(() => import('@fontsource/jetbrains-mono/400.css'), () => import('@fontsource/jetbrains-mono/400-italic.css'), () => import('@fontsource/jetbrains-mono/700.css')),
  },
]

/** A font by id, or undefined if unknown (e.g. from an older version's saved prefs). */
export function findFont(id: string | undefined): FontOption | undefined {
  return FONTS.find((f) => f.id === id)
}

const loaded = new Map<string, Promise<unknown>>()

/** Load a font's files once. Failures are logged and the fallback fonts show instead. */
export function loadFont(font: FontOption): Promise<unknown> {
  if (!font.load) return Promise.resolve()
  let p = loaded.get(font.id)
  if (!p) {
    p = font.load().catch((err) => {
      loaded.delete(font.id)
      console.warn(`Couldn't load font ${font.label}`, err)
    })
    loaded.set(font.id, p)
  }
  return p
}

/**
 * The font in effect for each role: the writer's choice if set (and known),
 * else the skin's default, else a system font.
 */
export function resolveFonts(skinDefaults: Record<FontRole, string>, overrides: Partial<Record<FontRole, string>>): Record<FontRole, FontOption> {
  const pick = (role: FontRole, fallback: string) => findFont(overrides[role]) ?? findFont(skinDefaults[role]) ?? findFont(fallback)!
  return { ui: pick('ui', 'system-sans'), display: pick('display', 'system-serif'), manuscript: pick('manuscript', 'system-serif') }
}

/** Write the resolved fonts to their CSS variables and start loading them. */
export function applyFonts(fonts: Record<FontRole, FontOption>, root: HTMLElement = document.documentElement) {
  for (const role of Object.keys(fonts) as FontRole[]) {
    root.style.setProperty(FONT_ROLE_VARIABLE[role], fonts[role].family)
    void loadFont(fonts[role])
  }
}
