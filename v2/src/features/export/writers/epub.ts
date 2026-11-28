/**
 * EPUB 3 exporter. An EPUB is a zip with a fixed layout:
 *
 *   mimetype                    "application/epub+zip", first and uncompressed
 *   META-INF/container.xml      points at the package file
 *   OEBPS/content.opf           metadata, manifest, reading order
 *   OEBPS/nav.xhtml             table of contents
 *   OEBPS/cover.xhtml + cover.* cover page and image (only with a cover)
 *   OEBPS/title.xhtml           title page
 *   OEBPS/chapter-N.xhtml       one file per chapter
 *   OEBPS/style.css
 *
 * Zipped with fflate (small, synchronous).
 */
import { strToU8, zipSync, type Zippable } from 'fflate'
import { type Block, type ExportFile, type Inline, type Manuscript } from '../manuscript'
import type { EpubOptions } from '../options'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inlineHtml(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      if (i.kind === 'break') return '<br/>'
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

function blockHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.kind) {
        case 'paragraph':
          return `<p>${inlineHtml(b.inlines)}</p>`
        case 'heading': {
          const level = Math.min(6, Math.max(2, b.level))
          return `<h${level}>${inlineHtml(b.inlines)}</h${level}>`
        }
        case 'quote':
          return `<blockquote>${blockHtml(b.blocks)}</blockquote>`
        case 'list': {
          const tag = b.ordered ? 'ol' : 'ul'
          return `<${tag}>${b.items.map((item) => `<li>${blockHtml(item)}</li>`).join('')}</${tag}>`
        }
        case 'code':
          return `<pre><code>${esc(b.text)}</code></pre>`
        case 'sceneBreak':
          return '<hr class="scene-break"/>'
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
h1 + p, h2 + p, h3 + p, hr + p, .first { text-indent: 0; }
hr.scene-break { border: none; margin: 1.5em 0; text-align: center; }
hr.scene-break::after { content: "* * *"; }
blockquote { margin: 1em 2em; }
.title-page { text-align: center; margin-top: 30%; }
.cover { margin: 0; padding: 0; text-align: center; }
.cover img { max-width: 100%; max-height: 100vh; }
`

/**
 * Build an .epub file. `options.cover` adds a cover image and page.
 * `now` and `id` are injectable for deterministic tests.
 */
export function toEpub(m: Manuscript, options: EpubOptions & { now?: Date; id?: string } = {}): ExportFile {
  const cover = options.cover
  const coverFile = cover ? `cover.${cover.mime === 'image/png' ? 'png' : 'jpg'}` : null
  const id = options.id ?? `urn:uuid:${crypto.randomUUID()}`
  const modified = (options.now ?? new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const chapters = m.chapters.map((ch, n) => ({
    file: `chapter-${n + 1}.xhtml`,
    title: ch.title,
    html: page(ch.title, `${m.includeTitles ? `<h1>${esc(ch.title)}</h1>\n` : ''}${blockHtml(ch.blocks)}`),
  }))

  const titlePage = page(
    m.title,
    `<div class="title-page"><h1>${esc(m.title)}</h1>${m.author ? `<p class="first">by ${esc(m.author)}</p>` : ''}</div>`,
  )
  const nav = page(
    'Contents',
    `<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>\n${chapters
      .map((c) => `<li><a href="${c.file}">${esc(c.title)}</a></li>`)
      .join('\n')}\n</ol></nav>`,
  )
  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="en">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">${esc(id)}</dc:identifier>
    <dc:title>${esc(m.title)}</dc:title>
    ${m.author ? `<dc:creator>${esc(m.author)}</dc:creator>` : ''}
    <dc:language>en</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
    ${coverFile ? '<meta name="cover" content="cover-image"/>' : ''}
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="style" href="style.css" media-type="text/css"/>
${cover && coverFile ? `    <item id="cover-image" href="${coverFile}" media-type="${cover.mime}" properties="cover-image"/>\n    <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>\n` : ''}    <item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>
${chapters.map((c, n) => `    <item id="ch${n + 1}" href="${c.file}" media-type="application/xhtml+xml"/>`).join('\n')}
  </manifest>
  <spine>
${coverFile ? '    <itemref idref="cover"/>\n' : ''}    <itemref idref="title"/>
${chapters.map((_c, n) => `    <itemref idref="ch${n + 1}"/>`).join('\n')}
  </spine>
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
    'OEBPS/style.css': strToU8(CSS),
  }
  for (const c of chapters) files[`OEBPS/${c.file}`] = strToU8(c.html)
  if (cover && coverFile) {
    // Images are already compressed; storing them saves time for no size cost.
    files[`OEBPS/${coverFile}`] = [cover.bytes, { level: 0 }]
    files['OEBPS/cover.xhtml'] = strToU8(page('Cover', `<div class="cover"><img src="${coverFile}" alt="${esc(m.title)}"/></div>`))
  }

  return { fileName: `${m.title}.epub`, mime: 'application/epub+zip', data: zipSync(files) }
}

