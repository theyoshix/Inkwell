import type { JSONContent } from '@tiptap/react'

/** Count words the way writers expect: contractions and hyphenated words count once. */
export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}'’-]+/gu)
  return matches ? matches.length : 0
}

/** Flatten a TipTap document to plain text, one paragraph per line. */
export function docToText(doc: JSONContent | undefined): string {
  if (!doc) return ''
  if (doc.type === 'text') return doc.text ?? ''
  const inner = (doc.content ?? []).map(docToText)
  const isBlock = doc.type !== undefined && doc.type !== 'text' && doc.type !== 'hardBreak'
  return isBlock && doc.type !== 'doc' ? inner.join('') + '\n' : inner.join('')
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
