/**
 * Page layout for PDF export, with no PDF library in sight: paragraphs of
 * styled runs go in, positioned pieces of text come out. The PDF writer
 * (pdf.ts) only draws what this returns, so line breaking and pagination are
 * unit-tested here with a fake text measurer.
 *
 * Units are PDF points (1/72 inch), measured from the top-left of the page.
 *
 * Footnotes: a run can carry a note (`footnote`), set at the foot of the page
 * its line lands on, under a short rule. A line moves to the next page when
 * its notes wouldn't fit under it.
 */
import { notesBefore, type Block, type Inline, type Manuscript } from '../manuscript'
import { approximateWords, type DocxOptions } from '../options'

/** Text style of a run. */
export interface RunStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  /** Monospace (code). */
  mono?: boolean
  /** Superscript: smaller and raised (a note's number). */
  sup?: boolean
}

/** A piece of text in one style. `'\n'` alone is a forced line break. */
export interface LayoutRun extends RunStyle {
  text: string
  /** A footnote this run marks, set at the foot of the page the run lands on. */
  footnote?: LayoutParagraph
}

/** A paragraph to lay out. */
export interface LayoutParagraph {
  runs: LayoutRun[]
  size: number
  align: 'left' | 'center' | 'right'
  /** Multiple of the font's normal line height (1, 1.5, 2). */
  lineSpacing: number
  firstIndent?: number
  leftIndent?: number
  rightIndent?: number
  /** Space above, skipped at the top of a page. */
  spaceBefore?: number
  spaceAfter?: number
  pageBreakBefore?: boolean
  /** Don't leave this alone at the bottom of a page (headings). */
  keepWithNext?: boolean
  /** Start no higher than this distance from the top of the page (title page, chapter openings). */
  minTop?: number
  /** Stretch the spaces so lines reach the right margin, all but a paragraph's last. Lines may also break after a dash. */
  justify?: boolean
  /** Never leave one line of it alone at the foot or the top of a page. */
  keepLines?: boolean
  /** With `pageBreakBefore`: start on a right-hand page, leaving the one before it blank if need be. */
  onRight?: boolean
  /** The page it's on is an opening (a title, a part, a chapter): `openings` in the result. */
  opens?: 'title' | 'chapter'
  /** List marker drawn in the left indent on the first line ("•", "3."). */
  marker?: string
}

/** One positioned piece of text, ready to draw. */
export interface PlacedText extends RunStyle {
  /** 0-based page index. */
  page: number
  x: number
  /** Baseline, from the top of the page. */
  baseline: number
  text: string
  size: number
  width: number
  /** Added to every space, to stretch a justified line. */
  spacing?: number
}

/** A horizontal line to draw (the rule above a page's footnotes). */
export interface PlacedRule {
  page: number
  x: number
  /** From the top of the page. */
  y: number
  width: number
}

/** Page size and margins. */
export interface PageGeometry {
  width: number
  height: number
  /** All four margins, unless `book` gives them one by one. */
  margin: number
  /** A bound book's margins: the inside one is on the left of right-hand pages (the first, third…) and on the right of the others. */
  book?: { top: number; bottom: number; inside: number; outside: number }
}

/** Measures text width in points for a style and size (the PDF fonts' metrics in production). */
export type Measure = (text: string, style: RunStyle, size: number) => number

/** Normal line height as a multiple of the font size, before line spacing. */
export const LINE_HEIGHT = 1.15
/** A superscript's size, as a share of its paragraph's. */
export const SUP_SCALE = 0.6
/** Room for the rule above a page's footnotes. */
const NOTE_RULE_SPACE = 14
/** The most a space is stretched to justify a line, as a share of the type size. */
const STRETCH_MAX = 0.9
/** Space between footnotes. */
const NOTE_GAP = 2

const spacesIn = (text: string) => text.split(' ').length - 1

