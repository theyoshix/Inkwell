/**
 * Family trees and org charts: the cards linked to one card, laid out in
 * rows below it. Pure: takes the cards (where they are, how big) and the
 * links, returns where they go.
 *
 * Links have no direction on the canvas, so the card the tree starts from is
 * the top (the eldest, the leader) and every counted link leads a row down
 * from whichever card reached it first, except links between equals
 * (married, sister, colleague), which keep the two side by side in one row.
 * Which links count is read from their labels:
 *
 * - **Family tree**: family words ("mother", "son of", "married",
 *   "half-sister", "great-grandfather"); failing those, Family links (a row
 *   down) and Romance links (side by side). Other unlabelled links don't count.
 * - **Org chart**: words of rank and service ("leads", "serves", "member",
 *   "captain", "apprentice"), plus unlabelled links that touch a faction (a
 *   faction's members, linked without a word).
 *
 * Anything else (rivals, friends, places) is left where it is.
 */
import type { Id, LinkKind } from '@/domain/types'

/** Which tree to lay out. */
export type TreeMode = 'family' | 'org'

/** What a link means to the tree: a row down, side by side in one row, or nothing. */
export type TreeRole = 'down' | 'peer' | null

/** A card the tree can use: where it is and how big. */
export interface TreeCard {
  id: Id
  x: number
  y: number
  w: number
  h: number
  /** A faction's card (an org chart counts its unlabelled links). */
  faction?: boolean
}

/** A link between two cards. */
export interface TreeLink {
  from: Id
  to: Id
  label: string
  /** Its kind, if it has one: a family link counts in a family tree whatever its label. */
  kind?: LinkKind
}

/** Space between rows (canvas units). */
export const TREE_ROW_GAP = 80
/** Space between neighbouring branches. */
export const TREE_BRANCH_GAP = 56
/** Space between equals side by side (room for their link's label). */
export const TREE_PEER_GAP = 64

const FAMILY_PEER = new Set(
  'married marry marries wed wife wives husband husbands spouse spouses partner betrothed engaged fiance fiancé fiancee fiancée widow widower brother brothers sister sisters sibling siblings twin twins cousin cousins'.split(' '),
)
const FAMILY_DOWN = new Set(
  'father fathers mother mothers parent parents dad mum mom papa mama son sons daughter daughters child children kid kids heir heiress grandfather grandmother grandparent grandparents grandson granddaughter grandchild grandchildren aunt uncle niece nephew ward guardian descendant descendants ancestor ancestors adopted adoptive foster firstborn family kin'.split(' '),
)
const ORG_PEER = new Set('colleague colleagues peer peers equal equals counterpart co-leader co-leaders partner partners'.split(' '))
const ORG_DOWN = new Set(
  'lead leads leader leaders head heads chief captain commander commands boss serve serves served servant servants member members works worker reports officer officers lieutenant sergeant soldier soldiers agent agents recruit recruits recruited apprentice apprentices mentor mentors master student students deputy second follows follower followers employs employee employees employer founded founder rules ruler king queen lord lady vassal steward advisor adviser guard guards knight squire crew mate hires hired spy runs belongs joined joins sworn subordinate superior underling minion henchman lackey emissary envoy champion general admiral chancellor acolyte initiate disciple teacher pupil manager director'.split(' '),
)

