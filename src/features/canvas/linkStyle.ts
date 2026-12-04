/**
 * How a kind of link is drawn: its tint and line as CSS custom properties
 * (`--link-color`, `--link-dash`, `--link-width`, `--link-cap`), set on the
 * line itself. The canvas CSS and each skin draw with them, so a skin can
 * restyle links (glow, thinner lines) without losing the kinds apart.
 */
import type { LinkKindInfo } from '@/domain/linkKinds'
import type { LineStyle } from '@/domain/types'
import { REGION_COLORS } from './regions'

const LINES: Record<LineStyle, { dash: string; width?: string; cap?: string }> = {
  solid: { dash: 'none' },
  dashed: { dash: '7 5' },
  // Round caps on near-zero dashes draw dots.
  dotted: { dash: '0.1 5', width: '2px', cap: 'round' },
  'dash-dot': { dash: '10 4 0.1 4', width: '1.5px', cap: 'round' },
  bold: { dash: 'none', width: '3px' },
}

/** The custom properties that draw a kind of link (a plain link sets only its line). */
export function linkStyleVars(info: Pick<LinkKindInfo, 'color' | 'line'>): Record<string, string> {
  const line = LINES[info.line] ?? LINES.solid
  const token = info.color ? REGION_COLORS.find((c) => c.id === info.color)?.token : undefined
  return {
    ...(token && { '--link-color': `var(${token})` }),
    '--link-dash': line.dash,
    ...(line.width && { '--link-width': line.width }),
    ...(line.cap && { '--link-cap': line.cap }),
  }
}
