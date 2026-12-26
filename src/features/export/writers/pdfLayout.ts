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
  margin: number
}

/** Measures text width in points for a style and size (the PDF fonts' metrics in production). */
export type Measure = (text: string, style: RunStyle, size: number) => number

/** Normal line height as a multiple of the font size, before line spacing. */
export const LINE_HEIGHT = 1.15
/** A superscript's size, as a share of its paragraph's. */
export const SUP_SCALE = 0.6
/** Room for the rule above a page's footnotes. */
const NOTE_RULE_SPACE = 14
/** Space between footnotes. */
const NOTE_GAP = 2

/** The size a run is set at in a paragraph of `size`. */
const runSize = (size: number, r: RunStyle) => (r.sup ? size * SUP_SCALE : size)

interface Segment extends LayoutRun {
  width: number
}

const sameStyle = (a: RunStyle, b: RunStyle) =>
  !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.underline === !!b.underline && !!a.strike === !!b.strike && !!a.mono === !!b.mono && !!a.sup === !!b.sup

/** Split a paragraph into lines that fit `width` (first line `firstWidth`). */
function breakLines(p: LayoutParagraph, firstWidth: number, width: number, measure: Measure): Segment[][] {
  const lines: Segment[][] = [[]]
  let used = 0
  const avail = () => (lines.length === 1 ? firstWidth : width)
  const m = (t: string, r: RunStyle) => measure(t, r, runSize(p.size, r))
  const push = (seg: Segment) => {
    const line = lines[lines.length - 1]
    const last = line[line.length - 1]
    // A note's marker stays a segment of its own, so its line knows it has the note.
    if (last && sameStyle(last, seg) && !last.footnote && !seg.footnote) {
      last.text += seg.text
      last.width += seg.width
    } else line.push({ ...seg })
    used += seg.width
  }
  const newLine = () => {
    trimEnd(lines[lines.length - 1], measure, p.size)
    lines.push([])
    used = 0
  }

  for (const run of p.runs) {
    if (run.text === '\n') {
      newLine()
      continue
    }
    for (const token of run.text.split(/(\s+)/)) {
      if (!token) continue
      const isSpace = /^\s+$/.test(token)
      const lineEmpty = lines[lines.length - 1].length === 0
      if (isSpace) {
        if (!lineEmpty) push({ ...run, footnote: undefined, text: ' ', width: m(' ', run) })
        continue
      }
      let w = m(token, run)
      if (!lineEmpty && used + w > avail()) {
        newLine()
      }
      // A word longer than a whole line: break it by characters.
      let rest = token
      while (w > avail() && rest.length > 1) {
        let n = rest.length - 1
        while (n > 1 && used + m(rest.slice(0, n), run) > avail()) n--
        const piece = rest.slice(0, n)
        push({ ...run, text: piece, width: m(piece, run) })
        newLine()
        rest = rest.slice(n)
        w = m(rest, run)
      }
      push({ ...run, text: rest, width: w })
    }
  }
  trimEnd(lines[lines.length - 1], measure, p.size)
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
 * (above footnotes), and the page count.
 */
export function layoutParagraphs(
  paragraphs: LayoutParagraph[],
  page: PageGeometry,
  measure: Measure,
): { items: PlacedText[]; rules: PlacedRule[]; pageCount: number } {
  const items: PlacedText[] = []
  const rules: PlacedRule[] = []
  const bottom = page.height - page.margin
  const contentWidth = page.width - page.margin * 2
  let pageIndex = 0
  let y = page.margin
  let pageHasContent = false
  // This page's footnotes, and the height they take at its foot (rule included).
  let pageNotes: LayoutParagraph[] = []
  let notesHeight = 0

  /** Place one line of `p` with its baseline at `baseline`. */
  const placeLine = (p: LayoutParagraph, line: Segment[], i: number, left: number, width: number, baseline: number) => {
    const lineWidth = line.reduce((n, s) => n + s.width, 0)
    let x = left + (i === 0 ? (p.firstIndent ?? 0) : 0)
    if (p.align === 'center') x = left + (width - lineWidth) / 2
    if (p.align === 'right') x = left + width - lineWidth
    if (i === 0 && p.marker) {
      const w = measure(p.marker, {}, p.size)
      items.push({ page: pageIndex, x: left - w - 6, baseline, text: p.marker, size: p.size, width: w })
    }
    for (const seg of line) {
      const { width: segWidth, footnote: _note, ...style } = seg
      items.push({ ...style, page: pageIndex, x, baseline: seg.sup ? baseline - p.size * 0.35 : baseline, size: runSize(p.size, seg), width: segWidth })
      x += segWidth
    }
  }

  const noteLines = new Map<LayoutParagraph, Segment[][]>()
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
    rules.push({ page: pageIndex, x: page.margin, y: ny + NOTE_RULE_SPACE / 2, width: INCH * 1.5 })
    ny += NOTE_RULE_SPACE
    for (const n of pageNotes) {
      const lineHeight = n.size * LINE_HEIGHT * n.lineSpacing
      linesOfNote(n).forEach((line, i) => {
        placeLine(n, line, i, page.margin, contentWidth, ny + n.size)
        ny += lineHeight
      })
      ny += NOTE_GAP
    }
  }

  const newPage = () => {
    flushNotes()
    pageIndex++
    y = page.margin
    pageHasContent = false
    pageNotes = []
    notesHeight = 0
  }

  for (const p of paragraphs) {
    const lineHeight = p.size * LINE_HEIGHT * p.lineSpacing
    if (p.pageBreakBefore && pageHasContent) newPage()
    if (pageHasContent) y += p.spaceBefore ?? 0
    if (p.minTop !== undefined) y = Math.max(y, p.minTop)
    if (p.keepWithNext && pageHasContent && y + lineHeight * 2 > bottom - notesHeight) newPage()

    const left = page.margin + (p.leftIndent ?? 0)
    const width = contentWidth - (p.leftIndent ?? 0) - (p.rightIndent ?? 0)
    const first = p.firstIndent ?? 0
    const lines = breakLines(p, width - first, width, measure)

    lines.forEach((line, i) => {
      const notes = [...new Set(line.flatMap((s) => (s.footnote ? [s.footnote] : [])))]
      const room = () => notes.reduce((h, n) => h + noteHeight(n), 0) + (notes.length && !pageNotes.length ? NOTE_RULE_SPACE : 0)
      if (y + lineHeight > bottom - notesHeight - room() && pageHasContent) newPage()
      notesHeight += room()
      pageNotes.push(...notes)
      placeLine(p, line, i, left, width, y + p.size)
      y += lineHeight
      pageHasContent = true
    })
    y += p.spaceAfter ?? 0
  }
  flushNotes()
  return { items, rules, pageCount: pageIndex + 1 }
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

const HEADING_SIZE: Record<number, number> = { 2: 14, 3: 13 }
/** Footnote text size. */
const NOTE_SIZE = 10

function blockParagraphs(blocks: Block[], spacing: number, ref: NoteRef, indent = 0, listLevel = 0): LayoutParagraph[] {
  const out: LayoutParagraph[] = []
  const body = (runs: LayoutRun[], more: Partial<LayoutParagraph> = {}): LayoutParagraph => ({
    runs, size: BODY, align: 'left', lineSpacing: spacing, firstIndent: INDENT, leftIndent: indent, ...more,
  })
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(body(runsOf(b.inlines, ref)))
        break
      case 'heading':
        out.push(body(runsOf(b.inlines, ref, { bold: true }), { size: HEADING_SIZE[b.level] ?? BODY, firstIndent: 0, spaceBefore: BODY, keepWithNext: true }))
        break
      case 'quote':
        out.push(...blockParagraphs(b.blocks, spacing, ref, indent + INCH, listLevel).map((p) => ({ ...p, rightIndent: (p.rightIndent ?? 0) + INDENT })))
        break
      case 'list':
        b.items.forEach((item, n) => {
          const [firstBlock, ...rest] = item
          const itemIndent = indent + INDENT * (listLevel + 1)
          if (firstBlock?.kind === 'paragraph') {
            out.push(body(runsOf(firstBlock.inlines, ref), { firstIndent: 0, leftIndent: itemIndent, marker: b.ordered ? `${n + 1}.` : '•' }))
            out.push(...blockParagraphs(rest, spacing, ref, itemIndent, listLevel + 1))
          } else {
            out.push(...blockParagraphs(item, spacing, ref, indent, listLevel + 1))
          }
        })
        break
      case 'code':
        for (const line of b.text.split('\n')) {
          out.push(body([{ text: line, mono: true }], { size: 10, firstIndent: 0, lineSpacing: 1 }))
        }
        break
      case 'sceneBreak':
        out.push(body([{ text: '* * *' }], { align: 'center', firstIndent: 0 }))
        break
    }
  }
  return out
}

