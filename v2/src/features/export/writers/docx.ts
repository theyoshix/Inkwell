/**
 * Word (.docx) exporter, using the `docx` library. Loaded on demand by the
 * export dialog because the library is large.
 *
 * Layout follows common manuscript conventions: a title page, each chapter
 * starting on a new page, 12 pt text, 1-inch margins, first-line indents, and
 * centered "* * *" scene breaks. Page size, font, line spacing, the running
 * header and the title-page word count come from {@link DocxOptions}.
 */
import {
  AlignmentType,
  Document,
  Header,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
  type IParagraphOptions,
} from 'docx'
import type { Block, ExportFile, Inline, Manuscript } from '../manuscript'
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

function runs(inlines: Inline[]): TextRun[] {
  return inlines.map((i) =>
    i.kind === 'break'
      ? new TextRun({ break: 1 })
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

function paragraphs(blocks: Block[], extra: Partial<IParagraphOptions> = {}, listLevel = 0): Paragraph[] {
  const out: Paragraph[] = []
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(new Paragraph({ children: runs(b.inlines), indent: { firstLine: INDENT }, ...extra }))
        break
      case 'heading':
        out.push(new Paragraph({ children: runs(b.inlines), heading: HEADINGS[Math.min(Math.max(b.level - 2, 0), 2)] }))
        break
      case 'quote':
        out.push(...paragraphs(b.blocks, { indent: { left: INDENT * 2, right: INDENT } }))
        break
      case 'list':
        for (const item of b.items) {
          const [first, ...rest] = item
          if (first?.kind === 'paragraph') {
            out.push(
              new Paragraph({
                children: runs(first.inlines),
                ...(b.ordered ? { numbering: { reference: 'ordered', level: listLevel } } : { bullet: { level: listLevel } }),
              }),
            )
            out.push(...paragraphs(rest, { indent: { left: INDENT * (listLevel + 1) } }, listLevel + 1))
          } else {
            out.push(...paragraphs(item, {}, listLevel + 1))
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

/** Build a .docx file. */
export async function toDocx(m: Manuscript, options: DocxOptions = READING_COPY): Promise<ExportFile> {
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
    if (m.includeTitles) {
      body.push(new Paragraph({ text: ch.title, heading: HeadingLevel.HEADING_1, pageBreakBefore: true }))
    } else {
      body.push(
        index === 0
          ? new Paragraph({ children: [], pageBreakBefore: true })
          : new Paragraph({ children: [new TextRun('* * *')], alignment: AlignmentType.CENTER }),
      )
    }
    body.push(...paragraphs(ch.blocks))
  })

  const doc = new Document({
    title: m.title,
    creator: m.author || 'Inkwell',
    styles: {
      default: {
        document: { run: { font: FONT, size: SIZE }, paragraph: { spacing: { line: Math.round(240 * options.lineSpacing) } } },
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