/** The size a run is set at in a paragraph of `size`. */
const runSize = (size: number, r: RunStyle) => (r.sup ? size * SUP_SCALE : size)

interface Segment extends LayoutRun {
  width: number
}

/** A line of a paragraph. `ends` when the paragraph or a forced break ends it, so it's never stretched. */
interface Line {
  segments: Segment[]
  ends: boolean
}

const sameStyle = (a: RunStyle, b: RunStyle) =>
  !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.underline === !!b.underline && !!a.strike === !!b.strike && !!a.mono === !!b.mono && !!a.sup === !!b.sup

/** Spaces a line can break at (not the ones that hold words together). */
const SPACES = /([^\S\u00a0\u202f]+)/
/** Just after a dash or hyphen between words, where a book's lines may break too. */
const AFTER_DASH = /(?<=[^\s—–-][—–-])(?=[\p{L}\p{N}“"‘'])/u

/** Split a paragraph into lines that fit `width` (first line `firstWidth`). A word in several styles ("*tide*,") stays together. */
function breakLines(p: LayoutParagraph, firstWidth: number, width: number, measure: Measure): Line[] {
  const lines: Line[] = [{ segments: [], ends: false }]
  let used = 0
  const avail = () => (lines.length === 1 ? firstWidth : width)
  const m = (t: string, r: RunStyle) => measure(t, r, runSize(p.size, r))
  const push = (seg: Segment) => {
    const line = lines[lines.length - 1].segments
    const last = line[line.length - 1]
    // A note's marker stays a segment of its own, so its line knows it has the note.
    if (last && sameStyle(last, seg) && !last.footnote && !seg.footnote) {
      last.text += seg.text
      last.width += seg.width
    } else line.push({ ...seg })
    used += seg.width
  }
  const newLine = (ends = false) => {
    const line = lines[lines.length - 1]
    line.ends = ends
    trimEnd(line.segments, measure, p.size)
    lines.push({ segments: [], ends: false })
    used = 0
  }

  let word: Segment[] = []
  const endWord = () => {
    if (!word.length) return
    const whole = word.reduce((n, s) => n + s.width, 0)
    if (lines[lines.length - 1].segments.length && used + whole > avail()) newLine()
    for (const piece of word) {
      let { text: rest, width: w } = piece
      // A word longer than a whole line: break it by characters.
      while (whole > avail() && used + w > avail() && rest.length > 1) {
        let n = rest.length - 1
        while (n > 1 && used + m(rest.slice(0, n), piece) > avail()) n--
        const part = rest.slice(0, n)
        push({ ...piece, text: part, width: m(part, piece) })
        newLine()
        rest = rest.slice(n)
        w = m(rest, piece)
      }
      push({ ...piece, text: rest, width: w })
    }
    word = []
  }

  for (const run of p.runs) {
    if (run.text === '\n') {
      endWord()
      newLine(true)
      continue
    }
    run.text.split(SPACES).forEach((token, i) => {
      if (!token) return
      if (i % 2) {
        endWord()
        if (lines[lines.length - 1].segments.length) push({ ...run, footnote: undefined, text: ' ', width: m(' ', run) })
        return
      }
      const pieces = p.justify ? token.split(AFTER_DASH) : [token]
      pieces.forEach((text, n) => {
        if (n) endWord()
        word.push({ ...run, text, width: m(text, run) })
      })
    })
  }
  endWord()
  const last = lines[lines.length - 1]
  last.ends = true
  trimEnd(last.segments, measure, p.size)
  return lines
}

/** Drop trailing spaces from a line. */
function trimEnd(line: Segment[], measure: Measure, size: number) {
  while (line.length) {
    const last = line[line.length - 1]
    const trimmed = last.text.replace(/\s+$/, '')
    if (trimmed === last.text) return
    if (trimmed) {
      last.text = trimmed
      last.width = measure(trimmed, last, runSize(size, last))
      return
    }
    line.pop()
  }
}

/**
 * Lay paragraphs out on pages.
 * @returns every piece of text with its page and position, the rules to draw
 * (above footnotes), the page count, and which pages are openings.
 */
export function layoutParagraphs(
  paragraphs: LayoutParagraph[],
  page: PageGeometry,
  measure: Measure,
): { items: PlacedText[]; rules: PlacedRule[]; pageCount: number; openings: Map<number, 'title' | 'chapter'> } {
  const items: PlacedText[] = []
  const rules: PlacedRule[] = []
  const openings = new Map<number, 'title' | 'chapter'>()
  const { book } = page
  const top = book?.top ?? page.margin
  const bottom = page.height - (book?.bottom ?? page.margin)
  const contentWidth = page.width - (book ? book.inside + book.outside : page.margin * 2)
  let pageIndex = 0
  /** Where this page's text begins from the left. */
  const edge = () => (book ? (pageIndex % 2 ? book.outside : book.inside) : page.margin)
  let y = top
  let pageHasContent = false
  // This page's footnotes, and the height they take at its foot (rule included).
  let pageNotes: LayoutParagraph[] = []
  let notesHeight = 0

  /** Place one line of `p`, `indent` from the margin, with its baseline at `baseline`. */
  const placeLine = (p: LayoutParagraph, { segments, ends }: Line, i: number, indent: number, width: number, baseline: number) => {
    const left = edge() + indent
    const lineWidth = segments.reduce((n, s) => n + s.width, 0)
    const spaces = p.justify && !ends ? segments.reduce((n, s) => n + spacesIn(s.text), 0) : 0
    const each = spaces ? (width - (i === 0 ? (p.firstIndent ?? 0) : 0) - lineWidth) / spaces : 0
    // A line so short that its words would fly apart is left as it is.
    const spacing = each > 0 && each <= p.size * STRETCH_MAX ? each : 0
    let x = left + (i === 0 ? (p.firstIndent ?? 0) : 0)
    if (p.align === 'center') x = left + (width - lineWidth) / 2
    if (p.align === 'right') x = left + width - lineWidth
    if (i === 0 && p.marker) {
      const w = measure(p.marker, {}, p.size)
      items.push({ page: pageIndex, x: left - w - 6, baseline, text: p.marker, size: p.size, width: w })
    }
    for (const seg of segments) {
      const { width: segWidth, footnote: _note, ...style } = seg
      const across = segWidth + spacing * spacesIn(seg.text)
      items.push({ ...style, page: pageIndex, x, baseline: seg.sup ? baseline - p.size * 0.35 : baseline, size: runSize(p.size, seg), width: across, ...(spacing && { spacing }) })
      x += across
    }
  }

  const noteLines = new Map<LayoutParagraph, Line[]>()
  const linesOfNote = (n: LayoutParagraph) => {
    let lines = noteLines.get(n)
    if (!lines) noteLines.set(n, (lines = breakLines(n, contentWidth - (n.firstIndent ?? 0), contentWidth, measure)))
    return lines
  }
  const noteHeight = (n: LayoutParagraph) => linesOfNote(n).length * n.size * LINE_HEIGHT * n.lineSpacing + NOTE_GAP

  /** Set this page's footnotes at its foot. */
  const flushNotes = () => {
    if (!pageNotes.length) return
    let ny = bottom - notesHeight
    rules.push({ page: pageIndex, x: edge(), y: ny + NOTE_RULE_SPACE / 2, width: INCH * 1.5 })
    ny += NOTE_RULE_SPACE
    for (const n of pageNotes) {
      const lineHeight = n.size * LINE_HEIGHT * n.lineSpacing
      linesOfNote(n).forEach((line, i) => {
        placeLine(n, line, i, 0, contentWidth, ny + n.size)
        ny += lineHeight
      })
      ny += NOTE_GAP
    }
  }

  const newPage = () => {
    flushNotes()
    pageIndex++
    y = top
    pageHasContent = false
    pageNotes = []
    notesHeight = 0
  }

  for (const p of paragraphs) {
    const lineHeight = p.size * LINE_HEIGHT * p.lineSpacing
    if (p.pageBreakBefore && pageHasContent) newPage()
    if (p.onRight && !pageHasContent && pageIndex % 2) newPage()
    if (p.opens) openings.set(pageIndex, p.opens)
    if (pageHasContent) y += p.spaceBefore ?? 0
    if (p.minTop !== undefined) y = Math.max(y, p.minTop)
    if (p.keepWithNext && pageHasContent && y + lineHeight * (book ? 3.5 : 2) > bottom - notesHeight) newPage()

    const width = contentWidth - (p.leftIndent ?? 0) - (p.rightIndent ?? 0)
    const first = p.firstIndent ?? 0
    const lines = breakLines(p, width - first, width, measure)

    /** The notes on a stretch of lines, and the room they'd take on this page. */
    const notesOn = (some: Line[]) => [...new Set(some.flatMap((l) => l.segments.flatMap((s) => (s.footnote ? [s.footnote] : []))))]
    const roomFor = (notes: LayoutParagraph[]) => notes.reduce((h, n) => h + noteHeight(n), 0) + (notes.length && !pageNotes.length ? NOTE_RULE_SPACE : 0)
    const fits = (from: number, count: number) => y + lineHeight * count <= bottom - notesHeight - roomFor(notesOn(lines.slice(from, from + count)))
    /** How many lines have to stay with line `i`, so none ends up alone. */
    const together = (i: number) => {
      if (!p.keepLines) return 1
      if (i === 0) return lines.length === 3 ? 3 : Math.min(2, lines.length)
      return i > 1 && i === lines.length - 2 ? 2 : 1
    }

    lines.forEach((line, i) => {
      const notes = notesOn([line])
      if (pageHasContent && !fits(i, together(i))) newPage()
      const room = () => roomFor(notes)
      notesHeight += room()
      pageNotes.push(...notes)
      placeLine(p, line, i, p.leftIndent ?? 0, width, y + p.size)
      y += lineHeight
      pageHasContent = true
    })
    y += p.spaceAfter ?? 0
  }
  flushNotes()
  return { items, rules, pageCount: pageIndex + 1, openings }
}

/** Points per inch. */
export const INCH = 72
/** Page sizes in points. */
export const PDF_PAGE: Record<DocxOptions['pageSize'], { width: number; height: number }> = {
  letter: { width: 612, height: 792 },
  a4: { width: 595.28, height: 841.89 },
}
const BODY = 12
const INDENT = INCH / 2

/** A note's marker, from its number in the chapter. */
type NoteRef = (n: number) => LayoutRun

function runsOf(inlines: Inline[], ref: NoteRef, extra: RunStyle = {}): LayoutRun[] {
  return inlines.map((i) =>
    i.kind === 'break'
      ? { text: '\n' }
      : i.kind === 'note'
        ? ref(i.n)
        : { text: i.text, bold: i.bold || extra.bold, italic: i.italic || extra.italic, underline: i.underline, strike: i.strike, mono: i.code || extra.mono },
  )
}

/** How a manuscript's paragraphs are set: the plain look of the Word export, or a printed book's. */
export interface Look {
  pageHeight: number
  /** Type size, and line spacing as a multiple of the usual. */
  size: number
  spacing: number
  /** The first line of a paragraph starts this far in. */
  indent: number
  noteSize: number
  /** How far down the page chapters start. */
  chapterTop: number
  /** Word count on the title page. */
  wordCount?: boolean
  /** Set as a book: justified, no indent after a chapter's start or a break, no lines left alone, and quiet titles. */
  book?: {
    justify: boolean
    /** Chapters start on right-hand pages (the title page, parts and the first chapter always do). */
    chaptersOnRight: boolean
  }
}

/** The look of an ordinary PDF: the Word export's. */
export const manuscriptLook = (options: DocxOptions): Look => ({
  pageHeight: PDF_PAGE[options.pageSize].height, size: BODY, spacing: options.lineSpacing, indent: INDENT, noteSize: 10, chapterTop: INCH * 3, wordCount: options.wordCountOnTitle,
})

const HEADING_GROWTH: Record<number, number> = { 2: 2, 3: 1 }

function blockParagraphs(blocks: Block[], look: Look, ref: NoteRef, indent = 0, listLevel = 0): LayoutParagraph[] {
  const { size, book } = look
  const out: LayoutParagraph[] = []
  const body = (runs: LayoutRun[], more: Partial<LayoutParagraph> = {}): LayoutParagraph => ({
    runs, size, align: 'left', lineSpacing: look.spacing, firstIndent: look.indent, leftIndent: indent, ...(book && { justify: book.justify, keepLines: true }), ...more,
  })
  // A book doesn't indent the paragraph after a break or a heading: the gap already says it's new.
  let fresh = false
  for (const b of blocks) {
    const flush = fresh && book
    fresh = b.kind === 'sceneBreak' || b.kind === 'heading'
    switch (b.kind) {
      case 'paragraph':
        out.push(body(runsOf(b.inlines, ref), flush ? { firstIndent: 0 } : {}))
        break
      case 'heading':
        out.push(body(runsOf(b.inlines, ref, { bold: true }), { size: size + (HEADING_GROWTH[b.level] ?? 0), firstIndent: 0, spaceBefore: size, keepWithNext: true, justify: false }))
        break
      case 'quote':
        out.push(...blockParagraphs(b.blocks, look, ref, indent + look.indent * 2, listLevel).map((p) => ({ ...p, rightIndent: (p.rightIndent ?? 0) + look.indent })))
        break
      case 'list':
        b.items.forEach((item, n) => {
          const [firstBlock, ...rest] = item
          const itemIndent = indent + INDENT * (listLevel + 1)
          if (firstBlock?.kind === 'paragraph') {
            out.push(body(runsOf(firstBlock.inlines, ref), { firstIndent: 0, leftIndent: itemIndent, marker: b.ordered ? `${n + 1}.` : '•' }))
            out.push(...blockParagraphs(rest, look, ref, itemIndent, listLevel + 1))
          } else {
            out.push(...blockParagraphs(item, look, ref, indent, listLevel + 1))
          }
        })
        break
      case 'code':
        for (const line of b.text.split('\n')) {
          out.push(body([{ text: line, mono: true }], { size: size - 2, firstIndent: 0, lineSpacing: 1, justify: false }))
        }
        break
      case 'sceneBreak':
        out.push(sceneBreak(look))
        break
    }
  }
  return out
}

/** "* * *" on a line of its own, with some air round it in a book. */
const sceneBreak = (look: Look): LayoutParagraph => ({
  runs: [{ text: '* * *' }], size: look.size, align: 'center', lineSpacing: look.spacing, ...(look.book && { spaceBefore: look.size * 0.6, spaceAfter: look.size * 0.6, keepWithNext: true }),
})

/** Endnotes: "1. The note.", single spaced, numbered per chapter. */
const endnoteParagraphs = (notes: string[], look: Look): LayoutParagraph[] =>
  notes.map((text, i) => ({ runs: [{ text }], size: look.book ? look.noteSize : look.size, align: 'left', lineSpacing: 1, leftIndent: INDENT, marker: `${i + 1}.`, spaceAfter: 4 }))

/**
 * The manuscript as layout paragraphs: a title page, then each chapter
 * starting on a new page some way down (or "* * *" between chapters when
 * titles are off). A part has a page of its own before its first chapter.
 * The plain look mirrors the Word export's layout. Notes are footnotes
 * numbered through the book, or endnotes numbered per chapter after each
 * chapter or at the end.
 */
export function manuscriptParagraphs(m: Manuscript, look: Look): LayoutParagraph[] {
  const { book, size } = look
  const spacing = look.spacing
  const out: LayoutParagraph[] = []
  const before = notesBefore(m)
  const heavy = !book
  const chapterStart = (first: boolean): Partial<LayoutParagraph> => ({ pageBreakBefore: true, opens: 'chapter', onRight: !!book && (first || book.chaptersOnRight) })
  const refFor = (c: number): NoteRef => (n) => {
    if (m.notes !== 'foot') return { text: String(n), sup: true }
    const num = String(before[c] + n)
    const footnote: LayoutParagraph = { runs: [{ text: num, sup: true }, { text: ` ${m.chapters[c].notes[n - 1]}` }], size: look.noteSize, align: 'left', lineSpacing: 1 }
    return { text: num, sup: true, footnote }
  }
  const chapterNotes = (notes: string[]) =>
    m.notes === 'chapter' && notes.length
      ? [{ runs: [{ text: 'Notes', bold: true }], size, align: 'left', lineSpacing: 1, spaceBefore: size * 2, spaceAfter: 6, keepWithNext: true } satisfies LayoutParagraph, ...endnoteParagraphs(notes, look)]
      : []
  const title = (text: string, more: Partial<LayoutParagraph>): LayoutParagraph => ({ runs: [{ text, bold: heavy }], size: 16, align: 'center', lineSpacing: 1, minTop: look.chapterTop, spaceAfter: BODY * 2, keepWithNext: true, ...more })
  if (look.wordCount && m.wordCount > 0) {
    out.push({ runs: [{ text: `about ${approximateWords(m.wordCount).toLocaleString('en-US')} words` }], size: BODY, align: 'right', lineSpacing: 1 })
  }
  out.push({ runs: [{ text: m.title, bold: heavy }], size: 24, align: 'center', lineSpacing: 1, minTop: look.pageHeight * (book ? 0.28 : 0.35), opens: 'title' })
  if (m.author) out.push({ runs: [{ text: book ? m.author : `by ${m.author}` }], size: 14, align: 'center', lineSpacing: 1, spaceBefore: BODY * (book ? 2 : 1) })

  m.chapters.forEach((ch, index) => {
    if (m.includeTitles && ch.startsPart) {
      out.push({ runs: [{ text: ch.startsPart, bold: heavy }], size: 20, align: 'center', lineSpacing: 1, minTop: look.pageHeight * 0.35, ...chapterStart(true), opens: 'title' })
    }
    const text = blockParagraphs(ch.blocks, look, refFor(index))
    if (book && ch.blocks[0]?.kind === 'paragraph') text[0] = { ...text[0], firstIndent: 0 }
    const blocks = [...text, ...chapterNotes(ch.notes)]
    if (m.includeTitles || ch.backMatter) {
      out.push(title(ch.title, chapterStart(index === 0 || !!ch.startsPart)), ...blocks)
    } else if (index === 0) {
      // The text starts on the page after the title page, even if this chapter is empty.
      if (blocks[0]) blocks[0] = { ...blocks[0], ...chapterStart(true) }
      else out.push({ runs: [], size, align: 'left', lineSpacing: spacing, ...chapterStart(true) })
      out.push(...blocks)
    } else {
      out.push(sceneBreak(look), ...blocks)
    }
  })
  if (m.notes === 'book' && m.chapters.some((ch) => ch.notes.length)) {
    out.push(title('Notes', chapterStart(false)))
    for (const ch of m.chapters) {
      if (!ch.notes.length) continue
      out.push({ runs: [{ text: ch.title, bold: true }], size, align: 'left', lineSpacing: 1, spaceBefore: size, spaceAfter: 6, keepWithNext: true })
      out.push(...endnoteParagraphs(ch.notes, look))
    }
  }
  return out
}
