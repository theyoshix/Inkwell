/**
 * An exported e-book as one web page, for the preview. It's read back from
 * the finished .epub, in the file's own reading order and with its own style
 * sheet, and set in columns the size of a screen: each column is a page.
 */
import { strFromU8, unzipSync } from 'fflate'

/** The screens an e-book can be previewed on, in CSS pixels. */
export const SCREENS = [
  { id: 'reader', label: 'E-reader', width: 480, height: 640, edge: 40 },
  { id: 'phone', label: 'Phone', width: 360, height: 700, edge: 24 },
] as const

/** A screen. */
export type Screen = (typeof SCREENS)[number]

/** Type sizes a reader might choose, in pixels. */
export const READING_SIZES = [
  { id: 'small', label: 'Small text', px: 14 },
  { id: 'medium', label: 'Medium text', px: 17 },
  { id: 'large', label: 'Large text', px: 22 },
] as const

/** An e-book taken apart for showing. */
export interface EbookPreview {
  /** What each file in reading order is called. The nth is the document's nth `section`. */
  names: string[]
  /** Each file's id in the book: `ch1` is the first chapter's. */
  ids: string[]
  /** Every file's contents, one `section` each. */
  body: string
  css: string
}

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')

/** Read an .epub made by `toEpub`. Its pictures and fonts are written into the page itself. */
export function readEbook(epub: Uint8Array): EbookPreview {
  const files = unzipSync(epub)
  const dataUrl = (name: string, mime: string) => `data:${mime};base64,${btoa(strFromU8(files[`OEBPS/${name}`], true))}`
  const text = (name: string) => strFromU8(files[`OEBPS/${name}`])
  const opf = text('content.opf')
  const items = new Map([...opf.matchAll(/<item id="([^"]+)" href="([^"]+)"/g)].map(([, id, href]) => [id, href]))
  const inside = (html: string, tag: string) => html.slice(html.indexOf(`<${tag}>`) + tag.length + 2, html.lastIndexOf(`</${tag}>`))
  const pages = [...opf.matchAll(/<itemref idref="([^"]+)"/g)].map(([, id]) => ({ id, html: text(items.get(id)!) }))
  const names = pages.map(({ id, html }) => (id === 'title' ? 'Title page' : unescape(inside(html, 'title'))))
  const body = pages
    .map(({ html }) => `<section>${inside(html, 'body').replace(/ src="([^"]+)"/g, (all, name: string) => (files[`OEBPS/${name}`] ? ` src="${dataUrl(name, name.endsWith('.png') ? 'image/png' : 'image/jpeg')}"` : all))}</section>`)
    .join('\n')
  const css = text('style.css').replace(/url\("([^"]+)"\)/g, (all, name: string) => (files[`OEBPS/${name}`] ? `url("${dataUrl(name, 'font/woff')}")` : all))
  return { names, ids: pages.map((p) => p.id), body, css }
}

/** The page the preview's frame shows: the e-book in columns, one to a screen, so pages are a screen's width apart. */
export function ebookDocument({ body, css }: EbookPreview, { width, height, edge }: Screen): string {
  const [w, h] = [width - edge * 2, height - edge * 2]
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>${css}
html { height: 100%; overflow: hidden; background: #ffffff; color: #1a1a1a; }
body { position: absolute; top: ${edge}px; left: ${edge}px; width: ${w}px; height: ${h}px; margin: 0; font-family: Georgia, serif; columns: ${w}px 1; column-gap: ${edge * 2}px; column-fill: auto; overflow-wrap: break-word; orphans: 2; widows: 2; }
body > section { display: flow-root; }
body > section + section { break-before: column; }
h1, h2, h3, h4, h5, h6, .chapter-number, .under-title { break-after: avoid; }
.new-page, .picture-page { break-after: column; }
.picture-page { break-before: column; }
figure.picture img { max-height: ${Math.round(h * 0.9)}px; object-fit: contain; }
figure.picture-page img { max-height: ${h}px; }
.cover img { display: block; margin: 0 auto; max-height: ${h}px; }
</style></head><body>${body}</body></html>`
}
