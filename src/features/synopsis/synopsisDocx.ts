import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx'
import type { DocxOptions } from '@/features/export/options'

/** Twentieths of a point in an inch. */
const INCH = 1440

/**
 * A synopsis as a Word document: the book's title, whose it is, then the
 * text, starting on the first page. Page size, font and spacing are those
 * last used to export the book.
 */
export async function synopsisDocx(book: { title: string; author: string }, name: string, text: string, options: DocxOptions): Promise<Uint8Array> {
  const centred = (line: string, bold = false, after = 0) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after }, children: [new TextRun({ text: line, bold })] })
  const author = book.author.trim()
  const doc = new Document({
    title: `${book.title}: ${name}`,
    creator: author || 'Inkwell',
    styles: { default: { document: { run: { font: options.font, size: 24 } } } },
    sections: [
      {
        properties: { page: { size: options.pageSize === 'a4' ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 }, margin: { top: INCH, bottom: INCH, left: INCH, right: INCH } } },
        children: [
          centred(book.title.trim() || 'Untitled', true),
          centred(author ? `${name} by ${author}` : name, false, 240),
          ...text
            .split(/\n+/)
            .map((p) => p.trim())
            .filter(Boolean)
            .map((p) => new Paragraph({ children: [new TextRun(p)], spacing: { line: options.lineSpacing * 240 }, indent: { firstLine: INCH / 2 } })),
        ],
      },
    ],
  })
  return new Uint8Array(await (await Packer.toBlob(doc)).arrayBuffer())
}
