/**
 * Reading a manuscript written elsewhere (.txt, .md, .docx) into chapters.
 * Pure: bytes in, chapters out, so it's tested without a desktop.
 *
 * Chapters are found the way writers mark them:
 * - Word: paragraphs styled Heading 1 (or Title), else lines that read like a
 *   chapter heading;
 * - Markdown: the top level of headings used (# if any, else ##);
 * - plain text, and the fallbacks above: lines like "Chapter 3", "CHAPTER
 *   THREE: The Marsh", "Prologue", "Epilogue", "Part Two".
 * With none of those, the whole file is one chapter named after the file.
 * A "Part Two" with nothing written under it but chapters is a part, not a
 * chapter.
 * Italics and bold are kept; "***" and similar lines become scene breaks.
 */
import type { JSONContent } from '@tiptap/react'
import { strFromU8, unzipSync } from 'fflate'
import type { ChapterStatus } from '@/domain/types'
import { countWords } from '@/lib/text/words'

/** One chapter read from the file. The optional parts come from richer sources (a Scrivener binder). */
export interface ImportedChapter {
  title: string
  content: JSONContent
  wordCount: number
  synopsis?: string
  status?: ChapterStatus
  /** The name of the part it's in. */
  part?: string
  /** Keywords on the whole chapter (they become plot threads or links to entries). */
  keywords?: string[]
  /** One-line summaries of its scenes, by scene key (`opening`, else the break's id). */
  sceneSummaries?: Record<string, string>
  /** Keywords on single scenes, by scene key. */
  sceneKeywords?: Record<string, string[]>
  /** Notes kept beside the text; each becomes a canvas note linked to the chapter. */
  notes?: string[]
}

/** What was read: the chapters, and how they were found (for the preview). */
export interface ImportedManuscript {
  chapters: ImportedChapter[]
  /** How chapters were told apart, said plainly ("Heading 1 paragraphs"). */
  splitBy: string
  wordCount: number
}

/** A stretch of a paragraph's text with one styling. */
export type Run = { text: string; italic?: boolean; bold?: boolean }
/** A paragraph before it becomes content: plain or styled runs, or a scene break. */
type Block = { kind: 'para'; runs: Run[] } | { kind: 'break' } | { kind: 'heading'; text: string; level: number }

/** The file types the importer reads. */
export const IMPORT_EXTENSIONS = ['docx', 'md', 'markdown', 'txt'] as const

const CHAPTER_LINE = /^(?:(?:chapter|ch\.)\s+(?:\d+|[ivxlcdm]+|[a-z-]+)\b.*|prologue\b.*|epilogue\b.*|part\s+(?:\d+|[ivxlcdm]+|[a-z-]+)\b.*|interlude\b.*)$/i
/** A line that stands for a scene break: `***`, `###`, `---`, `~~~`, `§`, `⁂`. */
export const SCENE_BREAK_LINE = /^\s*(?:\*\s*){3,}$|^\s*(?:#\s*){3,}$|^\s*(?:-\s*){3,}$|^\s*(?:~\s*){3,}$|^\s*[§⁂]\s*$/

/** A heading that names a part: "Part Two", "ACT III: The Fall", "Book 1". */
const PART_LINE = /^(?:part|act|book)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i

/** Whether a short line reads like a chapter heading. */
const looksLikeChapter = (line: string) => line.length <= 80 && CHAPTER_LINE.test(line.trim())

/** A paragraph node from runs, with their bold and italic marks. */
export function paragraph(runs: Run[]): JSONContent {
  const content = runs
    .filter((r) => r.text)
    .map((r) => {
      const marks = [...(r.bold ? [{ type: 'bold' }] : []), ...(r.italic ? [{ type: 'italic' }] : [])]
      return { type: 'text', text: r.text, ...(marks.length ? { marks } : {}) }
    })
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' }
}

const plain = (runs: Run[]) => runs.map((r) => r.text).join('')

/**
 * Group blocks into chapters. `isStart` says which blocks open a chapter (and
 * give its title); blocks before the first one become an untitled opening
 * chapter if they hold any words.
 */
function toChapters(blocks: Block[], isStart: (b: Block) => string | null, fallbackTitle: string): ImportedChapter[] {
  const chapters: { title: string; blocks: Block[] }[] = []
  let current: { title: string; blocks: Block[] } | null = null
  for (const b of blocks) {
    const title = isStart(b)
    if (title !== null) {
      current = { title, blocks: [] }
      chapters.push(current)
      continue
    }
    if (!current) {
      current = { title: fallbackTitle, blocks: [] }
      chapters.push(current)
    }
    current.blocks.push(b)
  }
  return chapters
    .map(({ title, blocks: own }) => {
      // Trim scene breaks at either end: a break before the first paragraph means nothing.
      while (own[0]?.kind === 'break') own.shift()
      while (own.at(-1)?.kind === 'break') own.pop()
      const content: JSONContent[] = own.map((b) =>
        b.kind === 'break' ? { type: 'horizontalRule' } : b.kind === 'heading' ? paragraph([{ text: b.text, bold: true }]) : paragraph(b.runs),
      )
      const text = own.map((b) => (b.kind === 'para' ? plain(b.runs) : b.kind === 'heading' ? b.text : '')).join('\n')
      return { title, content: { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }, wordCount: countWords(text) }
    })
    // An untitled opening with nothing in it (a title page with only blank lines) is dropped.
    .filter((c, _i, all) => c.wordCount > 0 || all.length === 1 || c.title !== fallbackTitle)
}

/**
 * A title from a file name: no extension, spaces for dashes and underscores,
 * and capitals when the name had none ("the-salt-road.md" → "The Salt Road").
 */
export function titleFromFileName(fileName: string): string {
  const words = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!words) return 'Imported'
  return words === words.toLowerCase() ? words.replace(/(^|\s)(\p{L})/gu, (_, gap: string, ch: string) => gap + ch.toUpperCase()) : words
}
const titleOf = titleFromFileName

