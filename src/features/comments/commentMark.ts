/**
 * Prose comments: notes in the margin about a passage, kept apart from the
 * canvas's notes. A comment is a mark on its passage, carrying the note
 * itself, so it lives in the chapter's own document: it moves as the prose
 * is edited, goes with snapshots and backups, and the editor's undo covers
 * adding, editing and removing it. Exports, search and word counts read only
 * the text, so comments never reach the manuscript.
 *
 * Comments may overlap (`excludes: ''`); typing at a passage's edge doesn't
 * stretch it (`inclusive: false`). Pasted text never brings comments along:
 * the mark has no HTML form to read back.
 */
import { Mark, mergeAttributes } from '@tiptap/core'

/** Who wrote a comment: the writer, a companion (by id), or a beta reader (`reader:<name>`). */
export type CommentAuthor = 'writer' | (string & {})

/** How a beta reader's comments name their author: `reader:Sam`. */
export const READER_PREFIX = 'reader:'

/** The beta reader who wrote a comment, or null when it's the writer's or a companion's. */
export const readerOf = (author: CommentAuthor): string | null => (author.startsWith(READER_PREFIX) ? author.slice(READER_PREFIX.length) || 'A reader' : null)

/** A comment's fields, as stored on its mark. */
export interface CommentAttrs {
  id: string
  /** The note. Empty only while it's first being written. */
  text: string
  author: CommentAuthor
  /** When it was written (ISO). */
  created: string
  /** Dealt with: hidden from the margin unless resolved ones are shown. */
  resolved: boolean
}

/** The mark's name in the schema and in saved chapters. */
export const COMMENT_MARK = 'comment'

/** Attributes kept on the mark but never written into the page's HTML. */
const hidden = (fallback: unknown) => ({ default: fallback, renderHTML: () => ({}) })

/** The comment mark (part of `manuscriptSchema`). */
export const CommentMark = Mark.create({
  name: COMMENT_MARK,
  inclusive: false,
  excludes: '',
  spanning: true,

  addAttributes() {
    return {
      id: { default: '', renderHTML: (attrs) => ({ 'data-comment': attrs.id }) },
      text: hidden(''),
      author: hidden('writer'),
      created: hidden(''),
      resolved: { default: false, renderHTML: (attrs) => (attrs.resolved ? { 'data-resolved': '' } : {}) },
    }
  },

  parseHTML() {
    return []
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'prose-comment' }), 0]
  },
})
