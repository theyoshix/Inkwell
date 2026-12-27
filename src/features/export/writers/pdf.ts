/**
 * PDF exporter, using `pdf-lib`. Loaded on demand by the export dialog.
 *
 * Layout (line breaks, pages) comes from pdfLayout.ts; this file only measures
 * text with the real fonts and draws. It uses the PDF standard fonts (Times
 * and Courier), which every PDF reader has, so nothing is embedded and files
 * stay small. They cover Western European text (WinAnsi); other characters are
 * replaced with "?" and reported as a warning rather than failing the export.
 */
import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib'
import { drawPictures } from '../print/pdfPictures'
import { leftOutPictures, missingPictures, wordsOnly, type ExportFile, type Manuscript } from '../manuscript'
import { headerText, READING_COPY, type DocxOptions } from '../options'
import { INCH, layoutParagraphs, manuscriptLook, manuscriptParagraphs, PDF_PAGE, type LayoutParagraph, type RunStyle } from './pdfLayout'

type FontSet = Record<'regular' | 'bold' | 'italic' | 'boldItalic', PDFFont>

/** Look-alike replacements for characters the standard fonts lack. */
const SUBSTITUTES: Record<string, string> = {
  ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', '\t': ' ',
  '‐': '-', '‑': '-', '−': '-', '′': "'", '″': '"',
  '​': '', '‍': '', '﻿': '', '￼': '',
}

async function fontSet(doc: PDFDocument, serif: boolean): Promise<FontSet> {
  const F = StandardFonts
  const [regular, bold, italic, boldItalic] = await Promise.all(
    (serif
      ? [F.TimesRoman, F.TimesRomanBold, F.TimesRomanItalic, F.TimesRomanBoldItalic]
      : [F.Courier, F.CourierBold, F.CourierOblique, F.CourierBoldOblique]
    ).map((f) => doc.embedFont(f)),
  )
  return { regular, bold, italic, boldItalic }
}

const pick = (set: FontSet, s: RunStyle) => (s.bold ? (s.italic ? set.boldItalic : set.bold) : s.italic ? set.italic : set.regular)

/** Build a .pdf file with the same layout settings as Word export. */
export async function toPdf(manuscript: Manuscript, options: DocxOptions = READING_COPY): Promise<ExportFile> {
  const m = options.pictures ? manuscript : wordsOnly(manuscript)
  const doc = await PDFDocument.create()
  doc.setTitle(m.title)
  if (m.author) doc.setAuthor(m.author)
  doc.setCreator('Inkwell')
  doc.setProducer('Inkwell')

  // Courier for a Courier manuscript; every other choice maps to Times.
  const text = await fontSet(doc, options.font !== 'Courier New')
  const mono = await fontSet(doc, false)
  const fontFor = (s: RunStyle) => pick(s.mono ? mono : text, s)

  // Characters the fonts can draw (the four styles share one encoding).
  const supported = new Set(text.regular.getCharacterSet())
  const missing = new Set<string>()
  const clean = (s: string) =>
    [...s]
      .map((ch) => {
        if (supported.has(ch.codePointAt(0)!)) return ch
        if (ch in SUBSTITUTES) return SUBSTITUTES[ch]
        missing.add(ch)
        return '?'
      })
      .join('')

  const cleanParagraph = (p: LayoutParagraph): LayoutParagraph => ({
    ...p,
    runs: p.runs.map((r) => (r.text === '\n' ? r : { ...r, text: clean(r.text), footnote: r.footnote && cleanParagraph(r.footnote) })),
    marker: p.marker && clean(p.marker),
    ...(p.picture?.under && { picture: { ...p.picture, under: cleanParagraph(p.picture.under) } }),
  })
  const paragraphs = manuscriptParagraphs(m, manuscriptLook(options)).map(cleanParagraph)
  const size = PDF_PAGE[options.pageSize]
  const geometry = { ...size, margin: INCH }
  const { items, rules, pictures, pageCount } = layoutParagraphs(paragraphs, geometry, (t, style, sz) => fontFor(style).widthOfTextAtSize(t, sz))

  const ink = rgb(0, 0, 0)
  const pages = Array.from({ length: pageCount }, () => doc.addPage([size.width, size.height]))
  for (const item of items) {
    const page = pages[item.page]
    const y = size.height - item.baseline
    page.drawText(item.text, { x: item.x, y, size: item.size, font: fontFor(item), color: ink })
    const thickness = Math.max(0.5, item.size / 18)
    if (item.underline) page.drawLine({ start: { x: item.x, y: y - item.size * 0.12 }, end: { x: item.x + item.width, y: y - item.size * 0.12 }, thickness, color: ink })
    if (item.strike) page.drawLine({ start: { x: item.x, y: y + item.size * 0.3 }, end: { x: item.x + item.width, y: y + item.size * 0.3 }, thickness, color: ink })
  }

  for (const rule of rules) {
    const y = size.height - rule.y
    pages[rule.page].drawLine({ start: { x: rule.x, y }, end: { x: rule.x + rule.width, y }, thickness: 0.5, color: ink })
  }

  await drawPictures(doc, pages, pictures, m.images, { width: size.width, height: size.height })
  const plates = new Set(pictures.filter((p) => p.full).map((p) => p.page))

  // Page numbers from the second page on: the manuscript header, or a plain centered number.
  const header = clean(headerText(m.title, m.author))
  pages.forEach((page, i) => {
    if (i === 0 || plates.has(i)) return
    const label = options.header ? `${header}${i + 1}` : String(i + 1)
    const w = text.regular.widthOfTextAtSize(label, 12)
    const x = options.header ? size.width - INCH - w : (size.width - w) / 2
    const y = options.header ? size.height - INCH / 2 - 12 : INCH / 2
    page.drawText(label, { x, y, size: 12, font: text.regular, color: ink })
  })

  const warnings = [...(missing.size
    ? [`The PDF fonts can't show ${[...missing].slice(0, 8).join(' ')}${missing.size > 8 ? ' …' : ''}, so they appear as "?". Word export keeps them.`]
    : []), ...missingPictures(m), ...(options.pictures ? [] : leftOutPictures(manuscript, 'choose “Pictures and new pages” to put them in.'))]
  return { fileName: `${m.title}.pdf`, mime: 'application/pdf', data: await doc.save(), warnings: warnings.length ? warnings : undefined }
}
