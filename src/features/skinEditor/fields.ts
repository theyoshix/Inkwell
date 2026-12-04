/**
 * What the skin editor lets the writer change, grouped as the editor shows
 * it. Colors get a color picker; sizes and amounts a short list of steps.
 * Shadows and the gradients some skins use for menus stay the base skin's
 * (they're hard to edit well and rarely the point).
 */
import type { TokenName } from '@/ui'

/** A token edited with the color picker. */
export interface ColorFieldDef {
  kind: 'color'
  token: TokenName
  label: string
}

/** A token edited by choosing one of a few steps. */
export interface StepFieldDef {
  kind: 'steps'
  token: TokenName
  label: string
  /** The values on offer (CSS values, e.g. `12px`, `10%`, `0.4`). */
  steps: string[]
  /** How a step is shown, if not as itself. */
  show?: (value: string) => string
}

/** One field of the editor. */
export type FieldDef = ColorFieldDef | StepFieldDef

/** A group of fields under a heading. */
export interface FieldGroup {
  id: string
  title: string
  /** One line on what the group changes. */
  note?: string
  fields: FieldDef[]
}

const color = (token: TokenName, label: string): ColorFieldDef => ({ kind: 'color', token, label })
const steps = (token: TokenName, label: string, values: string[], show?: (v: string) => string): StepFieldDef => ({ kind: 'steps', token, label, steps: values, show })
const percentOf = (alpha: string) => `${Math.round(Number(alpha) * 100)}%`

/** The color groups, in the order the editor shows them. */
export const COLOR_GROUPS: FieldGroup[] = [
  {
    id: 'surfaces',
    title: 'Surfaces',
    note: 'The background and what sits on it. Glass colors may be see-through over the background.',
    fields: [
      color('bg', 'Background'),
      color('glass-chrome', 'Title bar and toolbars'),
      color('glass-panel', 'Side panels'),
      color('glass-page', 'The page'),
      color('surface-1', 'Raised surface'),
      color('surface-2', 'Fields and cards'),
      color('surface-3', 'Hover and pressed'),
      color('border', 'Hairlines'),
    ],
  },
  {
    id: 'text',
    title: 'Text and accent',
    fields: [
      color('text', 'Text'),
      color('text-muted', 'Muted text'),
      color('accent', 'Accent'),
      color('accent-soft', 'Accent, soft (selected things)'),
      color('accent-contrast', 'Text on accent buttons'),
      color('focus-ring', 'Keyboard focus'),
    ],
  },
  {
    id: 'states',
    title: 'States and marks',
    fields: [
      color('ok', 'Good'),
      color('warn', 'Warning'),
      color('danger', 'Danger'),
      color('spell-error', 'Spelling mistakes'),
      color('proof-issue', 'Proofreading notes'),
      color('proof-style', 'Style notes'),
      color('find-match', 'Search hits'),
      color('find-current', 'The current search hit'),
    ],
  },
  {
    id: 'codex',
    title: 'Codex kinds',
    note: 'Card stripes on the canvas, the minimap and the timeline.',
    fields: [
      color('kind-character', 'Characters'),
      color('kind-location', 'Places'),
      color('kind-item', 'Items'),
      color('kind-faction', 'Factions'),
      color('kind-lore', 'Lore'),
    ],
  },
  {
    id: 'light',
    title: 'Light and background',
    note: 'Glows, lit edges and the animated background’s colors (for skins that have one).',
    fields: [
      color('glow', 'Glow'),
      color('glow-strong', 'Strong glow'),
      color('border-bright', 'Lit edges'),
      color('field-dim', 'Background, dim'),
      color('field-bright', 'Background, bright'),
      color('field-heat', 'Background, warm'),
      color('field-lunaris', 'Lunaris’s color'),
      color('field-twilight', 'Dawn and dusk'),
      color('canvas-pattern', 'Canvas pattern'),
    ],
  },
]

/** The companion window: bubbles and portrait. */
export const COMPANION_GROUP: FieldGroup = {
  id: 'companion',
  title: 'Companion bubbles',
  note: 'Their bubble is this glass with a little of the companion’s own color mixed in.',
  fields: [
    color('bubble-them-bg', 'Their bubble'),
    steps('bubble-them-tint', 'Their color in it', ['0%', '6%', '10%', '16%', '24%', '35%']),
    steps('bubble-them-edge', 'Their color in its edge', ['0%', '20%', '30%', '38%', '60%', '100%']),
    color('bubble-you-bg', 'Your bubble'),
    color('bubble-you-edge', 'Your bubble’s edge'),
    steps('bubble-radius', 'Roundness', ['0px', '4px', '8px', '12px', '14px', '18px', '22px']),
    steps('bubble-tail', 'Corner by the speaker', ['0px', '2px', '3px', '4px', '8px']),
    steps('bubble-sheen', 'Sheen', ['0', '0.03', '0.06', '0.1', '0.16'], percentOf),
    steps('portrait-radius', 'Portrait', ['50%', '30%', '16%', '4px', '0px'], (v) => ({ '50%': 'Round', '30%': 'Soft square', '16%': 'Rounded', '4px': 'Square, eased', '0px': 'Square' })[v] ?? v),
    steps('companion-halo', 'Their glow', ['0', '0.2', '0.4', '0.6', '0.8'], percentOf),
  ],
}

/** Shapes: corners and how much the glass blurs. */
export const SHAPE_GROUP: FieldGroup = {
  id: 'shape',
  title: 'Shape',
  fields: [
    steps('radius', 'Corners', ['0px', '4px', '6px', '8px', '10px', '14px']),
    steps('radius-sm', 'Small corners', ['0px', '2px', '3px', '4px', '6px', '8px']),
    steps('glass-blur', 'Glass blur', ['0px', '8px', '14px', '20px', '28px']),
  ],
}
