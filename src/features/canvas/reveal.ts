/**
 * Keeping a card in view when its panel opens over the canvas: how far to
 * slide the canvas so the card isn't under the panel or off the edge. Pure;
 * useRevealCard.ts measures and moves.
 */

/** A rectangle in window pixels. */
export interface Area {
  x: number
  y: number
  w: number
  h: number
}

/** The room kept around a card brought into view. */
const MARGIN = 18

/** How far to move `at` (with its size) to be inside a stretch, margins kept; the near end wins when it doesn't fit. */
function into(at: number, size: number, start: number, length: number): number {
  if (at < start + MARGIN || size + 2 * MARGIN > length) return start + MARGIN - at
  return Math.min(0, start + length - MARGIN - (at + size))
}

/**
 * How far to slide the canvas so a card can be seen: not at all when it
 * already can be; otherwise just far enough to bring it inside the canvas and
 * out from under the panel (to its left, else its right, or below a short
 * panel where there's no room beside it).
 */
export function revealShift(card: Area, canvas: Area, panel: Area | null): { dx: number; dy: number } {
  const inside = (c: Area) => c.x >= canvas.x && c.y >= canvas.y && c.x + c.w <= canvas.x + canvas.w && c.y + c.h <= canvas.y + canvas.h
  const covered = (c: Area) => !!panel && c.x + c.w > panel.x && c.x < panel.x + panel.w && c.y + c.h > panel.y && c.y < panel.y + panel.h
  if (inside(card) && !covered(card)) return { dx: 0, dy: 0 }

  const dy = into(card.y, card.h, canvas.y, canvas.h)
  const dx = into(card.x, card.w, canvas.x, canvas.w)
  const moved = { ...card, x: card.x + dx, y: card.y + dy }
  if (!panel || !covered(moved)) return { dx, dy }

  const beside = panel.x - MARGIN - (card.x + card.w)
  if (card.x + beside >= canvas.x + MARGIN) return { dx: beside, dy }
  const past = panel.x + panel.w + MARGIN - card.x
  if (card.x + past + card.w <= canvas.x + canvas.w - MARGIN) return { dx: past, dy }
  const under = panel.y + panel.h + MARGIN - card.y
  if (card.y + under + card.h <= canvas.y + canvas.h - MARGIN) return { dx, dy: under }
  // No room either way: as much of it as fits on the left.
  return { dx: canvas.x + MARGIN - card.x, dy }
}

/** The narrowest strip of canvas worth framing a card in. */
const LEAST_ROOM = 260

/**
 * How much of the canvas's right side to keep free when framing a card, so it
 * ends up clear of the panel. Nothing without a panel, nor when too little
 * would be left to show a card in.
 */
export function besidePanel(canvas: Area, panel: Area | null): number {
  const taken = panel ? canvas.x + canvas.w - panel.x + MARGIN : 0
  return canvas.w - taken < LEAST_ROOM ? 0 : taken
}
