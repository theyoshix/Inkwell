/**
 * EPUB 3 exporter. An EPUB is a zip with a fixed layout:
 *
 *   mimetype                    "application/epub+zip", first and uncompressed
 *   META-INF/container.xml      points at the package file
 *   OEBPS/content.opf           metadata, manifest, reading order
 *   OEBPS/nav.xhtml             table of contents
 *   OEBPS/cover.xhtml + cover.* cover page and image (only with a cover)
 *   OEBPS/title.xhtml           title page
 *   OEBPS/<page>.xhtml          the book's other pages before and after the story (copyright.xhtml…)
 *   OEBPS/chapter-N.xhtml       one file per chapter
 *   OEBPS/part-N.xhtml          a part's page, before chapter N (nav.xhtml nests its chapters)
 *   OEBPS/notes.xhtml           the notes, when they go at the end of the book
 *   OEBPS/style.css
 *   OEBPS/*.woff                the titles' font, for a design that has one
 *
 * Notes are linked both ways (`c2-r1` the marker, `c2-n1` the note: chapter
 * 2's first note). At the foot of the page they're EPUB footnotes, which
 * readers show as pop-ups; otherwise endnotes after the chapter or in
 * notes.xhtml.
 *
 * Zipped with fflate (small, synchronous).
 */
import { strToU8, zipSync, type Zippable } from 'fflate'
import { copyrightText, isbnDigits, pagesWith, pageTitle, type BookPageId } from '@/features/bookDetails/bookDetails'
import { dataUrlToBytes } from '@/lib/images/images'
import { missingPictures, picturesIn, platesBefore, textBlocks, type Block, type ExportFile, type Inline, type Manuscript, type PictureBlock } from '../manuscript'
import type { EpubOptions } from '../options'
import { chapterStyle, numberOver, PLAIN_DESIGN, type BookDesign } from '../design/bookDesign'
import { designCss, EPUB_DISPLAY_FONT, ornamentSvg } from '../design/epubDesign'
import { openingOf } from '../design/opening'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A note's marker, from its number in the chapter. */
type NoteRef = (n: number) => string

function inlineHtml(inlines: Inline[], ref: NoteRef): string {
  return inlines
    .map((i) => {
      if (i.kind === 'break') return '<br/>'
      if (i.kind === 'note') return ref(i.n)
      let t = esc(i.text)
      if (i.code) t = `<code>${t}</code>`
      if (i.strike) t = `<s>${t}</s>`
      if (i.underline) t = `<u>${t}</u>`
      if (i.italic) t = `<em>${t}</em>`
      if (i.bold) t = `<strong>${t}</strong>`
      return t
    })
    .join('')
}

/** The least text beside a dropped letter: with less, the next paragraph would run into it. */
const CAP_TEXT = 160

/** A chapter's first paragraph, with its dropped letter and small capitals if the design has them. */
function openingHtml(inlines: Inline[], ref: NoteRef, design: BookDesign): string {
  const length = inlines.reduce((n, i) => n + (i.kind === 'text' ? i.text.length : 0), 0)
  const opening = openingOf(inlines, { dropCap: design.dropCaps && length >= CAP_TEXT, leadIn: chapterStyle(design.style).leadIn })
  if (!opening) return `<p>${inlineHtml(inlines, ref)}</p>`
  const { cap, lead, style, rest } = opening
  const styled = (text: string) => inlineHtml([{ kind: 'text', text, ...style }], ref)
  return `<p>${cap ? `<span class="drop-cap">${styled(cap.mark + cap.letter)}</span>` : ''}${lead ? `<span class="lead">${styled(lead)}</span>` : ''}${inlineHtml(rest, ref)}</p>`
}

/** The id of a picture in chapter `c` (from 1), the chapter's block `n` (from 0): how Layout knows one that's clicked. */
export const pictureId = (c: number, n: number) => `pic-${c}-${n}`

/** A picture's file in the book: a name of its own, and the type its data is. */
function pictureFile(m: Manuscript, id: string): { file: string; mime: string; bytes: Uint8Array } | null {
  const data = m.images?.[id]
  if (!data) return null
  const { bytes, mime } = dataUrlToBytes(data)
  return { file: `${id}.${mime === 'image/png' ? 'png' : 'jpg'}`, mime, bytes }
}