/** Split blocks on chapter-like lines, or keep them as one chapter. */
function byChapterLines(blocks: Block[], fileName: string, fallback: string): { chapters: ImportedChapter[]; splitBy: string } {
  const line = (b: Block) => (b.kind === 'para' && looksLikeChapter(plain(b.runs)) ? plain(b.runs).trim() : b.kind === 'heading' ? b.text : null)
  if (blocks.some((b) => line(b) !== null)) return { chapters: toChapters(blocks, line, 'Opening'), splitBy: 'lines like “Chapter 1”' }
  return { chapters: toChapters(blocks, () => null, titleOf(fileName)), splitBy: fallback }
}

/** Plain text: paragraphs are separated by blank lines, or by line breaks when the file has no blank lines. */
export function parseText(text: string, fileName: string): ImportedManuscript {
  const normal = text.replace(/\r\n?/g, '\n')
  const pieces = /\n\s*\n/.test(normal) ? normal.split(/\n\s*\n/) : normal.split('\n')
  const blocks: Block[] = pieces
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .map((p) => (SCENE_BREAK_LINE.test(p) ? { kind: 'break' } : { kind: 'para', runs: [{ text: p }] }))
  return finish(byChapterLines(blocks, fileName, 'one chapter: no chapter headings found'))
}

/** Inline Markdown: *italic*, _italic_, **bold**, __bold__ (and both). */
function markdownRuns(text: string): Run[] {
  const runs: Run[] = []
  const re = /(\*\*\*|___)(.+?)\1|(\*\*|__)(.+?)\3|(\*|_)(.+?)\5/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index) })
    if (m[1]) runs.push({ text: m[2], bold: true, italic: true })
    else if (m[3]) runs.push({ text: m[4], bold: true })
    else runs.push({ text: m[6], italic: true })
    last = m.index + m[0].length
  }
  if (last < text.length) runs.push({ text: text.slice(last) })
  return runs
}

/** Markdown: chapters at the top heading level used, or the next one down when the top one names parts. */
export function parseMarkdown(text: string, fileName: string): ImportedManuscript {
  const normal = text.replace(/\r\n?/g, '\n')
  const blocks: Block[] = []
  for (const chunk of normal.split(/\n\s*\n/)) {
    const lines = chunk.split('\n')
    // A heading line may sit directly on top of its first paragraph.
    for (const [i, raw] of lines.entries()) {
      const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(raw.trim())
      if (h) {
        blocks.push({ kind: 'heading', text: plain(markdownRuns(h[2])), level: h[1].length })
        continue
      }
      if (SCENE_BREAK_LINE.test(raw)) {
        blocks.push({ kind: 'break' })
        continue
      }
      const rest = lines.slice(i).join(' ').trim()
      if (rest) blocks.push({ kind: 'para', runs: markdownRuns(rest) })
      break
    }
  }
  const levels = blocks.filter((b): b is Extract<Block, { kind: 'heading' }> => b.kind === 'heading').map((b) => b.level)
  if (levels.length) {
    const top = Math.min(...levels)
    const below = Math.min(...levels.filter((l) => l > top))
    const over = blocks.flatMap((b) => (b.kind === 'heading' && b.level === top ? [b.text] : []))
    // The book's title may be up there with its parts.
    const parted = Number.isFinite(below) && over.some((t) => PART_LINE.test(t)) && over.filter((t) => !PART_LINE.test(t)).length <= 1
    const deepest = parted ? below : top
    return finish({
      chapters: toChapters(blocks, (b) => (b.kind === 'heading' && b.level <= deepest ? b.text : null), 'Opening'),
      splitBy: `${'#'.repeat(deepest)} headings`,
    })
  }
  return finish(byChapterLines(blocks, fileName, 'one chapter: no headings found'))
}

