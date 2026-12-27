/**
 * Pictures in a PDF, drawn where the page engine put them.
 */
import type { PDFDocument, PDFImage, PDFPage } from 'pdf-lib'
import { dataUrlToBytes } from '@/lib/images/images'
import type { PlacedPicture } from '../writers/pdfLayout'

/** Where a full picture goes to cover a page, from the page's corner: as large as it must be, with what's over cut off evenly. */
export function covering(picture: { w: number; h: number }, page: { width: number; height: number }) {
  const scale = Math.max(page.width / picture.w, page.height / picture.h)
  const [width, height] = [picture.w * scale, picture.h * scale]
  return { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height }
}

/**
 * Draw pictures on a PDF's pages. Each picture's data goes in once, however
 * often it's used; one without data is left blank.
 * @param sheet The size of the PDF's pages; a full picture covers all of it.
 * @param at Moves a page's pictures by this much (a book with bleed has its pages a little in from the sheet's corner).
 * @param change What to do to a picture's data first (take its color out).
 */
export async function drawPictures(
  doc: PDFDocument,
  pages: PDFPage[],
  pictures: readonly PlacedPicture[],
  images: Record<string, string> | undefined,
  sheet: { width: number; height: number },
  at: (page: number) => { x: number; y: number } = () => ({ x: 0, y: 0 }),
  change: (dataUrl: string) => string | Promise<string> = (d) => d,
): Promise<void> {
  const known = new Map<string, PDFImage>()
  for (const p of pictures) {
    let image = known.get(p.image)
    if (!image) {
      const data = images?.[p.image]
      if (!data) continue
      const { bytes, mime } = dataUrlToBytes(await change(data))
      image = mime === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes)
      known.set(p.image, image)
    }
    const box = p.full ? covering({ w: image.width, h: image.height }, sheet) : { x: p.x + at(p.page).x, y: p.y + at(p.page).y, width: p.width, height: p.height }
    // A PDF measures from the foot of the page.
    pages[p.page].drawImage(image, { x: box.x, y: sheet.height - box.y - box.height, width: box.width, height: box.height })
  }
}
