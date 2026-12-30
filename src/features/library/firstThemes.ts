/**
 * Which themes the first run shows, in what order, and how the wheel moves them. The picker fills
 * columns of two, top then bottom, so each pair here is a column: Selene over
 * Solaris, then the plain ones, Midnight over Parchment.
 */
import type { ThemeDefinition } from '@/ui'

/** The four shown at first, by column. */
export const FIRST_THEMES: readonly string[] = ['selene', 'solaris', 'midnight', 'parchment']

/** Next, for whoever needs it: one click away and in view at once. */
const THEN = ['contrast']

/** Every theme in the picker's order: the first four, high contrast, then the rest as they are. */
export function themeColumns(themes: readonly ThemeDefinition[]): ThemeDefinition[] {
  const lead = [...FIRST_THEMES, ...THEN]
  return [...lead.flatMap((id) => themes.find((t) => t.id === id) ?? []), ...themes.filter((t) => !lead.includes(t.id))]
}

/** A line of the wheel in pixels, for mice that count in lines. */
const LINE = 40

/**
 * How far a turn of the wheel moves the strip sideways; 0 to leave it alone:
 * zooming (Ctrl), already sideways (a trackpad, or Shift), or at the end it's
 * heading for, where the page may scroll instead.
 */
export function wheelStep(
  e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey' | 'shiftKey'>,
  strip: Pick<HTMLElement, 'scrollLeft' | 'scrollWidth' | 'clientWidth'>,
): number {
  if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return 0
  const by = e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? strip.clientWidth : 1)
  const room = by < 0 ? strip.scrollLeft : strip.scrollWidth - strip.clientWidth - strip.scrollLeft
  return room > 1 ? by : 0
}
