/**
 * A chapter's paragraphs as sent to the model (proofreading, read-through
 * notes): their text and where they were, and finding them again after the
 * writer kept typing.
 */
import type { Node as PMNode } from '@tiptap/pm/model'

/** Leaf nodes (hard breaks) as one character, so text offsets match document positions. */
export const LEAF = '￼'

/** A paragraph as sent: its text and where it was. */
export interface SentParagraph {
  text: string
  pos: number
}

const blockText = (node: PMNode) => node.textBetween(0, node.content.size, undefined, LEAF)

/** Non-empty paragraphs (textblocks), optionally only those overlapping [from, to). */
export function paragraphsOf(doc: PMNode, range?: { from: number; to: number }): SentParagraph[] {
  const out: SentParagraph[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    const inRange = !range || (pos < range.to && pos + node.nodeSize > range.from)
    const text = blockText(node)
    if (inRange && text.trim()) out.push({ text, pos })
    return false
  })
  return out
}

/** The paragraph's current position: the unchanged block nearest to where it was, or null if it changed. */
export function findParagraph(doc: PMNode, para: SentParagraph): number | null {
  let best: number | null = null
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    if (blockText(node) === para.text && (best === null || Math.abs(pos - para.pos) < Math.abs(best - para.pos))) best = pos
    return false
  })
  return best
}
