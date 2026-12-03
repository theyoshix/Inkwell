/**
 * Skins. A skin is a set of design tokens plus a few switches (background
 * shader, chrome shape, default fonts). Components never hard-code colors,
 * shadows or fonts, so a new skin is a new entry here; skin-specific shapes
 * (chamfers, rails) live in a CSS file scoped by `[data-skin="<id>"]` that
 * still uses only tokens.
 *
 * Token names map 1:1 to CSS custom properties (`bg` -> `--bg`). theme.css
 * holds the default skin's values so the first paint is never unstyled.
 */
import type { FontRole } from '../fonts/fonts'

/** A complete set of token values. */
export type ThemeTokens = Record<TokenName, string>

/**
 * Every design token a skin must define. Adding a token here makes every
 * skin fail to type-check until it supplies a value.
 */
export type TokenName =
  // surfaces
  | 'bg' | 'surface-1' | 'surface-2' | 'surface-3' | 'border'
  // glass: panels over the background field. Flat skins use opaque values and 0px blur.
  | 'glass-chrome' | 'glass-panel' | 'glass-page' | 'glass-blur'
  // text
  | 'text' | 'text-muted' | 'text-glow'
  // accents and states
  | 'accent' | 'accent-soft' | 'accent-contrast' | 'ok' | 'warn' | 'danger'
  // light: halos and lit edges. Flat skins use transparent.
  | 'glow' | 'glow-strong' | 'border-bright'
  // focus: keyboard ring on controls, glow around the active text field
  | 'focus-ring' | 'focus-glow'
  // editor marks
  | 'spell-error' | 'proof-issue' | 'proof-style' | 'find-match' | 'find-current'
  // codex kinds (card stripes, minimap, timeline)
  | 'kind-character' | 'kind-item' | 'kind-location' | 'kind-faction' | 'kind-lore'
  // overlays: tooltips, menus, dialogs (popover-bg may be a gradient)
  | 'popover-bg' | 'popover-border' | 'scrim' | 'shadow-card' | 'shadow-pop'
  // title bar
  | 'titlebar-bg' | 'titlebar-close-hover'
  // background field (shader colors; read at runtime) and the scanline overlay
  | 'field-dim' | 'field-bright' | 'field-heat' | 'field-lunaris' | 'field-twilight' | 'scanline'
  // the canvas board's background pattern (see ThemeDefinition.canvasPattern)
  | 'canvas-pattern'
  // shape
  | 'radius' | 'radius-sm' | 'chamfer'
  // the companion window. Their color is set per companion (--companion), so
  // these say how much of it to use and in what shape, not which color:
  // bubble corners and the corner nearest the speaker (the tail); their bubble's
  // glass, how much of their color tints it (a %) and its hairline (a %); your
  // bubble; a top sheen (an alpha, 0 = flat); shadow; the portrait's shape; and
  // how strongly their presence glows (an alpha, 0 = none).
  | 'bubble-radius' | 'bubble-tail' | 'bubble-them-bg' | 'bubble-them-tint' | 'bubble-them-edge'
  | 'bubble-you-bg' | 'bubble-you-edge' | 'bubble-sheen' | 'bubble-shadow'
  | 'portrait-radius' | 'companion-halo'

/** A skin's animated background. */
export interface SkinBackground {
  /**
   * `hexfield`: the hex lattice (ported from Notepad Omega's HexShield).
   * `moonfield`: Selene's sky (stars, the moon at the day's phase).
   */
  kind: 'hexfield' | 'moonfield'
}

/** The canvas board's background: React Flow's built-in patterns. Colored by the `canvas-pattern` token. */
export interface CanvasPattern {
  variant: 'dots' | 'lines' | 'cross' | 'none'
  /** Spacing between dots or grid lines, px at 100% zoom. */
  gap: number
  /** Dot radius or cross size, px. */
  size?: number
  /** Line thickness for `lines` and `cross`, px. */
  lineWidth?: number
  /** This layer's strength, 0..1 (default 1), on top of the `canvas-pattern` color. */
  opacity?: number
}

