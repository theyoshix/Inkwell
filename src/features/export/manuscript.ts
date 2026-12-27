/**
 * The format-neutral manuscript every exporter writes from.
 *
 * TipTap JSON is converted once into a small, explicit block/inline model, so
 * each writer (Markdown, text, DOCX, EPUB) only handles a handful of cases and
 * none of them has to know TipTap's node names.
 */
import type { JSONContent } from '@tiptap/react'
import { PAGE_BREAK, PICTURE, picturesOf, readPicture, type PictureInfo } from '@/domain/pictures'
import type { Id, Project } from '@/domain/types'
import { matterOf, type Matter } from '@/features/bookDetails/bookDetails'
import { bookSections, partName } from '@/features/parts/parts'
import { isCounted } from './design/bookDesign'

/** A run of text with formatting, a line break inside a paragraph, or a note's marker. */
export type Inline =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; code?: boolean }
  | { kind: 'break' }
  /** A note's marker: `n` is its number in the chapter, its text `ManuscriptChapter.notes[n - 1]`. */
  | { kind: 'note'; n: number }

/** A block-level element of a chapter. */
export type Block =
  | { kind: 'paragraph'; inlines: Inline[] }
  | { kind: 'heading'; level: number; inlines: Inline[] }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; items: Block[][] }
  | { kind: 'code'; text: string }
  /** Scene break (a horizontal rule in the editor). */
  | { kind: 'sceneBreak' }
  | PictureBlock
  /** What follows starts at the top of a page. */
  | { kind: 'pageBreak' }

/** A picture among the paragraphs. */
export type PictureBlock = { kind: 'picture' } & PictureInfo

/** One exported chapter. */
export interface ManuscriptChapter {
  /** The chapter's id in the project (to find it again, e.g. from a reader's comments). */
  id?: Id
  title: string
  /** Which chapter of the book it is, from 1 (a prologue and the like aren't counted). */
  number?: number
  /** The part that begins with this chapter: its name goes on a page of its own before it, when titles are shown. */
  startsPart?: string
  blocks: Block[]
  /** The chapter's notes in order: note `n` is `notes[n - 1]`. */
  notes: string[]
  /** Back matter after the story (the codex appendix): always under its title, whatever `includeTitles` says. */
  backMatter?: boolean
}

/**
 * Where notes go: `foot` at the foot of the page they're on (Word and PDF;
 * pop-up notes in EPUB; under the chapter in Markdown and text), `chapter`
 * after each chapter, `book` together at the end of the book.
 */
export type NotePlacement = 'foot' | 'chapter' | 'book'

/** Everything an exporter needs. */
export interface Manuscript {
  title: string
  author: string
  /** Show part and chapter titles as headings. */
  includeTitles: boolean
  chapters: ManuscriptChapter[]
  /** The book's own details and pages, for a finished book. */
  matter?: Matter
  /** Words in the included chapters (from the chapters' own counts). */
  wordCount: number
  /** Where the notes go. */
  notes: NotePlacement
  /** The pictures' data (data URLs), by id. */
  images?: Record<Id, string>
}

/** Export choices from the dialog. */
export interface ManuscriptOptions {
  /** Chapters to include, in manuscript order. Defaults to all. */
  chapterIds?: Id[]
  includeTitles?: boolean
  /** Where notes go; at the foot of the page unless chosen. */
  notes?: NotePlacement
  /** Bring the book's details and its pages before and after the story; not unless asked. */
  matter?: boolean
}