/** Endnotes: "1. The note.", single spaced, numbered per chapter. */
const endnoteParagraphs = (notes: string[]): LayoutParagraph[] =>
  notes.map((text, i) => ({ runs: [{ text }], size: BODY, align: 'left', lineSpacing: 1, leftIndent: INDENT, marker: `${i + 1}.`, spaceAfter: 4 }))

/**
 * The manuscript as layout paragraphs: a title page, then each chapter
 * starting on a new page a third of the way down (or "* * *" between
 * chapters when titles are off). A part has a page of its own before its first
 * chapter. Mirrors the Word export's layout, notes
 * included: footnotes numbered through the book, or endnotes numbered per
 * chapter after each chapter or at the end.
 */
export function manuscriptParagraphs(m: Manuscript, options: DocxOptions): LayoutParagraph[] {
  const page = PDF_PAGE[options.pageSize]
  const spacing = options.lineSpacing
  const out: LayoutParagraph[] = []
  const before = notesBefore(m)
  const refFor = (c: number): NoteRef => (n) => {
    if (m.notes !== 'foot') return { text: String(n), sup: true }
    const num = String(before[c] + n)
    const footnote: LayoutParagraph = { runs: [{ text: num, sup: true }, { text: ` ${m.chapters[c].notes[n - 1]}` }], size: NOTE_SIZE, align: 'left', lineSpacing: 1 }
    return { text: num, sup: true, footnote }
  }
  const chapterNotes = (notes: string[]) =>
    m.notes === 'chapter' && notes.length
      ? [{ runs: [{ text: 'Notes', bold: true }], size: BODY, align: 'left', lineSpacing: 1, spaceBefore: BODY * 2, spaceAfter: 6, keepWithNext: true } satisfies LayoutParagraph, ...endnoteParagraphs(notes)]
      : []
  if (options.wordCountOnTitle && m.wordCount > 0) {
    out.push({ runs: [{ text: `about ${approximateWords(m.wordCount).toLocaleString('en-US')} words` }], size: BODY, align: 'right', lineSpacing: 1 })
  }
  out.push({ runs: [{ text: m.title, bold: true }], size: 24, align: 'center', lineSpacing: 1, minTop: page.height * 0.35 })
  if (m.author) out.push({ runs: [{ text: `by ${m.author}` }], size: 14, align: 'center', lineSpacing: 1, spaceBefore: BODY })

  m.chapters.forEach((ch, index) => {
    if (m.includeTitles && ch.startsPart) {
      out.push({ runs: [{ text: ch.startsPart, bold: true }], size: 20, align: 'center', lineSpacing: 1, pageBreakBefore: true, minTop: page.height * 0.35 })
    }
    if (m.includeTitles || ch.backMatter) {
      out.push({
        runs: [{ text: ch.title, bold: true }], size: 16, align: 'center', lineSpacing: 1,
        pageBreakBefore: true, minTop: INCH * 3, spaceAfter: BODY * 2, keepWithNext: true,
      })
      out.push(...blockParagraphs(ch.blocks, spacing, refFor(index)), ...chapterNotes(ch.notes))
    } else {
      const blocks = [...blockParagraphs(ch.blocks, spacing, refFor(index)), ...chapterNotes(ch.notes)]
      if (index === 0) {
        // The text starts on the page after the title page, even if this chapter is empty.
        if (blocks[0]) blocks[0] = { ...blocks[0], pageBreakBefore: true }
        else out.push({ runs: [], size: BODY, align: 'left', lineSpacing: spacing, pageBreakBefore: true })
      } else {
        out.push({ runs: [{ text: '* * *' }], size: BODY, align: 'center', lineSpacing: spacing })
      }
      out.push(...blocks)
    }
  })
  if (m.notes === 'book' && m.chapters.some((ch) => ch.notes.length)) {
    out.push({ runs: [{ text: 'Notes', bold: true }], size: 16, align: 'center', lineSpacing: 1, pageBreakBefore: true, minTop: INCH * 3, spaceAfter: BODY * 2, keepWithNext: true })
    for (const ch of m.chapters) {
      if (!ch.notes.length) continue
      out.push({ runs: [{ text: ch.title, bold: true }], size: BODY, align: 'left', lineSpacing: 1, spaceBefore: BODY, spaceAfter: 6, keepWithNext: true })
      out.push(...endnoteParagraphs(ch.notes))
    }
  }
  return out
}