/** Pictures' files by id, and which block of which chapter the blocks are (after `skipped` others). */
interface Placing {
  files: ReadonlyMap<string, { file: string }>
  chapter?: number
  skipped?: number
}

function pictureHtml(p: PictureBlock, { files, chapter, skipped = 0 }: Placing, index: number): string {
  const found = files.get(p.image)
  if (!found) return ''
  const caption = p.size === 'page' ? '' : p.caption.trim()
  return `<figure${chapter ? ` id="${pictureId(chapter, index + skipped)}"` : ''} class="picture picture-${p.size}"><img src="${found.file}" alt="${esc(p.alt.trim())}"${p.size === 'text' ? ` style="width: ${p.share}%"` : ''}/>${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`
}

function blockHtml(blocks: Block[], ref: NoteRef, design: BookDesign, placing: Placing = { files: new Map() }): string {
  const sceneBreak = ornamentSvg(design.ornament)
  return blocks
    .map((b, index) => {
      const inside: Placing = { files: placing.files }
      switch (b.kind) {
        case 'paragraph':
          return `<p>${inlineHtml(b.inlines, ref)}</p>`
        case 'heading': {
          const level = Math.min(6, Math.max(2, b.level))
          return `<h${level}>${inlineHtml(b.inlines, ref)}</h${level}>`
        }
        case 'quote':
          return `<blockquote>${blockHtml(b.blocks, ref, design, inside)}</blockquote>`
        case 'list': {
          const tag = b.ordered ? 'ol' : 'ul'
          return `<${tag}>${b.items.map((item) => `<li>${blockHtml(item, ref, design, inside)}</li>`).join('')}</${tag}>`
        }
        case 'code':
          return `<pre><code>${esc(b.text)}</code></pre>`
        case 'sceneBreak':
          return sceneBreak ? `<div class="scene-break" role="separator">${sceneBreak}</div>` : '<hr class="scene-break"/>'
        case 'picture':
          return pictureHtml(b, placing, index)
        case 'pageBreak':
          return '<div class="new-page"></div>'
      }
    })
    .join('\n')
}