function inlinesOf(node: JSONContent, notes: string[]): Inline[] {
  const out: Inline[] = []
  for (const child of node.content ?? []) {
    if (child.type === 'hardBreak') {
      out.push({ kind: 'break' })
    } else if (child.type === 'footnote') {
      // An empty note has nothing to say, so it gets no number either.
      const text = String(child.attrs?.text ?? '').trim()
      if (text) out.push({ kind: 'note', n: notes.push(text) })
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

/**
 * Convert TipTap block nodes. Unknown node types keep their text as a
 * paragraph. Notes found on the way are added to `notes` (in reading order),
 * and their markers numbered to match.
 */
export function blocksOf(nodes: JSONContent[] = [], notes: string[] = []): Block[] {
  const out: Block[] = []
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
        out.push({ kind: 'paragraph', inlines: inlinesOf(node, notes) })
        break
      case 'heading':
        out.push({ kind: 'heading', level: Number(node.attrs?.level ?? 2), inlines: inlinesOf(node, notes) })
        break
      case 'blockquote':
        out.push({ kind: 'quote', blocks: blocksOf(node.content, notes) })
        break
      case 'bulletList':
      case 'orderedList':
        out.push({
          kind: 'list',
          ordered: node.type === 'orderedList',
          items: (node.content ?? []).map((item) => blocksOf(item.content, notes)),
        })
        break
      case 'codeBlock':
        out.push({ kind: 'code', text: textOf(node) })
        break
      case 'horizontalRule':
        out.push({ kind: 'sceneBreak' })
        break
      case PICTURE:
        out.push({ kind: 'picture', ...readPicture(node.attrs) })
        break
      case PAGE_BREAK:
        out.push({ kind: 'pageBreak' })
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
  // Each part begins with the first of its chapters that's going out.
  const starts = new Map(
    bookSections(project).flatMap(({ part, chapterIds }) => {
      const first = part && ids.find((id) => chapterIds.includes(id))
      return first ? [[first, partName(part)] as const] : []
    }),
  )
  // Numbered through the whole book, so chapters sent on their own keep their numbers.
  const numbers = new Map(project.chapterOrder.filter((id) => project.chapters[id] && isCounted(project.chapters[id].title)).map((id, n) => [id, n + 1]))
  const images = picturesOf(project.images)
  const matter = options.matter ? matterOf(project) : undefined
  return {
    title: project.title,
    author: project.author,
    includeTitles: options.includeTitles ?? true,
    chapters: ids.map((id) => {
      const notes: string[] = []
      return { id, title: project.chapters[id].title, ...(numbers.has(id) && { number: numbers.get(id) }), ...(starts.has(id) && { startsPart: starts.get(id) }), blocks: blocksOf(project.chapters[id].content.content, notes), notes }
    }),
    wordCount: ids.reduce((n, id) => n + project.chapters[id].wordCount, 0),
    notes: options.notes ?? 'foot',
    ...(Object.keys(images).length && { images }),
    ...(matter && { matter }),
  }
}

/** The bookmark a chapter's title carries in a readers' copy (writers/docx.ts), from its id: `iw_<id>`. */
export const chapterBookmark = (id: string) => `iw_${id.replace(/[^A-Za-z0-9_]/g, '_')}`.slice(0, 40)

/** Plain text of inlines (breaks become newlines, notes their number in brackets: "[2]"). */
export function inlineText(inlines: Inline[]): string {
  return inlines.map((i) => (i.kind === 'break' ? '\n' : i.kind === 'note' ? `[${i.n}]` : i.text)).join('')
}

/** Every picture in the chapters, in order. */
export function picturesIn(m: Pick<Manuscript, 'chapters'>): PictureBlock[] {
  const among = (blocks: Block[]): PictureBlock[] =>
    blocks.flatMap((b) => (b.kind === 'picture' ? [b] : b.kind === 'quote' ? among(b.blocks) : b.kind === 'list' ? b.items.flatMap(among) : []))
  return m.chapters.flatMap((c) => among(c.blocks))
}

/** How many of a chapter's first blocks are full-page pictures: they go before its title, so a map can face it. */
export function platesBefore(blocks: Block[]): number {
  const n = blocks.findIndex((b) => b.kind !== 'picture' || b.size !== 'page')
  return n < 0 ? blocks.length : n
}

/** The manuscript without its pictures and new pages: words only, as an agent or an editor wants it. */
export function wordsOnly(m: Manuscript): Manuscript {
  const plain = (blocks: Block[]): Block[] =>
    blocks.flatMap((b): Block[] => {
      if (b.kind === 'picture' || b.kind === 'pageBreak') return []
      if (b.kind === 'quote') return [{ ...b, blocks: plain(b.blocks) }]
      return [b.kind === 'list' ? { ...b, items: b.items.map(plain) } : b]
    })
  return { ...m, chapters: m.chapters.map((c) => ({ ...c, blocks: plain(c.blocks) })) }
}

/** What to say about pictures a file leaves out, as its warnings. */
export function leftOutPictures(m: Manuscript, why: string): string[] {
  const n = picturesIn(m).length
  return n ? [`The ${n === 1 ? 'picture isn’t' : `${n} pictures aren’t`} in it: ${why}`] : []
}

/** What to say about pictures whose files are gone, as warnings. */
export function missingPictures(m: Manuscript): string[] {
  const gone = [...new Set(picturesIn(m).filter((p) => !m.images?.[p.image]).map((p) => p.name || 'a picture'))]
  return gone.length ? [`These pictures are missing, so their places are empty: ${gone.join(', ')}. Remove them in Layout and add them again.`] : []
}

/** Whether any chapter has a note. */
export const hasNotes = (m: Manuscript) => m.chapters.some((c) => c.notes.length > 0)

/**
 * For notes numbered through the whole book (at the foot of the page in Word
 * and PDF, as Word numbers them): how many notes come before each chapter.
 * Chapter `c`'s note `n` is number `before[c] + n`.
 */
export function notesBefore(m: Manuscript): number[] {
  let total = 0
  return m.chapters.map((c) => {
    const before = total
    total += c.notes.length
    return before
  })
}

/** Plain text as blocks: a blank line starts a paragraph, and other line ends are kept. */
export const textBlocks = (text: string): Extract<Block, { kind: 'paragraph' }>[] =>
  text.split(/\n\s*\n/).filter((p) => p.trim()).map((p) => ({
    kind: 'paragraph', inlines: p.trim().split('\n').flatMap((line, i): Inline[] => [...(i ? [{ kind: 'break' } as const] : []), { kind: 'text', text: line.trim() }]),
  }))

/** The file an exporter produced. */
export interface ExportFile {
  /** Suggested file name, e.g. `The Ember Lantern.docx`. */
  fileName: string
  mime: string
  data: Uint8Array | string
  /** A sentence on what was made, worth knowing even when all went well (how many pages). */
  summary?: string
  /** Things the writer should know about the result (e.g. characters a format can't show). */
  warnings?: string[]
}
