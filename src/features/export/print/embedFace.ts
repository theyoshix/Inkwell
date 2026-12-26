/**
 * Putting a typeface inside a PDF and drawing with it. The whole file goes
 * in (they're small: each holds one alphabet), and text is written as glyph
 * numbers, with a table back to characters so it can be searched and copied.
 */
import { PDFHexString, PDFName, PDFOperator, PDFOperatorNames, setFontAndSize, type PDFDocument, type PDFRef } from 'pdf-lib'
import type { Face, SetGlyph } from './bookFonts'

const hex4 = (n: number) => n.toString(16).padStart(4, '0')
const utf16 = (text: string) => Array.from({ length: text.length }, (_, i) => hex4(text.charCodeAt(i))).join('')

/** The faces used in one PDF. */
export class EmbeddedFaces {
  private readonly doc: PDFDocument
  private readonly used = new Map<Face, { key: PDFName; ref: PDFRef; glyphs: Map<number, string> }>()

  constructor(doc: PDFDocument) {
    this.doc = doc
  }

  private use(face: Face) {
    let u = this.used.get(face)
    if (!u) this.used.set(face, (u = { key: PDFName.of(`F${this.used.size + 1}`), ref: this.doc.context.nextRef(), glyphs: new Map() }))
    return u
  }

  /** What draws a line of glyphs at a point. `spacing` (points) is added to every space. */
  draw(glyphs: readonly SetGlyph[], x: number, y: number, size: number, spacing = 0): PDFOperator[] {
    const ops = [PDFOperator.of(PDFOperatorNames.BeginText), PDFOperator.of(PDFOperatorNames.MoveText, [x, y].map((n) => n.toFixed(3)))]
    let face: Face | null = null
    let shown = ''
    const flush = () => {
      if (shown) ops.push(PDFOperator.of(PDFOperatorNames.ShowTextAdjusted, [`[${shown}]`]))
      shown = ''
    }
    for (const g of glyphs) {
      const u = this.use(g.face)
      if (g.face !== face) {
        flush()
        face = g.face
        ops.push(setFontAndSize(u.key, size))
      }
      u.glyphs.set(g.glyph, g.text)
      shown += `<${hex4(g.glyph)}>`
      // Moves are in thousandths of the size, and leftwards.
      const move = Math.round((g.after + (g.text === ' ' ? spacing / size : 0)) * -1000)
      if (move) shown += String(move)
    }
    flush()
    ops.push(PDFOperator.of(PDFOperatorNames.EndText))
    return ops
  }

  /** Write the fonts into the file, once everything's drawn, and make them known to every page. */
  finish() {
    const { context } = this.doc
    const fonts: Record<string, PDFRef> = {}
    let n = 0
    for (const [face, { key, ref, glyphs }] of this.used) {
      const f = face.font
      const per = (units: number) => Math.round((units * 1000) / f.unitsPerEm)
      // Six letters and a plus: how a PDF says a font is only part of its typeface.
      const name = PDFName.of(`INK${String.fromCharCode(65 + Math.floor(n / 26), 65 + (n % 26))}A+${face.name}`)
      n++
      const file = context.register(context.flateStream(f.file, { Length1: f.file.length }))
      const descriptor = context.register(
        context.obj({
          Type: 'FontDescriptor', FontName: name, Flags: 4 | (f.italicAngle ? 64 : 0), FontBBox: f.box.map(per), ItalicAngle: f.italicAngle,
          Ascent: per(f.ascent), Descent: per(f.descent), CapHeight: per(f.capHeight), StemV: face.name.includes('Bold') ? 140 : 80, FontFile2: file,
        }),
      )
      const inOrder = [...glyphs].sort((a, b) => a[0] - b[0])
      const descendant = context.register(
        context.obj({
          Type: 'Font', Subtype: 'CIDFontType2', BaseFont: name, CIDToGIDMap: 'Identity', FontDescriptor: descriptor, DW: 0,
          CIDSystemInfo: { Registry: PDFHexString.fromText('Adobe'), Ordering: PDFHexString.fromText('Identity'), Supplement: 0 },
          W: inOrder.flatMap(([g]) => [g, [per(f.advance(g))]]),
        }),
      )
      const map = [
        '/CIDInit /ProcSet findresource begin', '12 dict begin', 'begincmap', '/CMapType 2 def', '/CMapName /Inkwell def',
        '1 begincodespacerange', '<0000> <ffff>', 'endcodespacerange',
        // A block of the table can hold at most a hundred.
        ...Array.from({ length: Math.ceil(inOrder.length / 100) }, (_, i) => inOrder.slice(i * 100, i * 100 + 100)).flatMap((part) => [
          `${part.length} beginbfchar`, ...part.map(([g, text]) => `<${hex4(g)}> <${utf16(text)}>`), 'endbfchar',
        ]),
        'endcmap', 'CMapName currentdict /CMap defineresource pop', 'end', 'end',
      ].join('\n')
      context.assign(ref, context.obj({ Type: 'Font', Subtype: 'Type0', BaseFont: name, Encoding: 'Identity-H', DescendantFonts: [descendant], ToUnicode: context.register(context.flateStream(map)) }))
      fonts[key.decodeText()] = ref
    }
    for (const page of this.doc.getPages()) for (const [key, ref] of Object.entries(fonts)) page.node.setFontDictionary(PDFName.of(key), ref)
  }
}
