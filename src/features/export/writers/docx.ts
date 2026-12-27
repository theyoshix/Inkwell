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
 *
 * Pictures and new pages are left out unless the options ask for them:
 * agents and editors want words.
 */
import {
  AlignmentType,
  Bookmark,
  Document,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  LineRuleType,
  Packer,
  PageBreak,
  PageNumber,
  Tab,
  Paragraph,
  TextRun,
  type IParagraphOptions,
  type ParagraphChild,
} from 'docx'
import { dataUrlToBytes } from '@/lib/images/images'
import { chapterBookmark, leftOutPictures, missingPictures, notesBefore, platesBefore, wordsOnly, type Block, type ExportFile, type Inline, type Manuscript, type PictureBlock } from '../manuscript'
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

/** Pictures' data and the room the page has for them, in pixels (Word counts 96 to the inch). */
interface PictureRoom {
  images: Record<string, string>
  width: number
  height: number
}

/** A picture on a line of its own, with its caption under it. One that fills a page has the page to itself, inside its margins. */
function picture(p: PictureBlock, room: PictureRoom): Paragraph[] {
  const data = room.images[p.image]
  if (!data) return []
  const { bytes, mime } = dataUrlToBytes(data)
  const full = p.size === 'page'
  // A line of room is left, or Word would put the picture on a page of its own after an empty one.
  const height = room.height * (full ? 0.94 : 0.8)
  const width = Math.min(room.width * (full ? 1 : p.share / 100), (height * p.w) / p.h)
  const image = new ImageRun({
    type: mime === 'image/png' ? 'png' : 'jpg', data: bytes, transformation: { width: Math.round(width), height: Math.round((width * p.h) / p.w) },
    altText: { name: p.name || 'Picture', title: p.name || 'Picture', description: p.alt },
  })
  const caption = full ? '' : p.caption.trim()
  return [
    new Paragraph({ children: [image], alignment: AlignmentType.CENTER, spacing: { line: 240, ...(!full && { before: 240, after: caption ? 60 : 240 }) }, ...(full && { pageBreakBefore: true }), ...(caption && { keepNext: true }) }),
    ...(caption ? [new Paragraph({ children: [new TextRun({ text: caption, italics: true, size: 20 })], alignment: AlignmentType.CENTER, spacing: { line: 240, after: 240 } })] : []),
  ]
}

/** The end of a page, before something that can't be told to start one. */
const pageEnd = () => new Paragraph({ children: [new PageBreak()], spacing: { line: 20, lineRule: LineRuleType.EXACT } })

function paragraphs(blocks: Block[], ref: NoteRef, room: PictureRoom, extra: Partial<IParagraphOptions> = {}, listLevel = 0): Paragraph[] {
  const out: Paragraph[] = []
  // What comes next starts a page. Said of the paragraph itself where it can be, so two breaks in a row (or one before a chapter) don't make an empty page.
  let newPage = false
  for (const b of blocks) {
    const starts = newPage
    newPage = b.kind === 'pageBreak' || (b.kind === 'picture' && b.size === 'page')
    if (b.kind === 'pageBreak') continue
    if (starts && !newPage && b.kind !== 'paragraph') out.push(pageEnd())
    switch (b.kind) {
      case 'paragraph':
        out.push(new Paragraph({ children: runs(b.inlines, ref), indent: { firstLine: INDENT }, ...(starts && { pageBreakBefore: true }), ...extra }))
        break
      case 'heading':
        out.push(new Paragraph({ children: runs(b.inlines, ref), heading: HEADINGS[Math.min(Math.max(b.level - 2, 0), 2)] }))
        break
      case 'quote':
        out.push(...paragraphs(b.blocks, ref, room, { indent: { left: INDENT * 2, right: INDENT } }))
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
            out.push(...paragraphs(rest, ref, room, { indent: { left: INDENT * (listLevel + 1) } }, listLevel + 1))
          } else {
            out.push(...paragraphs(item, ref, room, {}, listLevel + 1))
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
      case 'picture':
        out.push(...picture(b, room))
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
export async function toDocx(manuscript: Manuscript, options: DocxOptions = READING_COPY, extras: DocxExtras = {}): Promise<ExportFile> {
  const m = options.pictures ? manuscript : wordsOnly(manuscript)
  const { width, height } = PAGE[options.pageSize]
  const room: PictureRoom = { images: m.images ?? {}, width: (width - INCH * 2) / 15, height: (height - INCH * 2) / 15 }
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
    // Full-page pictures at the very start go before the title, which starts a page anyway.
    const plates = m.includeTitles || ch.backMatter ? platesBefore(ch.blocks) : 0
    for (const b of ch.blocks.slice(0, plates)) if (b.kind === 'picture') body.push(...picture(b, room))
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
    body.push(...paragraphs(ch.blocks.slice(plates), refFor(index), room))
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

  const warnings = options.pictures ? missingPictures(m) : leftOutPictures(manuscript, 'choose “Pictures and new pages” to put them in.')
  return {
    fileName: `${m.title}.docx`,
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    data: new Uint8Array(await Packer.toArrayBuffer(doc)),
    ...(warnings.length && { warnings }),
  }
}
