/**
 * A book's design as an e-book has it: the style sheet's rules, and the
 * markup of ornaments and first paragraphs. Sizes are in ems and nothing is
 * coloured, so the reader's own type size and night mode still work.
 */
import { chapterStyle, type BookDesign, type HeadingType } from './bookDesign'
import { drawnOrnament, ornamentBox, type OrnamentId } from './ornaments'

/** The font a design's titles use, when it isn't the reader's own. */
export const EPUB_DISPLAY_FONT = 'Marcellus'

/** What the sizes in {@link HeadingType} are relative to. */
const BODY = 11.5

const headingCss = (t: HeadingType) =>
  [
    `font-size: ${(t.size / BODY).toFixed(2)}em`,
    `font-weight: ${t.bold ? 'bold' : 'normal'}`,
    ...(t.italic ? ['font-style: italic'] : []),
    ...(t.caps ? ['text-transform: uppercase', 'letter-spacing: 0.1em'] : []),
    ...(t.display ? [`font-family: "${EPUB_DISPLAY_FONT}", serif`] : []),
  ].join('; ')

/** The rules a design adds to the e-book's style sheet; none for the plain one. */
export function designCss(design: BookDesign): string {
  const s = chapterStyle(design.style)
  const rules: string[] = []
  if (s.id !== 'plain') rules.push(`h1 { ${headingCss(s.title)}; text-align: ${s.align}; line-height: 1.25; }`)
  if (s.align !== 'center') rules.push(`.title-page, .part-page { text-align: ${s.align}; }`)
  if (design.numbers) rules.push(`.chapter-number { ${headingCss(s.number)}; text-align: ${s.align}; text-indent: 0; line-height: 1.2; margin: ${((3 * BODY) / s.number.size).toFixed(2)}em 0 0; }`, '.chapter-number + h1 { margin-top: 0.4em; }')
  if (s.under) rules.push(`h1.with-ornament { margin-bottom: 0.4em; }`, `.under-title { text-align: ${s.align}; margin: 0 0 1.5em; }`)
  if (design.dropCaps) rules.push(`.drop-cap { float: left; font-size: 3.3em; line-height: 0.85; margin: 0.04em 0.06em 0 0;${s.title.display ? ` font-family: "${EPUB_DISPLAY_FONT}", serif;` : ''} }`)
  if (s.leadIn) rules.push('.lead { font-variant: small-caps; letter-spacing: 0.03em; }')
  return rules.map((r) => `${r}\n`).join('')
}

/** An ornament's drawing, in the colour of the text around it; '' for asterisks. */
export function ornamentSvg(id: OrnamentId): string {
  const drawn = drawnOrnament(id)
  if (!drawn) return ''
  const { viewBox, width, height } = ornamentBox(drawn)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" style="width: ${width}em; height: ${height}em" aria-hidden="true"><path d="${drawn.path}" fill="currentColor"/></svg>`
}
