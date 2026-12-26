import type { ExportFile, Manuscript } from './manuscript'
import type { ExportOptions } from './options'

/** Identifier of an export format. */
export type ExportFormatId = 'docx' | 'pdf' | 'print' | 'epub' | 'markdown' | 'text'

/** An export format offered in the Export dialog. */
export interface ExportFormat {
  id: ExportFormatId
  label: string
  /** File extension without the dot (for save-dialog filters). */
  extension: string
  description: string
  /** Produce the file. Writers are imported on demand to keep startup light. */
  write: (m: Manuscript, options: ExportOptions) => Promise<ExportFile>
}

/** All export formats, in the order the dialog lists them. */
export const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: 'docx',
    label: 'Word document (.docx)',
    extension: 'docx',
    description: 'Title page, each chapter on a new page. Page size, font, spacing and header below.',
    write: async (m, o) => (await import('./writers/docx')).toDocx(m, o.docx),
  },
  {
    id: 'pdf',
    label: 'PDF (.pdf)',
    extension: 'pdf',
    description: 'Ready to print or send. Same layout settings as Word; set in Times or Courier.',
    write: async (m, o) => (await import('./writers/pdf')).toPdf(m, o.docx),
  },
  {
    id: 'print',
    label: 'Print book (.pdf)',
    extension: 'pdf',
    description: 'The inside of a paperback, ready for Amazon KDP and other printers: the size of the book, mirrored margins and embedded fonts. The cover is made separately.',
    write: async (m, o) => (await import('./print/printPdf')).toPrintPdf(m, o.print),
  },
  {
    id: 'epub',
    label: 'E-book (.epub)',
    extension: 'epub',
    description: 'EPUB 3 with a table of contents, readable in Apple Books, Kobo, Calibre and most e-readers.',
    write: async (m, o) => (await import('./writers/epub')).toEpub(m, o.epub),
  },
  {
    id: 'markdown',
    label: 'Markdown (.md)',
    extension: 'md',
    description: 'Plain text with formatting marks; good for other writing tools and version control.',
    write: async (m) => (await import('./writers/text')).toMarkdown(m),
  },
  {
    id: 'text',
    label: 'Plain text (.txt)',
    extension: 'txt',
    description: 'No formatting at all.',
    write: async (m) => (await import('./writers/text')).toPlainText(m),
  },
]
