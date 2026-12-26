/**
 * Taking a passage out of a chapter's document, and putting one back in. Both
 * make one editor transaction, so each is one undo step on the page.
 */
import type { JSONContent } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { Fragment, type Node as PMNode } from '@tiptap/pm/model'
import { TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state'

/** A passage taken from a chapter: whole paragraphs, or part of one (`inline`). */
export interface Passage {
  content: JSONContent[]
  inline: boolean
}

/** The text just before and after a position, within its paragraph (a line break or note counts as a mark, not a space). */
const around = (doc: PMNode, pos: number) => {
  const $pos = doc.resolve(pos)
  const at = $pos.parentOffset
  const size = $pos.parent.content.size
  const text = (from: number, to: number) => $pos.parent.textBetween(from, to, undefined, '￼')
  return { before: at > 0 ? text(at - 1, at) : '', after: at < size ? text(at, at + 1) : '' }
}

/** The passage selected, or null when there are no words in it. */
export function passageOf(state: EditorState): Passage | null {
  const { doc, selection } = state
  let { from, to } = selection
  if (!doc.textBetween(from, to, ' ').trim()) return null
  const { $from, $to } = selection
  const whole = $from.parentOffset === 0 && $to.parentOffset === $to.parent.content.size
  const inline = $from.sameParent($to) && $from.parent.isTextblock && !whole
  if (inline) {
    // The spaces round the words belong to the sentence they were in.
    while (/\s/.test(doc.textBetween(from, from + 1))) from++
    while (/\s/.test(doc.textBetween(to - 1, to))) to--
  }
  // Whole paragraphs come with what they're in (a list, a quotation), so they can stand anywhere.
  const slice = inline ? doc.slice(from, to) : doc.slice(from, to, true)
  return { content: slice.content.toJSON() as JSONContent[], inline }
}

/** Take the selection out of the page, leaving no doubled space or empty paragraph where it was. */
export function removePassage(state: EditorState): Transaction {
  const { from, to } = state.selection
  const tr = closeHistory(state.tr).deleteRange(from, to)
  const at = Math.min(tr.mapping.map(from), tr.doc.content.size)
  const $at = tr.doc.resolve(at)
  if ($at.parent.isTextblock && !$at.parent.content.size) {
    // A paragraph emptied by the cut goes too (with a list or quotation it was alone in), unless it's all there is.
    if (tr.doc.childCount > 1 || $at.depth > 1) tr.deleteRange($at.before(), $at.after())
  } else if ($at.parent.isTextblock) {
    const { before, after } = around(tr.doc, at)
    if (after === ' ' && (before === ' ' || before === '')) tr.delete(at, at + 1)
    else if (before === ' ' && after === '') tr.delete(at - 1, at)
  }
  return tr.scrollIntoView()
}

/**
 * Put a passage into the page at the cursor (after anything selected, which
 * stays) and select it. Part of a paragraph goes in among the words, spaced;
 * whole paragraphs go between paragraphs, never splitting one.
 */
export function insertPassage(state: EditorState, passage: Passage): Transaction {
  const nodes = Fragment.fromJSON(state.schema, passage.content)
  const tr = closeHistory(state.tr)
  const $to = state.selection.$to
  let from: number
  if (passage.inline && $to.parent.inlineContent) {
    const { before, after } = around(state.doc, $to.pos)
    const lead = before && !/[\s(“‘—￼]/.test(before) ? ' ' : ''
    const tail = /[\p{L}\p{N}“‘(]/u.test(after) ? ' ' : ''
    from = $to.pos + lead.length
    tr.insert($to.pos, Fragment.from(lead ? state.schema.text(lead) : null).append(nodes).append(Fragment.from(tail ? state.schema.text(tail) : null)))
  } else {
    const blocks = passage.inline ? Fragment.from(state.schema.nodes.paragraph.create(null, nodes)) : nodes
    if (!$to.depth) {
      from = $to.pos
      tr.insert(from, blocks)
    } else if ($to.depth === 1 && $to.parent.isTextblock && !$to.parent.content.size) {
      // An empty line waiting for it.
      from = $to.before(1)
      tr.replaceWith(from, $to.after(1), blocks)
    } else {
      // With the cursor at the very start of a paragraph, before it; otherwise after.
      from = state.selection.empty && $to.pos === $to.start(1) ? $to.before(1) : $to.after(1)
      tr.insert(from, blocks)
    }
    const end = from + blocks.size
    return tr.setSelection(TextSelection.between(tr.doc.resolve(from), tr.doc.resolve(end))).scrollIntoView()
  }
  return tr.setSelection(TextSelection.create(tr.doc, from, from + nodes.size)).scrollIntoView()
}