/** A skin: id, display name, light/dark scheme, tokens and switches. */
export interface ThemeDefinition {
  id: string
  name: string
  /** One line for the skin picker. */
  tagline: string
  /** Drives `color-scheme` and React Flow's color mode. */
  scheme: 'dark' | 'light'
  tokens: ThemeTokens
  /** Default font per role (font ids from fonts.ts). The writer can override each. */
  fonts: Record<FontRole, string>
  /** Animated background behind the panels; absent for flat skins. */
  background?: SkinBackground
  /** The canvas board's pattern; several layers are drawn on top of each other (e.g. a grid plus dust). */
  canvasPattern: CanvasPattern | CanvasPattern[]
  /**
   * How relationships between codex entries are drawn on the canvas:
   * `curve` (default) or `constellation` (lines glow like a star chart's). Both curve.
   */
  relationshipStyle?: 'curve' | 'constellation'
  /**
   * For the writer's own skins: the built-in skin it's made from. Its skin
   * CSS (`[data-skin="<id>"]`: shapes, rails) applies to this one too.
   */
  extends?: string
}

/** Values every flat (non-glass) skin shares: no glow, no chamfer, no field. */
const flat = {
  'glass-blur': '0px',
  'text-glow': 'none',
  glow: 'transparent',
  'glow-strong': 'transparent',
  scanline: 'transparent',
  chamfer: '0px',
  radius: '10px',
  'radius-sm': '6px',
} satisfies Partial<ThemeTokens>