const page = (title: string, body: string) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en">
<head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" href="style.css"/></head>
<body>
${body}
</body>
</html>
`

const CSS = `body { font-family: serif; line-height: 1.5; }
h1 { text-align: center; margin: 3em 0 1.5em; }
p { margin: 0; text-indent: 1.5em; }
h1 + p, h2 + p, h3 + p, hr + p, .scene-break + p, .under-title + p, .first { text-indent: 0; }
hr.scene-break { border: none; }
.scene-break { margin: 1.5em 0; text-align: center; }
hr.scene-break::after { content: "* * *"; }
blockquote { margin: 1em 2em; }
.title-page { text-align: center; margin-top: 30%; }
.part-page { text-align: center; margin-top: 30%; }
.subtitle { font-style: italic; }
.title-page p { text-indent: 0; margin-top: 1em; }
.copyright p { text-indent: 0; margin-bottom: 1em; font-size: 0.85em; }
.dedication, .epigraph { margin: 25% 10% 0; text-align: center; font-style: italic; }
.dedication p, .epigraph p { text-indent: 0; margin-bottom: 1em; }
.cover { margin: 0; padding: 0; text-align: center; }
.cover img { max-width: 100%; max-height: 100vh; }
figure.picture { margin: 1.5em 0; text-align: center; break-inside: avoid; page-break-inside: avoid; }
figure.picture img { max-width: 100%; max-height: 90vh; object-fit: contain; }
figure.picture-text img { height: auto; }
figure.picture-page { margin: 0; page-break-before: always; page-break-after: always; break-before: page; break-after: page; }
figure.picture-page img { max-height: 100vh; }
figcaption { margin-top: 0.5em; font-size: 0.85em; font-style: italic; }
.new-page { height: 0; page-break-after: always; break-after: page; }
.new-page + p { text-indent: 0; }
a.noteref { text-decoration: none; }
sup { font-size: 0.7em; line-height: 0; }
aside.footnote p, .endnotes p { text-indent: 0; }
aside.footnote { font-size: 0.9em; }
.endnotes { margin-top: 2em; font-size: 0.9em; }
.endnotes h2 { font-size: 1em; }
`

/** What readers call each page, where they have a word for it. */
const PAGE_TYPE: Partial<Record<BookPageId, string>> = { copyright: 'copyright-page', dedication: 'dedication', epigraph: 'epigraph', acknowledgements: 'acknowledgments' }

/** Ids of chapter `c`'s note `n` (both from 1): its marker and the note. */
const noteIds = (c: number, n: number) => ({ ref: `c${c}-r${n}`, note: `c${c}-n${n}` })

/** Chapter `c`'s notes as an ordered list of endnotes, each linking back to its marker in `chapterFile` ('' for the same file). */
function endnoteList(c: number, notes: string[], chapterFile: string): string {
  return `<ol>\n${notes
    .map((text, i) => {
      const id = noteIds(c, i + 1)
      return `<li id="${id.note}" epub:type="endnote"><p>${esc(text)} <a href="${chapterFile}#${id.ref}" aria-label="Back to the text">↩</a></p></li>`
    })
    .join('\n')}\n</ol>`
}

/** What follows chapter `c` (from 1): pop-up footnotes, endnotes, or nothing (`book`). */
function chapterNotesHtml(m: Manuscript, c: number, notes: string[]): string {
  if (!notes.length || m.notes === 'book') return ''
  if (m.notes === 'chapter') return `\n<section class="endnotes" epub:type="endnotes"><h2>Notes</h2>\n${endnoteList(c, notes, '')}\n</section>`
  return notes
    .map((text, i) => {
      const id = noteIds(c, i + 1)
      return `\n<aside id="${id.note}" class="footnote" epub:type="footnote"><p><a href="#${id.ref}">${i + 1}.</a> ${esc(text)}</p></aside>`
    })
    .join('')
}

/**
 * Build an .epub file. `options.cover` adds a cover image and page.
 * `options.design` is how chapters look, and `options.displayFonts` the files
 * its titles' font is in. `now` and `id` are injectable for deterministic tests.
 */
export function toEpub(m: Manuscript, options: EpubOptions & { design?: BookDesign; now?: Date; id?: string } = {}): ExportFile {
  const cover = options.cover
  const design = options.design ?? PLAIN_DESIGN
  const { under } = chapterStyle(design.style)
  const fonts = options.displayFonts ?? []
  /** A chapter's heading: its number, title and ornament, as far as the design has them. */
  const heading = (title: string, number: string | null = null) =>
    `${number ? `<p class="chapter-number">${number}</p>\n` : ''}<h1${under ? ' class="with-ornament"' : ''}>${esc(title)}</h1>\n${under ? `<div class="under-title">${ornamentSvg(under)}</div>\n` : ''}`
  const coverFile = cover ? `cover.${cover.mime === 'image/png' ? 'png' : 'jpg'}` : null
  const isbn = isbnDigits(m.matter?.isbnEbook ?? '')
  const id = isbn ? `urn:isbn:${isbn}` : options.id ?? `urn:uuid:${crypto.randomUUID()}`
  const modified = (options.now ?? new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const notesFile = m.notes === 'book' && m.chapters.some((ch) => ch.notes.length) ? 'notes.xhtml' : null
  const pictures = new Map([...new Set(picturesIn(m).map((p) => p.image))].flatMap((id) => {
    const file = pictureFile(m, id)
    return file ? [[id, file] as const] : []
  }))
  const chapters = m.chapters.map((ch, n) => {
    const c = n + 1
    const ref: NoteRef = (k) => {
      const id = noteIds(c, k)
      return `<a id="${id.ref}" class="noteref" epub:type="noteref" href="${notesFile ?? ''}#${id.note}"><sup>${k}</sup></a>`
    }
    // Titles off: chapters still have a file each, so each still opens.
    const plates = platesBefore(ch.blocks)
    const html = (from: number, to?: number) => blockHtml(ch.blocks.slice(from, to), ref, design, { files: pictures, chapter: c, skipped: from })
    // The first paragraph, under any pictures the chapter opens with.
    const at = ch.blocks.findIndex((b) => b.kind !== 'picture')
    const start = ch.blocks[at]
    const text = start?.kind === 'paragraph' && !ch.backMatter ? [html(plates, at), openingHtml(start.inlines, ref, design), html(at + 1)].filter(Boolean).join('\n') : html(plates)
    return {
      file: `chapter-${c}.xhtml`,
      title: ch.title,
      backMatter: ch.backMatter,
      part: m.includeTitles && ch.startsPart ? { file: `part-${c}.xhtml`, id: `part${c}`, title: ch.startsPart, html: page(ch.startsPart, `<section class="part-page" epub:type="part"><h1>${esc(ch.startsPart)}</h1></section>`) } : null,
      html: page(ch.title, `${html(0, plates)}${m.includeTitles || ch.backMatter ? heading(ch.title, numberOver(ch, design)) : ''}${text}${chapterNotesHtml(m, c, ch.notes)}`),
    }
  })
  const notesPage = notesFile
    ? page(
        'Notes',
        `<section class="endnotes" epub:type="endnotes">${heading('Notes')}${m.chapters
          .map((ch, n) => (ch.notes.length ? `<h2>${esc(ch.title)}</h2>\n${endnoteList(n + 1, ch.notes, `chapter-${n + 1}.xhtml`)}` : ''))
          .filter(Boolean)
          .join('\n')}\n</section>`,
      )
    : null

  const titlePage = page(
    m.title,
    `<div class="title-page"><h1>${esc(m.title)}</h1>${m.matter?.subtitle?.trim() ? `<p class="subtitle">${esc(m.matter.subtitle.trim())}</p>` : ''}${m.author ? `<p class="first">by ${esc(m.author)}</p>` : ''}${m.matter?.publisher?.trim() ? `<p>${esc(m.matter.publisher.trim())}</p>` : ''}</div>`,
  )
  /** The book's own pages: before the story they have no title showing. */
  const pages = (place: 'front' | 'back') =>
    pagesWith(m.matter, place).map(({ page: p, text }) => {
      const title = pageTitle(p, m.author)
      const type = PAGE_TYPE[p.id]
      const body = blockHtml(textBlocks(p.id === 'copyright' ? copyrightText(m.matter, 'ebook') : text), () => '', design)
      return { id: `page-${p.id}`, file: `${p.id}.xhtml`, title, html: page(title, `<section class="${p.id}"${type ? ` epub:type="${type}"` : ''}>${place === 'back' ? heading(title) : ''}${body}</section>`) }
    })
  const front = pages('front')
  const back = pages('back')
  const manifestPages = [...front, ...back].map((p) => `    <item id="${p.id}" href="${p.file}" media-type="application/xhtml+xml"${p.html.includes('<svg') ? ' properties="svg"' : ''}/>\n`).join('')
  const spine = (list: typeof front) => list.map((p) => `    <itemref idref="${p.id}"/>\n`).join('')
  // The contents: chapters under their part; back matter after the last one stands on its own again.
  const entry = (c: { file: string; title: string }, inner = '') => `<li><a href="${c.file}">${esc(c.title)}</a>${inner}</li>`
  const contents: { head: { file: string; title: string } | null; chapters: typeof chapters }[] = []
  for (const c of chapters) {
    if (c.part || c.backMatter || !contents.length) contents.push({ head: c.part, chapters: [] })
    contents[contents.length - 1].chapters.push(c)
  }
  const nav = page(
    'Contents',
    `<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>\n${contents
      .map(({ head, chapters: list }) => {
        const items = list.map((c) => entry(c)).join('\n')
        return head ? entry(head, `\n<ol>\n${items}\n</ol>`) : items
      })
      .join('\n')}${notesFile ? `\n<li><a href="${notesFile}">Notes</a></li>` : ''}${back.map((p) => `\n${entry(p)}`).join('')}\n</ol></nav>`,
  )
  /** Pages with drawings in them have to say so. */
  const drawn = (html: string) => (html.includes('<svg') ? ' properties="svg"' : '')
  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="en">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">${esc(id)}</dc:identifier>
    <dc:title>${esc(m.title)}</dc:title>
    ${m.author ? `<dc:creator>${esc(m.author)}</dc:creator>` : ''}
    ${m.matter?.publisher?.trim() ? `<dc:publisher>${esc(m.matter.publisher.trim())}</dc:publisher>` : ''}
    ${m.matter?.description ? `<dc:description>${esc(m.matter.description)}</dc:description>` : ''}
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
    ${coverFile ? '<meta name="cover" content="cover-image"/>' : ''}
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="style" href="style.css" media-type="text/css"/>
${cover && coverFile ? `    <item id="cover-image" href="${coverFile}" media-type="${cover.mime}" properties="cover-image"/>\n    <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>\n` : ''}    <item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>
${manifestPages}${fonts.map((f, i) => `    <item id="font-${i + 1}" href="${f.name}" media-type="application/font-woff"/>\n`).join('')}${chapters.map((c, n) => `${c.part ? `    <item id="${c.part.id}" href="${c.part.file}" media-type="application/xhtml+xml"/>\n` : ''}    <item id="ch${n + 1}" href="${c.file}" media-type="application/xhtml+xml"${drawn(c.html)}/>`).join('\n')}
${[...pictures].map(([id, p]) => `    <item id="${id}" href="${p.file}" media-type="${p.mime}"/>\n`).join('')}${notesFile ? `    <item id="notes" href="${notesFile}" media-type="application/xhtml+xml"${drawn(notesPage ?? '')}/>\n` : ''}  </manifest>
  <spine>
${coverFile ? '    <itemref idref="cover"/>\n' : ''}    <itemref idref="title"/>
${spine(front)}${chapters.map((c, n) => `${c.part ? `    <itemref idref="${c.part.id}"/>\n` : ''}    <itemref idref="ch${n + 1}"/>`).join('\n')}
${notesFile ? '    <itemref idref="notes"/>\n' : ''}${spine(back)}  </spine>
</package>
`
  const container = `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`
  // Insertion order is zip order: mimetype must come first, stored without compression.
  const files: Zippable = {
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': strToU8(container),
    'OEBPS/content.opf': strToU8(opf),
    'OEBPS/nav.xhtml': strToU8(nav),
    'OEBPS/title.xhtml': strToU8(titlePage),
    'OEBPS/style.css': strToU8(fonts.map((f) => `@font-face { font-family: "${EPUB_DISPLAY_FONT}"; src: url("${f.name}"); unicode-range: ${f.range}; }\n`).join('') + CSS + designCss(design)),
  }
  for (const f of fonts) files[`OEBPS/${f.name}`] = [f.bytes, { level: 0 }]
  for (const c of chapters) {
    if (c.part) files[`OEBPS/${c.part.file}`] = strToU8(c.part.html)
    files[`OEBPS/${c.file}`] = strToU8(c.html)
  }
  for (const p of [...front, ...back]) files[`OEBPS/${p.file}`] = strToU8(p.html)
  if (notesFile && notesPage) files[`OEBPS/${notesFile}`] = strToU8(notesPage)
  for (const p of pictures.values()) files[`OEBPS/${p.file}`] = [p.bytes, { level: 0 }]
  if (cover && coverFile) {
    // Images are already compressed; storing them saves time for no size cost.
    files[`OEBPS/${coverFile}`] = [cover.bytes, { level: 0 }]
    files['OEBPS/cover.xhtml'] = strToU8(page('Cover', `<div class="cover"><img src="${coverFile}" alt="${esc(m.title)}"/></div>`))
  }

  const noAlt = new Set(picturesIn(m).filter((p) => !p.alt.trim()).map((p) => p.name || 'a picture'))
  const warnings = [...missingPictures(m), ...(noAlt.size ? [`No description for people who can’t see it: ${[...noAlt].join(', ')}. Click a picture in Layout to write one.`] : [])]
  return { fileName: `${m.title}.epub`, mime: 'application/epub+zip', data: zipSync(files), ...(warnings.length && { warnings }) }
}

