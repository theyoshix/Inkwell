/**
 * Word (.docx) exporter, using the `docx` library. Loaded on demand by the
 * export dialog because the library is large.
 *
 * Layout follows common manuscript conventions: a title page, each chapter
 * starting on a new page, 12 pt text, 1-inch margins, first-line indents, and
 * centered "* * *" scene breaks. Page size, font, line spacing, the running
 * header and the title-page word count come from {@link DocxOptions}. A part
 * has a page of its own before its first chapter, in Word's Title style.
 *
 * Notes at the foot of the page are Word's own footnotes, numbered through
 * the book as Word numbers them. As endnotes they're written out: "Notes"
 * after each chapter, or a Notes section at the end, numbered per chapter
 * as in the editor, with superscript numbers in the text.
 */
import {
  AlignmentType,
  Bookmark,
  Document,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageNumber,
  Tab,
  Paragraph,
  TextRun,
  type IParagraphOptions,
  type ParagraphChild,
} from 'docx'
import { chapterBookmark, notesBefore, type Block, type ExportFile, type Inline, type Manuscript } from '../manuscript'
import { approximateWords, headerText, READING_COPY, type DocxOptions, type PageSize } from '../options'

/** docx sizes are in half-points. */
const SIZE = 24
/** Twentieths of a point: 0.5 inch. */
const INDENT = 720
/** One inch, in twentieths of a point. */
const INCH = 1440
/** Page sizes in twentieths of a point. */
const PAGE: Record<PageSize, { width: number; height: number }> = {
  letter: { width: 12240, height: 15840 },
  a4: { width: 11906, height: 16838 },
}

/** A note's marker, from its number in the chapter. */
type NoteRef = (n: number) => ParagraphChild

function runs(inlines: Inline[], ref: NoteRef): ParagraphChild[] {
  return inlines.map((i) =>
    i.kind === 'break'
      ? new TextRun({ break: 1 })
      : i.kind === 'note'
        ? ref(i.n)
        : new TextRun({
          text: i.text,
          bold: i.bold,
          italics: i.italic,
          strike: i.strike,
          ...(i.underline && { underline: {} }),
          ...(i.code && { font: 'Consolas' }),
        }),
  )
}

const HEADINGS = [HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4] as const

function paragraphs(blocks: Block[], ref: NoteRef, extra: Partial<IParagraphOptions> = {}, listLevel = 0): Paragraph[] {
  const out: Paragraph[] = []
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(new Paragraph({ children: runs(b.inlines, ref), indent: { firstLine: INDENT }, ...extra }))
        break
      case 'heading':
        out.push(new Paragraph({ children: runs(b.inlines, ref), heading: HEADINGS[Math.min(Math.max(b.level - 2, 0), 2)] }))
        break
      case 'quote':
        out.push(...paragraphs(b.blocks, ref, { indent: { left: INDENT * 2, right: INDENT } }))
        break
      case 'list':
        for (const item of b.items) {
          const [first, ...rest] = item
          if (first?.kind === 'paragraph') {
            out.push(
              new Paragraph({
                children: runs(first.inlines, ref),
                ...(b.ordered ? { numbering: { reference: 'ordered', level: listLevel } } : { bullet: { level: listLevel } }),
              }),
            )
            out.push(...paragraphs(rest, ref, { indent: { left: INDENT * (listLevel + 1) } }, listLevel + 1))
          } else {
            out.push(...paragraphs(item, ref, {}, listLevel + 1))
          }
        }
        break
      case 'code':
        for (const line of b.text.split('\n')) {
          out.push(new Paragraph({ children: [new TextRun({ text: line, font: 'Consolas' })] }))
        }
        break
      case 'sceneBreak':
        out.push(new Paragraph({ children: [new TextRun('* * *')], alignment: AlignmentType.CENTER }))
        break
    }
  }
  return out
}

/** Endnotes written out: "1. The note." with a hanging number. */
const endnoteParagraphs = (notes: string[]) =>
  notes.map((text, i) => new Paragraph({ children: [new TextRun(`${i + 1}.`), new TextRun({ children: [new Tab(), text] })], indent: { left: INDENT, hanging: INDENT } }))

/** Extras for particular uses of the Word file. */
export interface DocxExtras {
  /**
   * A copy for beta readers: Word lets them add comments but not change the
   * text, and each chapter's title carries a bookmark naming the chapter
   * (`chapterBookmark`), so their comments find their way back.
   */
  forReaders?: boolean
  /** A copy for an editor: the same bookmarks, and Word's Track Changes already on. */
  forEditor?: boolean
}

