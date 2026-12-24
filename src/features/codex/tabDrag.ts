/** Dragging the tabs of folded cards along their strip (CardTabs). */

/** Where a tab sits on the strip, in pixels. */
export interface TabSpan {
  x: number
  w: number
}

/** The gap between two tabs, in pixels (as in cardTabs.css). */
export const TAB_GAP = 6

/** Which place a tab would take if let go after being dragged `dx` pixels: past a neighbor once it covers half of it. */
export function dropAt(tabs: TabSpan[], from: number, dx: number): number {
  const { x, w } = tabs[from]
  let to = from
  for (let i = from + 1; i < tabs.length && x + w + dx > tabs[i].x + tabs[i].w / 2; i++) to = i
  for (let i = from - 1; i >= 0 && x + dx < tabs[i].x + tabs[i].w / 2; i--) to = i
  return to
}

/** How far a tab moves aside while the one at `from` is held over the place `to`. */
export function makeWay(tabs: TabSpan[], from: number, to: number, i: number): number {
  const room = tabs[from].w + TAB_GAP
  if (i > from && i <= to) return -room
  if (i < from && i >= to) return room
  return 0
}
