/**
 * Putting an editor's changes into a chapter. Whole paragraphs come and go
 * as paragraphs, "* * *" as a scene break, and a comment on words that are
 * replaced stays on the new ones. Pure but for the schema.
 */
import type { JSONContent } from '@tiptap/react'
import type { Mark, Node as PMNode, ResolvedPos, Schema } from '@tiptap/pm/model'
import { Transform } from '@tiptap/pm/transform'
import type { EditorEdit, EditorEditRun, Id } from '@/domain/types'
import { textBlocks } from '@/features/betaReaders/locate'
import { COMMENT_MARK } from '@/features/comments/commentMark'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { chapterDoc } from '@/features/search/searchProject'
import { findEdit, type EditRange } from './findEdit'

/** A line that marks a scene break: "* * *", "***" or "#". */
const BREAK_LINE = /^\s*(?:(?:\*\s*){3}|#)\s*$/

/** Words as nodes, with their formatting and any comment marks. */
function inline(schema: Schema, runs: EditorEditRun[], comments: readonly Mark[]): PMNode[] {
  return runs.flatMap((run) => {
    const marks = (['bold', 'italic', 'underline', 'strike'] as const).flatMap((m) => (run[m] && schema.marks[m] ? [schema.marks[m].create()] : []))
    return run.text.split('\n').flatMap((text, i) => [...(i ? [schema.nodes.hardBreak.create()] : []), ...(text ? [schema.text(text, [...marks, ...comments])] : [])])
  })
}

/** A line as a paragraph of its own, or a scene break. */
function block(schema: Schema, runs: EditorEditRun[], comments: readonly Mark[]): PMNode {
  if (BREAK_LINE.test(runs.map((r) => r.text).join(''))) return schema.nodes[SCENE_BREAK].create()
  return schema.nodes.paragraph.create(null, inline(schema, runs, comments))
}

/** The comments new words belong to: those on the words they replace, or on both sides of them. */
function commentsAcross(doc: PMNode, { from, to }: EditRange): Mark[] {
  const on = (node: PMNode | null | undefined) => (node?.marks ?? []).filter((m) => m.type.name === COMMENT_MARK)
  const found = on(doc.resolve(from).nodeBefore).filter((m) => m.isInSet(on(doc.resolve(to).nodeAfter)))
  if (from < to) doc.nodesBetween(from, to, (node) => void on(node).forEach((m) => !m.isInSet(found) && found.push(m)))
  return found
}

const atStart = ($p: ResolvedPos) => $p.parent.isTextblock && $p.parentOffset === 0
const atEnd = ($p: ResolvedPos) => $p.parent.isTextblock && $p.parentOffset === $p.parent.content.size

/** Take out what's between two places; a paragraph left with nothing goes too. */
function remove(tr: Transform, { from, to }: EditRange) {
  const [$from, $to] = [tr.doc.resolve(from), tr.doc.resolve(to)]
  if ($from.parent === $to.parent && atStart($from) && atEnd($to)) {
    // With whatever holds only it: a list's item, a quote.
    let depth = $from.depth
    while (depth > 1 && $from.node(depth - 1).childCount === 1) depth--
    if (depth > 1 || tr.doc.childCount > 1) tr.delete($from.before(depth), $from.after(depth))
    else tr.delete(from, to)
  } else if ($from.parent !== $to.parent && $from.depth === $to.depth && $from.depth > 0 && $from.sharedDepth(to) === $from.depth - 1 && atStart($from) && atStart($to)) tr.delete($from.before(), $to.before())
  else if ($from.parent !== $to.parent && $from.depth === $to.depth && $from.depth > 0 && $from.sharedDepth(to) === $from.depth - 1 && atEnd($from) && atEnd($to)) tr.delete($from.after(), $to.after())
  else tr.delete(from, to)
}

/** Make a change at the place found for it. */
export function applyEdit(tr: Transform, range: EditRange, insert: EditorEditRun[][]) {
  if (insert.every((line) => !line.length) && insert.length === 1) {
    remove(tr, range)
    return
  }
  const { schema } = tr.doc.type
  const comments = commentsAcross(tr.doc, range)
  const { from: at } = range
  if (range.from < range.to) tr.delete(range.from, range.to)
  const $at = tr.doc.resolve(at)
  const blocks = (lines: EditorEditRun[][]) => lines.map((line) => block(schema, line, comments))

  if (!$at.parent.isTextblock) {
    // In place of a scene break.
    tr.insert(at, blocks(insert.filter((line) => line.length)))
    return
  }
  if (insert.length === 1) {
    tr.insert(at, inline(schema, insert[0], comments))
    return
  }
  const [first, last] = [insert[0], insert.at(-1)!]
  const middle = insert.slice(1, -1)
  if (!first.length && atEnd($at)) tr.insert($at.after(), blocks(last.length ? [...middle, last] : middle.length ? middle : [last]))
  else if (!last.length && atStart($at)) tr.insert($at.before(), blocks([first, ...middle]))
  else {
    // In the middle of a paragraph: split it, and fill from the end so places stay put.
    tr.split(at)
    if (last.length) tr.insert(at + 2, inline(schema, last, comments))
    if (middle.length) tr.insert(at + 1, blocks(middle))
    if (first.length) tr.insert(at, inline(schema, first, comments))
  }
}

/**
 * A chapter with changes made, for one that isn't open in the editor.
 * @returns the new content, and which changes were made (the rest weren't found).
 */
export function withEdits(content: JSONContent, edits: readonly EditorEdit[]): { content: JSONContent; made: Id[] } {
  const doc = chapterDoc(content)
  if (!doc) return { content, made: [] }
  const blocks = textBlocks(doc, true)
  const found = placedInOrder(edits.flatMap((edit) => {
    const range = findEdit(blocks, edit)
    return range ? [{ id: edit.id, ...range }] : []
  }))
  const tr = new Transform(doc)
  const insertOf = new Map(edits.map((e) => [e.id, e.insert]))
  // Last first, so the places before it stay put.
  for (const p of [...found].reverse()) applyEdit(tr, p, insertOf.get(p.id)!)
  return { content: tr.doc.toJSON() as JSONContent, made: found.map((p) => p.id) }
}

/** Changes in the order they come in the text, without any that run into the one before. */
export function placedInOrder<T extends EditRange>(found: readonly T[]): T[] {
  let end = -1
  return [...found].sort((a, b) => a.from - b.from || a.to - b.to).filter((p) => {
    if (p.from < end) return false
    end = p.to
    return true
  })
}
