/**
 * Draws a printed book's page on a canvas from the shapes of the very glyphs
 * the PDF embeds, each where the PDF has it, so the browser's own text
 * drawing never gets a say.
 */
import type { Face } from '../print/bookFonts'
import type { PrintBook } from '../print/printBook'
import { drawnOrnament } from '../design/ornaments'

const PAPER = '#ffffff'
const INK = '#000000'

const shapes = new WeakMap<Face, Map<number, Path2D>>()

/** A glyph's shape, kept once made: a page has hundreds of the same few. */
function shapeOf(face: Face, glyph: number): Path2D {
  let known = shapes.get(face)
  if (!known) shapes.set(face, (known = new Map()))
  let shape = known.get(glyph)
  if (!shape) known.set(glyph, (shape = new Path2D(face.font.outline(glyph))))
  return shape
}

/** Draw page `index` (from 0), `scale` canvas pixels to the point. Sets the canvas's size. */
export function drawPage(canvas: HTMLCanvasElement, book: PrintBook, index: number, scale: number) {
  canvas.width = Math.round(book.width * scale)
  canvas.height = Math.round(book.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = INK

  for (const { page, x, baseline, size, spacing, glyphs } of book.text) {
    if (page !== index) continue
    let across = x
    for (const { face, glyph, text, width, after } of glyphs) {
      const unit = (size / face.font.unitsPerEm) * scale
      // A font's shapes have up as positive.
      ctx.setTransform(unit, 0, 0, -unit, across * scale, baseline * scale)
      ctx.fill(shapeOf(face, glyph))
      across += (width + after) * size + (text === ' ' ? spacing : 0)
    }
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  for (const { page, x, y, width, thickness } of book.lines) if (page === index) ctx.fillRect(x, y - thickness / 2, width, thickness)
  for (const { page, id, x, y, size } of book.ornaments) {
    const drawn = page === index && drawnOrnament(id)
    if (!drawn) continue
    const unit = drawn.scale * size * scale
    ctx.setTransform(unit, 0, 0, unit, x * scale, y * scale)
    ctx.fill(new Path2D(drawn.path))
  }
}
