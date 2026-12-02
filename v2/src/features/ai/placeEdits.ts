import type { Editor } from '@tiptap/react'
import { locateQuote } from '@/features/proofread/proofread'
import { proofIssues, type ProofIssue } from '@/features/proofread/proofreadExtension'
import type { ProposedEdit } from './edits'

const LEAF = '￼'

/** A proposed edit with the id it's tracked by in the chat and in the editor. */
export type TrackedEdit = ProposedEdit & { id: string }

/**
 * Mark proposed edits in the open chapter, each where its quote is found
 * (inside one paragraph, on text no other mark covers). Paragraphs inside
 * `near` (the selection they were asked about) are searched first.
 * @returns the ids of edits whose quote isn't in the text.
 */
export function placeEdits(editor: Editor, edits: TrackedEdit[], near?: { from: number; to: number }): string[] {
  const doc = editor.state.doc
  const blocks: { start: number; text: string; inside: boolean }[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    const inside = !!near && pos < near.to && pos + node.nodeSize > near.from
    blocks.push({ start: pos + 1, text: node.textBetween(0, node.content.size, undefined, LEAF), inside })
    return false
  })
  blocks.sort((a, b) => Number(b.inside) - Number(a.inside))

  const taken = proofIssues(editor.state).map((i) => ({ from: i.from, to: i.to }))
  const placed: ProofIssue[] = []
  const missing: string[] = []
  for (const edit of edits) {
    // A quote the model copied across a line break reads with a newline; the text has a leaf there.
    const quote = edit.quote.replace(/\n/g, LEAF)
    let at: { from: number; to: number } | null = null
    for (const block of blocks) {
      const local = taken.filter((t) => t.from >= block.start && t.to <= block.start + block.text.length).map((t) => ({ from: t.from - block.start, to: t.to - block.start }))
      const found = locateQuote(block.text, quote, local)
      if (found) {
        at = { from: block.start + found.from, to: block.start + found.to }
        break
      }
    }
    if (!at) {
      missing.push(edit.id)
      continue
    }
    taken.push(at)
    placed.push({
      id: edit.id,
      from: at.from,
      to: at.to,
      quote: doc.textBetween(at.from, at.to, undefined, LEAF),
      replacement: edit.replacement,
      message: edit.note || 'Suggested edit',
      kind: 'style',
      source: 'chat',
    })
  }
  if (placed.length) editor.commands.addProofIssues(placed)
  return missing
}
