/**
 * Compare two versions of a chapter for the snapshot diff view.
 *
 * Paragraphs are matched first (so a moved or untouched paragraph stays
 * whole), then each edited paragraph is diffed word by word. Uses jsdiff's
 * Myers algorithm, which stays fast on chapter-sized text.
 */
import type { JSONContent } from '@tiptap/react'
import { diffArrays, diffWordsWithSpace } from 'diff'
import { countWords, docToText } from '@/lib/text/words'

/** A run of text within a paragraph. */
export interface DiffPart {
  kind: 'same' | 'added' | 'removed'
  text: string
}

/** One paragraph of the comparison. `changed` ones hold a word-level diff. */
export interface DiffParagraph {
  kind: 'same' | 'added' | 'removed' | 'changed'
  parts: DiffPart[]
}

/** The whole comparison, plus word totals. */
export interface Comparison {
  paragraphs: DiffParagraph[]
  addedWords: number
  removedWords: number
  /** True when nothing differs. */
  identical: boolean
}

/**
 * Share of an edited paragraph's text that must survive for it to be shown as
 * an edit (word-level marks); below this it's shown as replaced.
 */
const MIN_SHARED = 0.4

/** A document's non-empty paragraphs as plain text. */
export function paragraphsOf(doc: JSONContent): string[] {
  return docToText(doc)
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean)
}

/** Compare `before` (e.g. a snapshot) with `after` (e.g. the chapter now), paragraph by paragraph. */
export function compareParagraphs(before: string[], after: string[]): Comparison {
  const out: DiffParagraph[] = []
  let addedWords = 0
  let removedWords = 0
  const chunks = diffArrays(before, after)

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]
    if (!chunk.added && !chunk.removed) {
      for (const text of chunk.value) out.push({ kind: 'same', parts: [{ kind: 'same', text }] })
      continue
    }
    // A removal followed by an addition is (mostly) an edit: pair them up and diff words.
    const next = chunks[i + 1]
    const removed = chunk.removed ? chunk.value : []
    const added = chunk.removed && next?.added ? next.value : chunk.added ? chunk.value : []
    if (chunk.removed && next?.added) i++

    const pairs = Math.min(removed.length, added.length)
    for (let n = 0; n < pairs; n++) {
      const parts: DiffPart[] = diffWordsWithSpace(removed[n], added[n]).map((p) => ({
        kind: p.added ? 'added' : p.removed ? 'removed' : 'same',
        text: p.value,
      }))
      // A rewrite that shares little with the old paragraph reads better as
      // "this went, this came" than as an interleaved word-by-word mix.
      const kept = parts.filter((p) => p.kind === 'same').reduce((len, p) => len + p.text.trim().length, 0)
      if (kept < MIN_SHARED * Math.max(removed[n].length, added[n].length)) {
        removedWords += countWords(removed[n])
        addedWords += countWords(added[n])
        out.push({ kind: 'removed', parts: [{ kind: 'removed', text: removed[n] }] })
        out.push({ kind: 'added', parts: [{ kind: 'added', text: added[n] }] })
        continue
      }
      for (const p of parts) {
        if (p.kind === 'added') addedWords += countWords(p.text)
        if (p.kind === 'removed') removedWords += countWords(p.text)
      }
      out.push({ kind: 'changed', parts })
    }
    for (const text of removed.slice(pairs)) {
      removedWords += countWords(text)
      out.push({ kind: 'removed', parts: [{ kind: 'removed', text }] })
    }
    for (const text of added.slice(pairs)) {
      addedWords += countWords(text)
      out.push({ kind: 'added', parts: [{ kind: 'added', text }] })
    }
  }
  return { paragraphs: out, addedWords, removedWords, identical: out.every((p) => p.kind === 'same') }
}

/** Compare two chapter documents. */
export function compareDocs(before: JSONContent, after: JSONContent): Comparison {
  return compareParagraphs(paragraphsOf(before), paragraphsOf(after))
}

/** A stretch of the comparison to show, or a count of unchanged paragraphs hidden between changes. */
export type DiffRow = { paragraph: DiffParagraph } | { hidden: number }

/**
 * Collapse long runs of unchanged paragraphs, keeping `context` paragraphs
 * around each change so edits can be read in place.
 */
export function collapseUnchanged(paragraphs: DiffParagraph[], context = 1): DiffRow[] {
  const near = paragraphs.map(() => false)
  paragraphs.forEach((p, i) => {
    if (p.kind === 'same') return
    for (let j = Math.max(0, i - context); j <= Math.min(paragraphs.length - 1, i + context); j++) near[j] = true
  })
  const rows: DiffRow[] = []
  let hidden = 0
  paragraphs.forEach((p, i) => {
    if (near[i]) {
      if (hidden) rows.push({ hidden })
      hidden = 0
      rows.push({ paragraph: p })
    } else hidden++
  })
  if (hidden) rows.push({ hidden })
  return rows
}
