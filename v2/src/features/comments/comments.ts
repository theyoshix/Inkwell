/**
 * Reading and changing the comments in a chapter's document (see
 * commentMark.ts). Every change is one editor transaction, so it's one undo
 * step in the editor.
 */
import type { Editor } from '@tiptap/core'
import type { Mark, Node as PMNode } from '@tiptap/pm/model'
import { newId } from '@/domain/types'
import { COMMENT_MARK, type CommentAttrs, type CommentAuthor } from './commentMark'

/** A comment and where its passage is. */
export interface ProseComment extends CommentAttrs {
  /** Where the passage starts and ends (the first and last place it covers). */
  from: number
  to: number
  /** The passage's text, shortened for display. */
  quote: string
}

/** Space between stacked cards in the margin. */
export const GAP = 8

/**
 * Cards from top to bottom: each beside its passage, or just below the card
 * above it when passages are close together.
 */
export function stackCards(anchors: number[], heights: number[], gap = GAP): number[] {
  let bottom = -Infinity
  return anchors.map((top, i) => {
    const placed = Math.max(top, bottom + gap)
    bottom = placed + (heights[i] ?? 0)
    return placed
  })
}

/** Longest quote kept for display. */
const QUOTE_MAX = 120

/** Each text node carrying a comment mark: the mark and the node's range. */
function eachCommentMark(doc: PMNode, fn: (mark: Mark, from: number, to: number) => void) {
  doc.descendants((node, pos) => {
    if (!node.isText) return
    for (const mark of node.marks) if (mark.type.name === COMMENT_MARK) fn(mark, pos, pos + node.nodeSize)
  })
}

/** Every comment in the document, in reading order. */
export function collectComments(doc: PMNode): ProseComment[] {
  const found = new Map<string, ProseComment>()
  eachCommentMark(doc, (mark, from, to) => {
    const attrs = mark.attrs as CommentAttrs
    const seen = found.get(attrs.id)
    if (seen) {
      seen.from = Math.min(seen.from, from)
      seen.to = Math.max(seen.to, to)
    } else found.set(attrs.id, { ...attrs, from, to, quote: '' })
  })
  const list = [...found.values()].sort((a, b) => a.from - b.from || a.to - b.to)
  for (const c of list) {
    const text = doc.textBetween(c.from, c.to, ' ').replace(/\s+/g, ' ').trim()
    c.quote = text.length > QUOTE_MAX ? `${text.slice(0, QUOTE_MAX - 1).trimEnd()}…` : text
  }
  return list
}

/** The comments covering a position, innermost (shortest) first. */
export function commentsAt(comments: ProseComment[], pos: number): ProseComment[] {
  return comments.filter((c) => c.from <= pos && pos <= c.to).sort((a, b) => a.to - a.from - (b.to - b.from))
}

/**
 * Comment on the selected passage.
 * @returns the new comment's id, or null when nothing is selected.
 */
export function addComment(editor: Editor, { text = '', author = 'writer' }: { text?: string; author?: CommentAuthor } = {}): string | null {
  const { from, to, empty } = editor.state.selection
  if (empty) return null
  return addCommentAt(editor, from, to, { text, author })
}

/** Comment on the passage between two positions (a companion's read-through, say). */
export function addCommentAt(editor: Editor, from: number, to: number, { text = '', author = 'writer' }: { text?: string; author?: CommentAuthor } = {}): string | null {
  const type = editor.schema.marks[COMMENT_MARK]
  if (!type || from >= to) return null
  const attrs: CommentAttrs = { id: newId('cm'), text, author, created: new Date().toISOString(), resolved: false }
  editor.view.dispatch(editor.state.tr.addMark(from, to, type.create(attrs)))
  return attrs.id
}

/**
 * Several comments at once, in one transaction (one undo step): a
 * companion's read-through notes, say. Empty ranges are skipped.
 * @returns the new comments' ids.
 */
export function addComments(editor: Editor, items: { from: number; to: number; text: string }[], author: CommentAuthor): string[] {
  const type = editor.schema.marks[COMMENT_MARK]
  const tr = editor.state.tr
  const created = new Date().toISOString()
  const ids: string[] = []
  for (const { from, to, text } of items) {
    if (!type || from >= to) continue
    const attrs: CommentAttrs = { id: newId('cm'), text, author, created, resolved: false }
    tr.addMark(from, to, type.create(attrs))
    ids.push(attrs.id)
  }
  if (ids.length) editor.view.dispatch(tr)
  return ids
}

/** Change a comment's note or resolved state. */
export function updateComment(editor: Editor, id: string, patch: Partial<Pick<CommentAttrs, 'text' | 'resolved'>>) {
  const type = editor.schema.marks[COMMENT_MARK]
  const tr = editor.state.tr
  eachCommentMark(editor.state.doc, (mark, from, to) => {
    if (mark.attrs.id !== id) return
    tr.removeMark(from, to, mark).addMark(from, to, type.create({ ...mark.attrs, ...patch }))
  })
  if (tr.docChanged) editor.view.dispatch(tr)
}

/** Remove a comment; its passage stays as it was. */
export function deleteComment(editor: Editor, id: string) {
  deleteComments(editor, [id])
}

/** Remove several comments in one transaction (one undo step). */
export function deleteComments(editor: Editor, ids: string[]) {
  const gone = new Set(ids)
  const tr = editor.state.tr
  eachCommentMark(editor.state.doc, (mark, from, to) => {
    if (gone.has(mark.attrs.id)) tr.removeMark(from, to, mark)
  })
  if (tr.docChanged) editor.view.dispatch(tr)
}
