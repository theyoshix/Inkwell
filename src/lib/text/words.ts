import type { JSONContent } from '@tiptap/react'

/** Count words the way writers expect: contractions and hyphenated words count once. */
export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}'’-]+/gu)
  return matches ? matches.length : 0
}

// Whole documents already flattened: a chapter's content object is replaced on
// every edit and never changed in place, so its text can be remembered.
const flattened = new WeakMap<JSONContent, string>()

/** Flatten a TipTap document to plain text, one paragraph per line. */
export function docToText(doc: JSONContent | undefined): string {
  if (!doc) return ''
  if (doc.type === 'text') return doc.text ?? ''
  if (doc.type === 'doc') {
    const known = flattened.get(doc)
    if (known !== undefined) return known
    const text = (doc.content ?? []).map(docToText).join('')
    flattened.set(doc, text)
    return text
  }
  const inner = (doc.content ?? []).map(docToText)
  // Inline nodes (a line break, a note marker) don't end a line; a note's own text isn't the prose's.
  const isBlock = doc.type !== undefined && doc.type !== 'text' && doc.type !== 'hardBreak' && doc.type !== 'footnote'
  return isBlock ? inner.join('') + '\n' : inner.join('')
}

/** Build a TipTap document from plain text; blank lines separate paragraphs. */
export function textToDoc(text: string): JSONContent {
  return {
    type: 'doc',
    content: text
      .split(/\n{2,}/)
      .map((para) => para.trim())
      .filter(Boolean)
      .map((para) => ({ type: 'paragraph', content: [{ type: 'text', text: para }] })),
  }
}

/** Rough token estimate (~4 chars/token for English). Good enough for budgeting. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}
