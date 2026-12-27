/**
 * How a kind of link is drawn: its tint and line as CSS custom properties
 * (`--link-color`, `--link-dash`, `--link-width`, `--link-cap`), set on the
 * line itself. The canvas CSS and each skin draw with them, so a skin can
 * restyle links (glow, thinner lines) without losing the kinds apart.
 */
import { isPickedColor, type LinkKindInfo } from '@/domain/linkKinds'
import type { LineStyle, LinkColor } from '@/domain/types'
import { REGION_COLORS } from './regions'

const LINES: Record<LineStyle, { dash: string; width?: string; cap?: string }> = {
  solid: { dash: 'none' },
  dashed: { dash: '7 5' },
  // Round caps on near-zero dashes draw dots.
  dotted: { dash: '0.1 5', width: '2px', cap: 'round' },
  'dash-dot': { dash: '10 4 0.1 4', width: '1.5px', cap: 'round' },
  bold: { dash: 'none', width: '3px' },
}

/** A link's color as CSS: a tint's token, a picked color as it is, or the accent a plain link is drawn in. */
export function linkColorCss(color: LinkColor | null): string {
  if (color && isPickedColor(color)) return color
  const token = color ? REGION_COLORS.find((c) => c.id === color)?.token : undefined
  return `var(${token ?? '--accent'})`
}

/** The custom properties that draw a kind of link (a plain link sets only its line). */
export function linkStyleVars(info: Pick<LinkKindInfo, 'color' | 'line'>): Record<string, string> {
  const line = LINES[info.line] ?? LINES.solid
  return {
    ...(info.color && { '--link-color': linkColorCss(info.color) }),
    '--link-dash': line.dash,
    ...(line.width && { '--link-width': line.width }),
    ...(line.cap && { '--link-cap': line.cap }),
  }
}
