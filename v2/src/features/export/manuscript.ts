/**
 * The format-neutral manuscript every exporter writes from.
 *
 * TipTap JSON is converted once into a small, explicit block/inline model, so
 * each writer (Markdown, text, DOCX, EPUB) only handles a handful of cases and
 * none of them has to know TipTap's node names.
 */
import type { JSONContent } from '@tiptap/react'
import type { Id, Project } from '@/domain/types'

/** A run of text with formatting, or a line break inside a paragraph. */
export type Inline =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; code?: boolean }
  | { kind: 'break' }

/** A block-level element of a chapter. */
export type Block =
  | { kind: 'paragraph'; inlines: Inline[] }
  | { kind: 'heading'; level: number; inlines: Inline[] }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; items: Block[][] }
  | { kind: 'code'; text: string }
  /** Scene break (a horizontal rule in the editor). */
  | { kind: 'sceneBreak' }

/** One exported chapter. */
export interface ManuscriptChapter {
  title: string
  blocks: Block[]
}

/** Everything an exporter needs. */
export interface Manuscript {
  title: string
  author: string
  /** Show chapter titles as headings. */
  includeTitles: boolean
  chapters: ManuscriptChapter[]
  /** Words in the included chapters (from the chapters' own counts). */
  wordCount: number
}

/** Export choices from the dialog. */
export interface ManuscriptOptions {
  /** Chapters to include, in manuscript order. Defaults to all. */
  chapterIds?: Id[]
  includeTitles?: boolean
}

function inlinesOf(node: JSONContent): Inline[] {
  const out: Inline[] = []
  for (const child of node.content ?? []) {
    if (child.type === 'hardBreak') {
      out.push({ kind: 'break' })
    } else if (child.type === 'text' && child.text) {
      const marks = new Set((child.marks ?? []).map((m) => m.type))
      out.push({
        kind: 'text',
        text: child.text,
        ...(marks.has('bold') && { bold: true }),
        ...(marks.has('italic') && { italic: true }),
        ...(marks.has('underline') && { underline: true }),
        ...(marks.has('strike') && { strike: true }),
        ...(marks.has('code') && { code: true }),
      })
    }
  }
  return out
}

/** Plain text of a node and its children. */
function textOf(node: JSONContent): string {
  if (node.type === 'text') return node.text ?? ''
  return (node.content ?? []).map(textOf).join('')
}

/** Convert TipTap block nodes. Unknown node types keep their text as a paragraph. */
export function blocksOf(nodes: JSONContent[] = []): Block[] {
  const out: Block[] = []
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
        out.push({ kind: 'paragraph', inlines: inlinesOf(node) })
        break
      case 'heading':
        out.push({ kind: 'heading', level: Number(node.attrs?.level ?? 2), inlines: inlinesOf(node) })
        break
      case 'blockquote':
        out.push({ kind: 'quote', blocks: blocksOf(node.content) })
        break
      case 'bulletList':
      case 'orderedList':
        out.push({
          kind: 'list',
          ordered: node.type === 'orderedList',
          items: (node.content ?? []).map((item) => blocksOf(item.content)),
        })
        break
      case 'codeBlock':
        out.push({ kind: 'code', text: textOf(node) })
        break
      case 'horizontalRule':
        out.push({ kind: 'sceneBreak' })
        break
      default: {
        const text = textOf(node)
        if (text) out.push({ kind: 'paragraph', inlines: [{ kind: 'text', text }] })
      }
    }
  }
  // Trailing empty paragraphs are editor leftovers, not content.
  while (out.length) {
    const last = out[out.length - 1]
    if (last.kind === 'paragraph' && last.inlines.length === 0) out.pop()
    else break
  }
  return out
}

/** Build the manuscript for export from a project. */
export function buildManuscript(project: Project, options: ManuscriptOptions = {}): Manuscript {
  const wanted = options.chapterIds ? new Set(options.chapterIds) : null
  const ids = project.chapterOrder.filter((id) => (wanted ? wanted.has(id) : true) && project.chapters[id])
  return {
    title: project.title,
    author: project.author,
    includeTitles: options.includeTitles ?? true,
    chapters: ids.map((id) => ({ title: project.chapters[id].title, blocks: blocksOf(project.chapters[id].content.content) })),
    wordCount: ids.reduce((n, id) => n + project.chapters[id].wordCount, 0),
  }
}

/** Plain text of inlines (breaks become newlines). */
export function inlineText(inlines: Inline[]): string {
  return inlines.map((i) => (i.kind === 'break' ? '\n' : i.text)).join('')
}

/** The file an exporter produced. */
export interface ExportFile {
  /** Suggested file name, e.g. `The Ember Lantern.docx`. */
  fileName: string
  mime: string
  data: Uint8Array | string
  /** Things the writer should know about the result (e.g. characters a format can't show). */
  warnings?: string[]
}