/** Build a .docx file. */
export async function toDocx(m: Manuscript, options: DocxOptions = READING_COPY, extras: DocxExtras = {}): Promise<ExportFile> {
  const footnotes: Record<string, { children: Paragraph[] }> = {}
  const before = notesBefore(m)
  const refFor = (c: number): NoteRef =>
    m.notes === 'foot'
      ? (n) => {
          const id = before[c] + n
          footnotes[id] = { children: [new Paragraph({ children: [new TextRun(m.chapters[c].notes[n - 1])] })] }
          return new FootnoteReferenceRun(id)
        }
      : (n) => new TextRun({ text: String(n), superScript: true })
  const FONT = options.font
  const body: Paragraph[] = [
    // Title page.
    ...(options.wordCountOnTitle && m.wordCount > 0
      ? [new Paragraph({ children: [new TextRun(`about ${approximateWords(m.wordCount).toLocaleString('en-US')} words`)], alignment: AlignmentType.RIGHT })]
      : []),
    new Paragraph({ children: [new TextRun({ text: m.title, size: 48, bold: true })], alignment: AlignmentType.CENTER, spacing: { before: 3600, after: 240 } }),
    ...(m.author ? [new Paragraph({ children: [new TextRun({ text: `by ${m.author}`, size: 28 })], alignment: AlignmentType.CENTER })] : []),
  ]
  m.chapters.forEach((ch, index) => {
    if (m.includeTitles && ch.startsPart) {
      body.push(new Paragraph({ children: [new TextRun(ch.startsPart)], heading: HeadingLevel.TITLE, pageBreakBefore: true }))
    }
    if (m.includeTitles || ch.backMatter) {
      const title = new TextRun(ch.title)
      const marked = (extras.forReaders || extras.forEditor) && ch.id ? new Bookmark({ id: chapterBookmark(ch.id), children: [title] }) : title
      body.push(new Paragraph({ children: [marked], heading: HeadingLevel.HEADING_1, pageBreakBefore: true }))
    } else {
      body.push(
        index === 0
          ? new Paragraph({ children: [], pageBreakBefore: true })
          : new Paragraph({ children: [new TextRun('* * *')], alignment: AlignmentType.CENTER }),
      )
    }
    body.push(...paragraphs(ch.blocks, refFor(index)))
    if (m.notes === 'chapter' && ch.notes.length) {
      body.push(new Paragraph({ children: [new TextRun({ text: 'Notes', bold: true })], spacing: { before: 480, after: 120 }, keepNext: true }))
      body.push(...endnoteParagraphs(ch.notes))
    }
  })
  if (m.notes === 'book' && m.chapters.some((ch) => ch.notes.length)) {
    body.push(new Paragraph({ text: 'Notes', heading: HeadingLevel.HEADING_1, pageBreakBefore: true }))
    for (const ch of m.chapters) {
      if (!ch.notes.length) continue
      body.push(new Paragraph({ text: ch.title, heading: HeadingLevel.HEADING_2, keepNext: true }))
      body.push(...endnoteParagraphs(ch.notes))
    }
  }

  const doc = new Document({
    title: m.title,
    creator: m.author || 'Inkwell',
    footnotes,
    ...(extras.forReaders && { protection: { type: 'comments' as const } }),
    ...(extras.forEditor && { features: { trackRevisions: true } }),
    styles: {
      default: {
        document: { run: { font: FONT, size: SIZE }, paragraph: { spacing: { line: Math.round(240 * options.lineSpacing) } } },
        title: { run: { font: FONT, size: 40, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 3600 }, outlineLevel: 0 } },
        heading1: { run: { font: FONT, size: 32, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 1440, after: 480 } } },
        heading2: { run: { font: FONT, size: 28, bold: true } },
        heading3: { run: { font: FONT, size: 26, bold: true } },
      },
    },
    numbering: {
      config: [
        {
          reference: 'ordered',
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: INDENT * (level + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          // titlePage: the first page (the title page) gets its own, empty header.
          titlePage: true,
          page: { size: PAGE[options.pageSize], margin: { top: INCH, bottom: INCH, left: INCH, right: INCH, header: INCH / 2 } },
        },
        headers: options.header
          ? {
              default: new Header({
                children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [headerText(m.title, m.author), PageNumber.CURRENT] })] })],
              }),
              first: new Header({ children: [] }),
            }
          : undefined,
        children: body,
      },
    ],
  })

  return {
    fileName: `${m.title}.docx`,
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    data: new Uint8Array(await Packer.toArrayBuffer(doc)),
  }
}
