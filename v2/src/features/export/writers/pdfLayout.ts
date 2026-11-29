/**
 * Page layout for PDF export, with no PDF library in sight: paragraphs of
 * styled runs go in, positioned pieces of text come out. The PDF writer
 * (pdf.ts) only draws what this returns, so line breaking and pagination are
 * unit-tested here with a fake text measurer.
 *
 * Units are PDF points (1/72 inch), measured from the top-left of the page.
 */
import type { Block, Inline, Manuscript } from '../manuscript'
import { approximateWords, type DocxOptions } from '../options'

/** Text style of a run. */
export interface RunStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  /** Monospace (code). */
  mono?: boolean
}

/** A piece of text in one style. `'\n'` alone is a forced line break. */
export interface LayoutRun extends RunStyle {
  text: string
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

interface Segment extends LayoutRun {
  width: number
}

const sameStyle = (a: RunStyle, b: RunStyle) =>
  !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.underline === !!b.underline && !!a.strike === !!b.strike && !!a.mono === !!b.mono

/** Split a paragraph into lines that fit `width` (first line `firstWidth`). */
function breakLines(p: LayoutParagraph, firstWidth: number, width: number, measure: Measure): Segment[][] {
  const lines: Segment[][] = [[]]
  let used = 0
  const avail = () => (lines.length === 1 ? firstWidth : width)
  const push = (seg: Segment) => {
    const line = lines[lines.length - 1]
    const last = line[line.length - 1]
    if (last && sameStyle(last, seg)) {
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
        if (!lineEmpty) push({ ...run, text: ' ', width: measure(' ', run, p.size) })
        continue
      }
      let w = measure(token, run, p.size)
      if (!lineEmpty && used + w > avail()) {
        newLine()
      }
      // A word longer than a whole line: break it by characters.
      let rest = token
      while (w > avail() && rest.length > 1) {
        let n = rest.length - 1
        while (n > 1 && used + measure(rest.slice(0, n), run, p.size) > avail()) n--
        const piece = rest.slice(0, n)
        push({ ...run, text: piece, width: measure(piece, run, p.size) })
        newLine()
        rest = rest.slice(n)
        w = measure(rest, run, p.size)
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
      last.width = measure(trimmed, last, size)
      return
    }
    line.pop()
  }
}

/**
 * Lay paragraphs out on pages.
 * @returns every piece of text with its page and position, and the page count.
 */
export function layoutParagraphs(paragraphs: LayoutParagraph[], page: PageGeometry, measure: Measure): { items: PlacedText[]; pageCount: number } {
  const items: PlacedText[] = []
  const bottom = page.height - page.margin
  const contentWidth = page.width - page.margin * 2
  let pageIndex = 0
  let y = page.margin
  let pageHasContent = false

  const newPage = () => {
    pageIndex++
    y = page.margin
    pageHasContent = false
  }

  for (const p of paragraphs) {
    const lineHeight = p.size * LINE_HEIGHT * p.lineSpacing
    if (p.pageBreakBefore && pageHasContent) newPage()
    if (pageHasContent) y += p.spaceBefore ?? 0
    if (p.minTop !== undefined) y = Math.max(y, p.minTop)
    if (p.keepWithNext && pageHasContent && y + lineHeight * 2 > bottom) newPage()

    const left = page.margin + (p.leftIndent ?? 0)
    const width = contentWidth - (p.leftIndent ?? 0) - (p.rightIndent ?? 0)
    const first = p.firstIndent ?? 0
    const lines = breakLines(p, width - first, width, measure)

    lines.forEach((line, i) => {
      if (y + lineHeight > bottom && pageHasContent) newPage()
      const baseline = y + p.size
      const lineWidth = line.reduce((n, s) => n + s.width, 0)
      let x = left + (i === 0 ? first : 0)
      if (p.align === 'center') x = left + (width - lineWidth) / 2
      if (p.align === 'right') x = left + width - lineWidth
      if (i === 0 && p.marker) {
        const w = measure(p.marker, {}, p.size)
        items.push({ page: pageIndex, x: left - w - 6, baseline, text: p.marker, size: p.size, width: w })
      }
      for (const seg of line) {
        const { width: segWidth, ...style } = seg
        items.push({ ...style, page: pageIndex, x, baseline, size: p.size, width: segWidth })
        x += segWidth
      }
      y += lineHeight
      pageHasContent = true
    })
    y += p.spaceAfter ?? 0
  }
  return { items, pageCount: pageIndex + 1 }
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

function runsOf(inlines: Inline[], extra: RunStyle = {}): LayoutRun[] {
  return inlines.map((i) =>
    i.kind === 'break'
      ? { text: '\n' }
      : { text: i.text, bold: i.bold || extra.bold, italic: i.italic || extra.italic, underline: i.underline, strike: i.strike, mono: i.code || extra.mono },
  )
}

const HEADING_SIZE: Record<number, number> = { 2: 14, 3: 13 }

function blockParagraphs(blocks: Block[], spacing: number, indent = 0, listLevel = 0): LayoutParagraph[] {
  const out: LayoutParagraph[] = []
  const body = (runs: LayoutRun[], more: Partial<LayoutParagraph> = {}): LayoutParagraph => ({
    runs, size: BODY, align: 'left', lineSpacing: spacing, firstIndent: INDENT, leftIndent: indent, ...more,
  })
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(body(runsOf(b.inlines)))
        break
      case 'heading':
        out.push(body(runsOf(b.inlines, { bold: true }), { size: HEADING_SIZE[b.level] ?? BODY, firstIndent: 0, spaceBefore: BODY, keepWithNext: true }))
        break
      case 'quote':
        out.push(...blockParagraphs(b.blocks, spacing, indent + INCH, listLevel).map((p) => ({ ...p, rightIndent: (p.rightIndent ?? 0) + INDENT })))
        break
      case 'list':
        b.items.forEach((item, n) => {
          const [firstBlock, ...rest] = item
          const itemIndent = indent + INDENT * (listLevel + 1)
          if (firstBlock?.kind === 'paragraph') {
            out.push(body(runsOf(firstBlock.inlines), { firstIndent: 0, leftIndent: itemIndent, marker: b.ordered ? `${n + 1}.` : '•' }))
            out.push(...blockParagraphs(rest, spacing, itemIndent, listLevel + 1))
          } else {
            out.push(...blockParagraphs(item, spacing, indent, listLevel + 1))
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

/**
 * The manuscript as layout paragraphs: a title page, then each chapter
 * starting on a new page a third of the way down (or "* * *" between
 * chapters when titles are off). Mirrors the Word export's layout.
 */
export function manuscriptParagraphs(m: Manuscript, options: DocxOptions): LayoutParagraph[] {
  const page = PDF_PAGE[options.pageSize]
  const spacing = options.lineSpacing
  const out: LayoutParagraph[] = []
  if (options.wordCountOnTitle && m.wordCount > 0) {
    out.push({ runs: [{ text: `about ${approximateWords(m.wordCount).toLocaleString('en-US')} words` }], size: BODY, align: 'right', lineSpacing: 1 })
  }
  out.push({ runs: [{ text: m.title, bold: true }], size: 24, align: 'center', lineSpacing: 1, minTop: page.height * 0.35 })
  if (m.author) out.push({ runs: [{ text: `by ${m.author}` }], size: 14, align: 'center', lineSpacing: 1, spaceBefore: BODY })

  m.chapters.forEach((ch, index) => {
    if (m.includeTitles) {
      out.push({
        runs: [{ text: ch.title, bold: true }], size: 16, align: 'center', lineSpacing: 1,
        pageBreakBefore: true, minTop: INCH * 3, spaceAfter: BODY * 2, keepWithNext: true,
      })
      out.push(...blockParagraphs(ch.blocks, spacing))
    } else {
      const blocks = blockParagraphs(ch.blocks, spacing)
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
  return out
}
