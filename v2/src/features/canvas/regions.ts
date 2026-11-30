/**
 * Regions: named, tinted areas behind cards ("Act One", "The Capital",
 * "Loose threads"). Membership is by place, never stored: a card belongs to a
 * region while its centre is inside it, so moving a card in or out is just
 * dragging it. Dragging a region by its label carries what's inside along.
 */
import type { Id, RegionColor } from '@/domain/types'

/** A rectangle in canvas units. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The tints a region can take, in menu order, with the token each borrows. */
export const REGION_COLORS: readonly { id: RegionColor; label: string; token: string }[] = [
  { id: 'plain', label: 'Plain', token: '--text-muted' },
  { id: 'rose', label: 'Rose', token: '--kind-character' },
  { id: 'amber', label: 'Amber', token: '--kind-item' },
  { id: 'green', label: 'Green', token: '--kind-location' },
  { id: 'violet', label: 'Violet', token: '--kind-faction' },
  { id: 'blue', label: 'Blue', token: '--kind-lore' },
]

/** Room around the cards when a region is drawn around a selection, and for its label above them. */
const PAD = 32
const HEAD = 30

/** The smallest region (canvas units). */
export const REGION_MIN = { w: 200, h: 120 }

/** A new region's size when made from the menu. */
export const REGION_DEFAULT = { w: 480, h: 320 }

/** A region that holds these cards with room to spare (its label sits above them). */
export function regionAround(cards: Box[]): Box {
  const left = Math.min(...cards.map((c) => c.x))
  const top = Math.min(...cards.map((c) => c.y))
  const right = Math.max(...cards.map((c) => c.x + c.w))
  const bottom = Math.max(...cards.map((c) => c.y + c.h))
  return {
    x: left - PAD,
    y: top - PAD - HEAD,
    w: Math.max(REGION_MIN.w, right - left + PAD * 2),
    h: Math.max(REGION_MIN.h, bottom - top + PAD * 2 + HEAD),
  }
}

/** The cards whose centres are inside `region`: what moves with it. */
export function membersOf(region: Box, cards: (Box & { id: Id })[]): Id[] {
  return cards
    .filter((c) => {
      const cx = c.x + c.w / 2
      const cy = c.y + c.h / 2
      return cx >= region.x && cx <= region.x + region.w && cy >= region.y && cy <= region.y + region.h
    })
    .map((c) => c.id)
}