const decodeXml = (s: string) =>
  s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e: string) => {
    const named: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }
    if (named[e.toLowerCase()]) return named[e.toLowerCase()]
    return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
  })

/** A run's styling: on unless the property says val="0" / "false". */
const hasProp = (rPr: string, tag: 'i' | 'b') => {
  const m = new RegExp(`<w:${tag}(?:\\s+w:val="([^"]*)")?\\s*/>`).exec(rPr)
  return !!m && m[1] !== '0' && m[1] !== 'false'
}

/** Word (.docx): paragraphs, their styles, and italic / bold runs, from word/document.xml. */
export function parseDocx(bytes: Uint8Array, fileName: string): ImportedManuscript {
  let xml: string
  try {
    const files = unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' })
    if (!files['word/document.xml']) throw new Error('missing')
    xml = strFromU8(files['word/document.xml'])
  } catch {
    throw new Error(`“${fileName}” isn't a Word document Inkwell can read.`)
  }
  const body = /<w:body>([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml
  const blocks: Block[] = []
  let headingStyled = false
  for (const p of body.match(/<w:p[\s>][\s\S]*?<\/w:p>|<w:p\s*\/>/g) ?? []) {
    const style = /<w:pStyle\s+w:val="([^"]+)"/.exec(p)?.[1] ?? ''
    const runs: Run[] = []
    for (const r of p.match(/<w:r[\s>][\s\S]*?<\/w:r>/g) ?? []) {
      const rPr = /<w:rPr>([\s\S]*?)<\/w:rPr>/.exec(r)?.[1] ?? ''
      let text = ''
      for (const piece of r.match(/<w:t(?:\s[^>]*)?>[\s\S]*?<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>/g) ?? []) {
        text += piece.startsWith('<w:t') && !piece.startsWith('<w:tab') ? decodeXml(piece.replace(/<w:t(?:\s[^>]*)?>|<\/w:t>/g, '')) : ' '
      }
      if (text) runs.push({ text, italic: hasProp(rPr, 'i'), bold: hasProp(rPr, 'b') })
    }
    const words = plain(runs).trim()
    if (/^(Heading1|Title)$/i.test(style.replace(/\s+/g, ''))) {
      if (words) {
        blocks.push({ kind: 'heading', text: words, level: 1 })
        headingStyled = true
      }
      continue
    }
    if (!words) continue
    blocks.push(SCENE_BREAK_LINE.test(words) ? { kind: 'break' } : { kind: 'para', runs })
  }
  if (headingStyled) return finish({ chapters: toChapters(blocks, (b) => (b.kind === 'heading' ? b.text : null), 'Opening'), splitBy: 'Heading 1 paragraphs' })
  return finish(byChapterLines(blocks, fileName, 'one chapter: no headings found'))
}

/** Read any supported file by its extension. Throws with a plain message for anything else. */
export function parseManuscript(bytes: Uint8Array, fileName: string): ImportedManuscript {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'docx') return parseDocx(bytes, fileName)
  const text = new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, '')
  if (ext === 'md' || ext === 'markdown') return parseMarkdown(text, fileName)
  if (ext === 'txt') return parseText(text, fileName)
  throw new Error(`Inkwell can import Word (.docx), Markdown (.md) and plain text (.txt) files, not .${ext || '?'} files.`)
}

/** Part headings with nothing under them become the part of the chapters that follow. */
function foldParts(all: ImportedChapter[]): ImportedChapter[] {
  let part: string | undefined
  return all.flatMap((c, i) => {
    if (c.wordCount === 0 && i < all.length - 1 && PART_LINE.test(c.title)) {
      part = c.title
      return []
    }
    return [part ? { ...c, part } : c]
  })
}

function finish({ chapters: all, splitBy }: { chapters: ImportedChapter[]; splitBy: string }): ImportedManuscript {
  const chapters = foldParts(all)
  return { chapters, splitBy, wordCount: chapters.reduce((sum, c) => sum + c.wordCount, 0) }
}
