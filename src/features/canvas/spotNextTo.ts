/** Room for a card made from another one (a link to someone new): beside it on the canvas, clear of the rest. */
import type { Id, Project } from '@/domain/types'
import { buildGraph, CARD_SIZE } from './buildGraph'

/** How far apart the places tried are, and the gap kept around cards. */
const STEP = { x: 250, y: 90 }
const GAP = 16
/** How many steps out to look before settling for the furthest one. */
const REACH = 8

/** The places to try, in steps from the card, nearest first: to its right if there's a choice, then below. */
const PLACES = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH)
  .flatMap((dx, _, all) => all.map((dy) => ({ dx, dy, cost: Math.abs(dx) * 3 + Math.abs(dy) * 2 - (dx > 0 ? 2 : 0) + (dy < 0 ? 0.5 : 0) })))
  .filter((p) => p.dx !== 0 || p.dy !== 0)
  .sort((a, b) => a.cost - b.cost)

/**
 * A free place near a card in the free layout: the nearest one that no card
 * covers.
 * @returns null when the card isn't on the canvas.
 */
export function spotNextTo(project: Project, id: Id): { x: number; y: number } | null {
  const cards = buildGraph({ ...project, canvas: { ...project.canvas, organized: false } })
    .nodes.flatMap((n) => (n.type === 'region' ? [] : [{ id: n.id, ...n.position, ...CARD_SIZE[n.type] }]))
  const from = cards.find((c) => c.id === id)
  if (!from) return null
  const free = (x: number, y: number) =>
    cards.every((c) => x >= c.x + c.w + GAP || c.x >= x + CARD_SIZE.codex.w + GAP || y >= c.y + c.h + GAP || c.y >= y + CARD_SIZE.codex.h + GAP)
  const at = (p: { dx: number; dy: number }) => ({ x: from.x + p.dx * STEP.x, y: from.y + p.dy * STEP.y })
  return at(PLACES.find((p) => free(at(p).x, at(p).y)) ?? PLACES.at(-1)!)
}