/** A label's words, lower case, without possessives or "step-", "half-", "great-", "-in-law". */
function words(label: string): string[] {
  return label
    .toLowerCase()
    .split(/[^\p{L}'-]+/u)
    .map((w) =>
      w
        .replace(/['’]s$/, '')
        .replace(/^-+|-+$/g, '')
        .replace(/-in-law$/, '')
        .replace(/^(?:great-)+/, '')
        .replace(/^(?:step-?|half-)/, ''),
    )
    .filter(Boolean)
}

/**
 * What a link means to a tree, from its label (the first word that says),
 * else its kind: in a family tree a family link leads a row down and a
 * romance keeps the two side by side.
 * @param touchesFaction - One end is a faction: in an org chart, an unlabelled link to it counts.
 */
export function treeRole(label: string, mode: TreeMode, touchesFaction = false, kind?: LinkKind): TreeRole {
  const [peer, down] = mode === 'family' ? [FAMILY_PEER, FAMILY_DOWN] : [ORG_PEER, ORG_DOWN]
  for (const w of words(label)) {
    if (peer.has(w)) return 'peer'
    if (down.has(w)) return 'down'
  }
  if (mode === 'family') return kind === 'family' ? 'down' : kind === 'romance' ? 'peer' : null
  return !label.trim() && touchesFaction ? 'down' : null
}

/** Cards side by side in one row (a couple, siblings, co-leaders), with the branches below them. */
interface Unit {
  members: TreeCard[]
  row: number
  children: Unit[]
}

/**
 * Where each card of the tree starting at `rootId` goes: the root stays where
 * it is, the rest in rows below it, each branch centred under the cards it
 * comes from. Within a row, cards keep their left-to-right order.
 * @returns Positions for the cards in the tree (the root included), or nothing when no other card is linked.
 */
export function treeLayout(rootId: Id, cards: TreeCard[], links: TreeLink[], mode: TreeMode): Record<Id, { x: number; y: number }> {
  const byId = new Map(cards.map((c) => [c.id, c]))
  const root = byId.get(rootId)
  if (!root) return {}

  // Who is linked to whom, and how (links to cards not given are ignored).
  const near = new Map<Id, { card: TreeCard; role: 'down' | 'peer' }[]>()
  for (const l of links) {
    const a = byId.get(l.from)
    const b = byId.get(l.to)
    if (!a || !b || a === b) continue
    const role = treeRole(l.label, mode, !!(a.faction || b.faction), l.kind)
    if (!role) continue
    near.set(a.id, [...(near.get(a.id) ?? []), { card: b, role }])
    near.set(b.id, [...(near.get(b.id) ?? []), { card: a, role }])
  }

  // Walk out from the root: equals join the card's row group first, then each linked card starts a branch below.
  const top: Unit = { members: [root], row: 0, children: [] }
  const unitOf = new Map<Id, Unit>([[root.id, top]])
  const queue: TreeCard[] = [root]
  while (queue.length) {
    const card = queue.shift()!
    const unit = unitOf.get(card.id)!
    const linked = [...(near.get(card.id) ?? [])].sort((a, b) => a.card.x - b.card.x)
    for (const { card: other, role } of linked) {
      if (role !== 'peer' || unitOf.has(other.id)) continue
      unit.members.push(other)
      unitOf.set(other.id, unit)
      // Their own equals and branches next, before the next row's.
      queue.unshift(other)
    }
    for (const { card: other, role } of linked) {
      if (role !== 'down' || unitOf.has(other.id)) continue
      const branch: Unit = { members: [other], row: unit.row + 1, children: [] }
      unit.children.push(branch)
      unitOf.set(other.id, branch)
      queue.push(other)
    }
  }
  if (unitOf.size < 2) return {}

  // Rows as tall as their tallest card; a row group in its left-to-right order; branches likewise.
  const units = [...new Set(unitOf.values())]
  const rowHeight: number[] = []
  for (const u of units) {
    u.members.sort((a, b) => a.x - b.x)
    for (const m of u.members) rowHeight[u.row] = Math.max(rowHeight[u.row] ?? 0, m.h)
  }
  for (const u of units) u.children.sort((a, b) => a.members[0].x - b.members[0].x)
  const rowTop: number[] = []
  for (let r = 0, y = 0; r < rowHeight.length; r++) {
    rowTop[r] = y
    y += (rowHeight[r] ?? 0) + TREE_ROW_GAP
  }

  const groupWidth = (u: Unit) => u.members.reduce((w, m) => w + m.w, 0) + TREE_PEER_GAP * (u.members.length - 1)
  const widths = new Map<Unit, number>()
  const widthOf = (u: Unit): number => {
    const below = u.children.reduce((w, c) => w + widthOf(c), 0) + TREE_BRANCH_GAP * Math.max(0, u.children.length - 1)
    const w = Math.max(groupWidth(u), below)
    widths.set(u, w)
    return w
  }
  widthOf(top)

  const out: Record<Id, { x: number; y: number }> = {}
  const place = (u: Unit, left: number) => {
    const width = widths.get(u)!
    let x = left + (width - groupWidth(u)) / 2
    for (const m of u.members) {
      out[m.id] = { x, y: rowTop[u.row] }
      x += m.w + TREE_PEER_GAP
    }
    const below = u.children.reduce((w, c) => w + widths.get(c)!, 0) + TREE_BRANCH_GAP * Math.max(0, u.children.length - 1)
    let cx = left + (width - below) / 2
    for (const c of u.children) {
      place(c, cx)
      cx += widths.get(c)! + TREE_BRANCH_GAP
    }
  }
  place(top, 0)

  // The root stays put; everything moves with it.
  const dx = root.x - out[root.id].x
  const dy = root.y - out[root.id].y
  for (const id of Object.keys(out)) out[id] = { x: Math.round(out[id].x + dx), y: Math.round(out[id].y + dy) }
  return out
}