/** Built-in skins. The first is the default. */
export const THEMES: ThemeDefinition[] = [
  {
    // A lunar observatory, built around Lunaris: true black sky, moonlight
    // text, pale silver hairlines, earthshine amber used sparingly. Calm and
    // professional; the detail is in the light, not the noise.
    id: 'selene',
    name: 'Selene',
    tagline: 'A lunar observatory under the real night sky',
    scheme: 'dark',
    fonts: { ui: 'inter', display: 'marcellus', manuscript: 'literata' },
    background: { kind: 'moonfield' },
    // A star chart: faint coordinate lines over fine star dust.
    canvasPattern: [
      { variant: 'lines', gap: 144, lineWidth: 0.5, opacity: 0.35 },
      { variant: 'dots', gap: 24, size: 0.8 },
    ],
    // Links glow like constellation lines between the cards' stars.
    relationshipStyle: 'constellation',
    tokens: {
      bg: '#000000',
      'surface-1': '#07080b',
      'surface-2': '#0d0f14',
      'surface-3': '#151821',
      border: 'rgb(184 199 224 / 0.16)',
      'glass-chrome': 'rgb(6 7 10 / 0.72)',
      'glass-panel': 'rgb(14 16 22 / 0.5)',
      'glass-page': 'rgb(5 6 9 / 0.92)',
      'glass-blur': '20px',
      text: '#e8e6e1',
      'text-muted': '#8b909a',
      'text-glow': '0 0 14px rgb(184 199 224 / 0.22)',
      accent: '#b8c7e0',
      'accent-soft': 'rgb(184 199 224 / 0.18)',
      'accent-contrast': '#0a0c12',
      ok: '#9fd3b5',
      warn: '#e8b86d',
      danger: '#e88a8a',
      glow: 'rgb(184 199 224 / 0.14)',
      'glow-strong': 'rgb(214 224 240 / 0.32)',
      'border-bright': 'rgb(214 224 240 / 0.55)',
      'focus-ring': '#c9d6ec',
      'focus-glow': 'rgb(184 199 224 / 0.16)',
      'spell-error': '#e88a8a',
      'proof-issue': '#b8c7e0',
      'proof-style': '#b9a7ff',
      'find-match': 'rgb(232 184 109 / 0.22)',
      'find-current': 'rgb(232 184 109 / 0.5)',
      'kind-character': '#e3a3c7',
      'kind-item': '#e8b86d',
      'kind-location': '#9fd3b5',
      'kind-faction': '#b9a7ff',
      'kind-lore': '#8fb3e8',
      'popover-bg': 'linear-gradient(180deg, rgb(14 16 22 / 0.97), rgb(6 7 10 / 0.98))',
      'popover-border': 'rgb(184 199 224 / 0.22)',
      scrim: 'rgb(0 0 0 / 0.7)',
      'shadow-card': 'inset 0 1px 0 rgb(255 255 255 / 0.03), 0 8px 24px rgb(0 0 0 / 0.6)',
      'shadow-pop': '0 24px 60px rgb(0 0 0 / 0.7), 0 0 0 1px rgb(184 199 224 / 0.06)',
      'titlebar-bg': 'rgb(0 0 0 / 0.85)',
      'titlebar-close-hover': '#c42b1c',
      'field-dim': '#2a2f3a',
      'field-bright': '#e8e6e1',
      'field-heat': '#e8b86d',
      // Lunaris's red: garnet, crimson leaning to wine so it never reads as danger's
      // salmon. Her bubbles, crescent and asides; the dusk sky keeps its violet.
      'field-lunaris': '#d23c58',
      'field-twilight': '#b9a7ff',
      scanline: 'transparent',
      'canvas-pattern': 'rgb(184 199 224 / 0.16)',
      radius: '10px',
      'radius-sm': '6px',
      chamfer: '0px',
      // the companion window
      'bubble-radius': '14px',
      'bubble-tail': '4px',
      'bubble-them-bg': 'rgb(16 18 26 / 0.62)',
      'bubble-them-tint': '10%',
      'bubble-them-edge': '38%',
      'bubble-you-bg': 'rgb(184 199 224 / 0.12)',
      'bubble-you-edge': 'rgb(184 199 224 / 0.26)',
      'bubble-sheen': '0.06',
      'bubble-shadow': '0 6px 18px rgb(0 0 0 / 0.35)',
      'portrait-radius': '50%',
      'companion-halo': '0.4',
    },
  },
  {
    // Cyan hardlight over a living hex lattice. Palette from Notepad Omega's
    // HexShield ("lit edges, dark smoky interiors"), tokenized.
    id: 'hexshield',
    name: 'Hexshield',
    tagline: 'Cyan hardlight over a hex lattice',
    scheme: 'dark',
    fonts: { ui: 'chakra-petch', display: 'orbitron', manuscript: 'literata' },
    background: { kind: 'hexfield' },
    // A faint blueprint grid: structure for the board, while the field stays quiet behind it.
    canvasPattern: { variant: 'lines', gap: 48 },
    tokens: {
      bg: '#02070d',
      'surface-1': '#06101e',
      'surface-2': '#0a1a2c',
      'surface-3': '#10263b',
      border: 'rgb(0 200 255 / 0.30)',
      'glass-chrome': 'rgb(4 10 22 / 0.55)',
      'glass-panel': 'rgb(4 10 22 / 0.78)',
      'glass-page': 'rgb(4 10 22 / 0.88)',
      'glass-blur': '12px',
      text: 'rgb(220 245 255 / 0.96)',
      'text-muted': 'rgb(178 215 232 / 0.75)',
      'text-glow': '0 0 10px rgb(0 200 255 / 0.34)',
      accent: '#00dcff',
      'accent-soft': 'rgb(0 220 255 / 0.26)',
      'accent-contrast': '#00141c',
      ok: '#3ee6a8',
      warn: '#ffc857',
      danger: '#ff7847',
      glow: 'rgb(0 220 255 / 0.35)',
      'glow-strong': 'rgb(0 235 255 / 0.70)',
      'border-bright': 'rgb(0 235 255 / 0.85)',
      'focus-ring': 'rgb(0 235 255 / 0.95)',
      'focus-glow': 'rgb(0 220 255 / 0.22)',
      'spell-error': '#ff4d6d',
      'proof-issue': '#00dcff',
      'proof-style': '#e08cff',
      'find-match': 'rgb(255 200 87 / 0.25)',
      'find-current': 'rgb(255 200 87 / 0.55)',
      'kind-character': '#ff6ec7',
      'kind-item': '#ffc857',
      'kind-location': '#3ee6a8',
      'kind-faction': '#b18cff',
      'kind-lore': '#4da3ff',
      'popover-bg': 'linear-gradient(180deg, rgb(0 18 42 / 0.96), rgb(0 7 18 / 0.98))',
      'popover-border': 'rgb(0 200 255 / 0.54)',
      scrim: 'rgb(0 0 0 / 0.68)',
      'shadow-card': '0 0 0 1px rgb(0 200 255 / 0.22), 0 0 18px rgb(0 180 255 / 0.12)',
      'shadow-pop': '0 18px 50px rgb(0 0 0 / 0.58), 0 0 20px rgb(0 170 255 / 0.14)',
      'titlebar-bg': 'linear-gradient(180deg, rgb(0 16 34 / 0.96), rgb(0 26 50 / 0.92))',
      'titlebar-close-hover': '#c42b1c',
      'field-dim': '#1c4a5a',
      'field-bright': '#00dcff',
      'field-heat': '#ffeb8c',
      // Lunaris's red as hardlight. Danger moved to orange (#ff7847): the old pink-red
      // was nearly her color.
      'field-lunaris': '#ff2e4d',
      'field-twilight': '#e98cff',
      scanline: 'rgb(0 220 255 / 0.018)',
      'canvas-pattern': 'rgb(0 200 255 / 0.07)',
      radius: '4px',
      'radius-sm': '3px',
      chamfer: '10px',
      // the companion window
      'bubble-radius': '0px',
      'bubble-tail': '0px',
      'bubble-them-bg': 'rgb(4 10 22 / 0.55)',
      'bubble-them-tint': '6%',
      'bubble-them-edge': '30%',
      'bubble-you-bg': 'linear-gradient(180deg, transparent, rgb(0 220 255 / 0.26))',
      'bubble-you-edge': 'rgb(0 235 255 / 0.55)',
      'bubble-sheen': '0',
      'bubble-shadow': 'none',
      'portrait-radius': '50%',
      'companion-halo': '0.6',
    },
  },
  {
    id: 'midnight',
    name: 'Midnight',
    tagline: 'Flat and calm, in deep blue',
    scheme: 'dark',
    fonts: { ui: 'system-sans', display: 'system-serif', manuscript: 'system-serif' },
    canvasPattern: { variant: 'dots', gap: 24, size: 1 },
    tokens: {
      ...flat,
      bg: '#14161b',
      'surface-1': '#1a1d23',
      'surface-2': '#22262e',
      'surface-3': '#2c313b',
      border: '#333946',
      'glass-chrome': '#111318',
      'glass-panel': '#1a1d23',
      'glass-page': '#14161b',
      text: '#e6e3dc',
      'text-muted': '#9097a3',
      accent: '#7cc4e8',
      'accent-soft': 'rgb(124 196 232 / 0.35)',
      'accent-contrast': '#0d1a22',
      ok: '#7fc8a9',
      warn: '#e5a46b',
      danger: '#e57373',
      'border-bright': '#7cc4e8',
      'focus-ring': '#7cc4e8',
      'focus-glow': 'rgb(124 196 232 / 0.18)',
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
      'field-dim': '#2c313b',
      'field-bright': '#7cc4e8',
      'field-heat': '#e5c07b',
      // Lunaris's red: crimson, cooler than danger's coral.
      'field-lunaris': '#d22f63',
      'field-twilight': '#c39be5',
      'canvas-pattern': '#3d4453',
      // the companion window
      'bubble-radius': '12px',
      'bubble-tail': '4px',
      'bubble-them-bg': '#22262e',
      'bubble-them-tint': '8%',
      'bubble-them-edge': '25%',
      'bubble-you-bg': 'rgb(124 196 232 / 0.22)',
      'bubble-you-edge': 'transparent',
      'bubble-sheen': '0',
      'bubble-shadow': 'none',
      'portrait-radius': '50%',
      'companion-halo': '0.25',
    },
  },
  {
    id: 'parchment',
    name: 'Parchment',
    tagline: 'Light and warm, like paper',
    scheme: 'light',
    fonts: { ui: 'system-sans', display: 'system-serif', manuscript: 'system-serif' },
    canvasPattern: { variant: 'dots', gap: 24, size: 1 },
    tokens: {
      ...flat,
      bg: '#efe8da',
      'surface-1': '#f6f1e6',
      'surface-2': '#ebe3d2',
      'surface-3': '#e0d5bf',
      border: '#cfc2a8',
      'glass-chrome': '#e6dcc8',
      'glass-panel': '#f6f1e6',
      'glass-page': '#efe8da',
      text: '#2b2620',
      'text-muted': '#776b5a',
      accent: '#8a4b2a',
      'accent-soft': 'rgb(138 75 42 / 0.25)',
      'accent-contrast': '#fff8ee',
      ok: '#4f7d5c',
      warn: '#a8642a',
      danger: '#b03a2e',
      'border-bright': '#8a4b2a',
      'focus-ring': '#8a4b2a',
      'focus-glow': 'rgb(138 75 42 / 0.14)',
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
      'field-dim': '#e0d5bf',
      'field-bright': '#8a4b2a',
      'field-heat': '#a88220',
      // Lunaris's red: oxblood ink, darker and cooler than danger's brick.
      'field-lunaris': '#8c1d3c',
      'field-twilight': '#7a529f',
      'canvas-pattern': '#c9bda3',
      // the companion window
      'bubble-radius': '12px',
      'bubble-tail': '3px',
      'bubble-them-bg': '#ebe3d2',
      'bubble-them-tint': '6%',
      'bubble-them-edge': '30%',
      'bubble-you-bg': 'rgb(138 75 42 / 0.14)',
      'bubble-you-edge': 'rgb(138 75 42 / 0.25)',
      'bubble-sheen': '0',
      'bubble-shadow': '0 2px 6px rgb(60 45 20 / 0.08)',
      'portrait-radius': '50%',
      'companion-halo': '0.2',
    },
  },
  {
    // For low vision and bright rooms: white on black, yellow for what's active,
    // every edge drawn, nothing translucent, nothing moving behind the panels.
    id: 'contrast',
    name: 'High contrast',
    tagline: 'White on black, every edge drawn',
    scheme: 'dark',
    fonts: { ui: 'system-sans', display: 'system-sans', manuscript: 'system-serif' },
    canvasPattern: { variant: 'dots', gap: 24, size: 1 },
    tokens: {
      ...flat,
      bg: '#000000',
      'surface-1': '#000000',
      'surface-2': '#1c1c1c',
      'surface-3': '#333333',
      border: '#a6a6a6',
      'glass-chrome': '#000000',
      'glass-panel': '#000000',
      'glass-page': '#000000',
      text: '#ffffff',
      'text-muted': '#d9d9d9',
      accent: '#ffd60a',
      'accent-soft': 'rgb(255 214 10 / 0.28)',
      'accent-contrast': '#000000',
      ok: '#5cff9d',
      warn: '#ffb000',
      danger: '#ff7a45',
      'border-bright': '#ffd60a',
      'focus-ring': '#ffd60a',
      'focus-glow': 'rgb(255 214 10 / 0.4)',
      'spell-error': '#ff7a45',
      'proof-issue': '#5cc8ff',
      'proof-style': '#e59bff',
      // Blue, not yellow: white text stays readable on it.
      'find-match': 'rgb(64 150 255 / 0.4)',
      'find-current': 'rgb(64 150 255 / 0.7)',
      'kind-character': '#ff8fd0',
      'kind-item': '#ffd60a',
      'kind-location': '#5cff9d',
      'kind-faction': '#c9a2ff',
      'kind-lore': '#7fc4ff',
      'popover-bg': '#000000',
      'popover-border': '#ffffff',
      scrim: 'rgb(0 0 0 / 0.8)',
      'shadow-card': '0 0 0 1px #a6a6a6',
      'shadow-pop': '0 0 0 2px #ffffff',
      'titlebar-bg': '#000000',
      'titlebar-close-hover': '#c42b1c',
      'field-dim': '#333333',
      'field-bright': '#ffffff',
      'field-heat': '#ffd60a',
      // Lunaris's red: a bright crimson-rose, apart from danger's orange.
      'field-lunaris': '#ff4d88',
      'field-twilight': '#c9a2ff',
      'canvas-pattern': '#4d4d4d',
      // the companion window: drawn edges instead of tints and shadows
      'bubble-radius': '8px',
      'bubble-tail': '2px',
      'bubble-them-bg': '#000000',
      'bubble-them-tint': '0%',
      'bubble-them-edge': '100%',
      'bubble-you-bg': '#1c1c1c',
      'bubble-you-edge': '#ffffff',
      'bubble-sheen': '0',
      'bubble-shadow': 'none',
      'portrait-radius': '50%',
      'companion-halo': '0',
    },
  },
]

/** Skin used on first launch. */
export const DEFAULT_THEME_ID = THEMES[0].id

/** Look up a skin by id, falling back to the default. */
export function findTheme(id: string): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

/**
 * Write a skin's tokens onto an element (normally <html>), and mark it with
 * `data-skin` (the built-in skin it is or is made from) so skin-specific CSS
 * (shapes, rails) can be scoped to it.
 * Fonts are applied separately (fonts.ts), since the writer can override them.
 */
export function applyTheme(theme: ThemeDefinition, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(theme.tokens)) root.style.setProperty(`--${name}`, value)
  root.dataset.theme = theme.id
  root.dataset.skin = theme.extends ?? theme.id
  root.dataset.background = theme.background?.kind ?? 'none'
  root.style.colorScheme = theme.scheme
}
