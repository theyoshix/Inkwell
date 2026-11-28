/**
 * Skins. A theme is only a set of design tokens: components never hard-code
 * colors, shadows or fonts, so a new skin is a new entry here and nothing else.
 *
 * Token names map 1:1 to CSS custom properties (`bg` -> `--bg`). theme.css
 * holds the same defaults as `midnight` so the first paint is never unstyled.
 */
/** A complete set of token values. */
export type ThemeTokens = Record<TokenName, string>

/**
 * Every design token a theme must define. Adding a token here makes every
 * theme fail to type-check until it supplies a value.
 */
export type TokenName =
  // surfaces
  | 'bg' | 'surface-1' | 'surface-2' | 'surface-3' | 'border'
  // text
  | 'text' | 'text-muted'
  // accents and states
  | 'accent' | 'accent-soft' | 'accent-contrast' | 'ok' | 'warn' | 'danger'
  // editor marks
  | 'spell-error' | 'proof-issue' | 'proof-style' | 'find-match' | 'find-current'
  // codex kinds (card stripes, minimap)
  | 'kind-character' | 'kind-item' | 'kind-location' | 'kind-faction' | 'kind-lore'
  // overlays: tooltips, menus, dialogs
  | 'popover-bg' | 'popover-border' | 'scrim' | 'shadow-card' | 'shadow-pop'
  // title bar
  | 'titlebar-bg' | 'titlebar-close-hover'
  // shape and type
  | 'radius' | 'radius-sm' | 'font-ui' | 'font-serif' | 'font-display'

/** A skin: id, display name, light/dark scheme and its token values. */
export interface ThemeDefinition {
  id: string
  name: string
  /** Drives `color-scheme` and React Flow's color mode. */
  scheme: 'dark' | 'light'
  tokens: ThemeTokens
}

const shared = {
  radius: '10px',
  'radius-sm': '6px',
  'font-ui': "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif",
  'font-serif': "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  'font-display': "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
} satisfies Partial<ThemeTokens>

/** Built-in skins. Placeholder palettes until the real skins are designed. */
export const THEMES: ThemeDefinition[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    scheme: 'dark',
    tokens: {
      ...shared,
      bg: '#14161b',
      'surface-1': '#1a1d23',
      'surface-2': '#22262e',
      'surface-3': '#2c313b',
      border: '#333946',
      text: '#e6e3dc',
      'text-muted': '#9097a3',
      accent: '#7cc4e8',
      'accent-soft': 'rgb(124 196 232 / 0.35)',
      'accent-contrast': '#0d1a22',
      ok: '#7fc8a9',
      warn: '#e5a46b',
      danger: '#e57373',
      'spell-error': '#ef6f6f',
      'proof-issue': '#7cc4e8',
      'proof-style': '#c39be5',
      'find-match': 'rgb(229 192 123 / 0.28)',
      'find-current': 'rgb(229 192 123 / 0.6)',
      'kind-character': '#e58fb3',
      'kind-item': '#e5c07b',
      'kind-location': '#7fc8a9',
      'kind-faction': '#c39be5',
      'kind-lore': '#8fa8e5',
      'popover-bg': '#262b34',
      'popover-border': '#3d4453',
      scrim: 'rgb(0 0 0 / 0.45)',
      'shadow-card': '0 4px 16px rgb(0 0 0 / 0.25)',
      'shadow-pop': '0 12px 32px rgb(0 0 0 / 0.45)',
      'titlebar-bg': '#111318',
      'titlebar-close-hover': '#c42b1c',
    },
  },
  {
    id: 'parchment',
    name: 'Parchment',
    scheme: 'light',
    tokens: {
      ...shared,
      bg: '#efe8da',
      'surface-1': '#f6f1e6',
      'surface-2': '#ebe3d2',
      'surface-3': '#e0d5bf',
      border: '#cfc2a8',
      text: '#2b2620',
      'text-muted': '#776b5a',
      accent: '#8a4b2a',
      'accent-soft': 'rgb(138 75 42 / 0.25)',
      'accent-contrast': '#fff8ee',
      ok: '#4f7d5c',
      warn: '#a8642a',
      danger: '#b03a2e',
      'spell-error': '#c0392b',
      'proof-issue': '#2f6fa8',
      'proof-style': '#7a529f',
      'find-match': 'rgb(214 168 60 / 0.3)',
      'find-current': 'rgb(214 168 60 / 0.65)',
      'kind-character': '#b0507a',
      'kind-item': '#a88220',
      'kind-location': '#4f7d5c',
      'kind-faction': '#7a529f',
      'kind-lore': '#4a63a8',
      'popover-bg': '#fbf7ef',
      'popover-border': '#cfc2a8',
      scrim: 'rgb(43 38 32 / 0.35)',
      'shadow-card': '0 4px 14px rgb(60 45 20 / 0.12)',
      'shadow-pop': '0 12px 32px rgb(60 45 20 / 0.22)',
      'titlebar-bg': '#e6dcc8',
      'titlebar-close-hover': '#c42b1c',
    },
  },
]

/** Skin used on first launch. */
export const DEFAULT_THEME_ID = 'midnight'

/** Look up a skin by id, falling back to the first one. */
export function findTheme(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

/** Write a theme's tokens onto an element (normally <html>). */
export function applyTheme(theme: ThemeDefinition, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(theme.tokens)) root.style.setProperty(`--${name}`, value)
  root.dataset.theme = theme.id
  root.style.colorScheme = theme.scheme
}
