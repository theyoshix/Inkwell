/**
 * Notes (footnotes and endnotes) in chapter content, without an editor.
 * A note is an inline `footnote` node carrying its own text; its number is
 * its place in the chapter, so numbers restart in every chapter. Where notes
 * go in the finished book (the foot of the page, the end of each chapter or
 * of the book) is chosen at export, not here.
 */
import type { JSONContent } from '@tiptap/react'

/** The note node's name in the manuscript schema. */
export const NOTE = 'footnote'

/** One note in a chapter. */
export interface ChapterNote {
  id: string
  text: string
  /** Its number in the chapter, from 1. */
  n: number
}

/** Every note in a chapter's content, numbered in reading order. */
export function notesOf(content: JSONContent | undefined): ChapterNote[] {
  const out: ChapterNote[] = []
  const walk = (node: JSONContent) => {
    if (node.type === NOTE) out.push({ id: String(node.attrs?.id ?? ''), text: String(node.attrs?.text ?? ''), n: out.length + 1 })
    node.content?.forEach(walk)
  }
  if (content) walk(content)
  return out
}

/** A note's text tidied for keeping: one line, single spaces, trimmed. */
export const cleanNoteText = (text: string) => text.replace(/\s+/g, ' ').trim()

/** The note's tooltip in the prose: its number and text, cut short when long. */
export function noteTip(n: number, text: string, max = 280): string {
  if (!text) return `Note ${n} (empty)`
  return `${n}. ${text.length > max ? `${text.slice(0, max - 1)}…` : text}`
}
