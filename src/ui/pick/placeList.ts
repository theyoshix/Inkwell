/** Where a list drops from its field, in window pixels. */
export interface ListSpot {
  left: number
  width: number
  /** Set when the list hangs below the field. */
  top?: number
  /** Set when it stands above it instead (distance from the window's bottom edge). */
  bottom?: number
  maxHeight: number
}

/** The gap between a field and its list, and between the list and the window's edge. */
const GAP = 4
const EDGE = 6
/** A list is never taller than this, nor narrower than its field or this. */
const TALLEST = 300
const NARROWEST = 220
/** With less room than this under the field, the list goes above it if there's more there. */
const CRAMPED = 170

/**
 * Where to put a search field's list: under the field, or above it when
 * there's little room below. Decided by the room there is rather than by how
 * long the list is, so it doesn't jump from side to side as typing narrows it.
 */
export function placeList(field: { left: number; top: number; bottom: number; width: number }, viewport: { w: number; h: number }): ListSpot {
  const below = viewport.h - field.bottom - GAP - EDGE
  const above = field.top - GAP - EDGE
  const width = Math.min(Math.max(field.width, NARROWEST), viewport.w - 2 * EDGE)
  const left = Math.max(EDGE, Math.min(field.left, viewport.w - width - EDGE))
  if (below < CRAMPED && above > below) return { left, width, bottom: viewport.h - field.top + GAP, maxHeight: Math.min(TALLEST, above) }
  return { left, width, top: field.bottom + GAP, maxHeight: Math.max(60, Math.min(TALLEST, below)) }
}
