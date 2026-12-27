/**
 * Bringing a picture into the book from a file. It keeps the file's own
 * sharpness as far as print needs it, as a JPEG or PNG, which every kind of
 * book file takes.
 */
import type { PictureInfo } from '@/domain/pictures'
import { imageMime } from '@/features/export/options'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, loadImage, mimeForExtension, toJpeg } from '@/lib/images/images'
import { pickFile } from '@/lib/platform/pickFile'
import { showMessage } from '@/ui'

/** The longest side kept: a full page of the largest book is under 3000 dots at 300 to the inch. */
const LONGEST = 3600
/** A file bigger than this is made smaller, to keep the project light to save. */
const HEAVIEST = 8 * 1024 * 1024

/** Whether a JPEG is stored on its side or turned over, with a note to turn it back: browsers heed the note, but a PDF doesn't. */
export function isTurned(bytes: Uint8Array): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return false
  let at = 2
  while (at + 4 <= view.byteLength) {
    const marker = view.getUint16(at)
    const length = view.getUint16(at + 2)
    if (marker === 0xffe1 && at + 18 <= view.byteLength && view.getUint32(at + 4) === 0x45786966) {
      const tiff = at + 10
      const little = view.getUint16(tiff) === 0x4949
      const ifd = tiff + view.getUint32(tiff + 4, little)
      if (ifd + 2 > view.byteLength) return false
      const count = view.getUint16(ifd, little)
      for (let i = 0; i < count; i++) {
        const entry = ifd + 2 + i * 12
        if (entry + 12 > view.byteLength) return false
        if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little) > 1
      }
      return false
    }
    // Past the headers: no such note.
    if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return false
    at += 2 + length
  }
  return false
}

/** Ask for a picture and keep it in the project, ready to go in the text. Null if none was chosen, or it couldn't be read (it says so). */
export async function choosePicture(): Promise<PictureInfo | null> {
  try {
    const file = await pickFile({ title: 'Choose a picture', filterName: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'] })
    if (!file) return null
    const mime = imageMime(file.bytes)
    const whole = bytesToDataUrl(file.bytes, mime ?? mimeForExtension(file.name.split('.').pop() ?? ''))
    let shown = await loadImage(whole)
    let data = whole
    if (!mime || file.bytes.length > HEAVIEST || Math.max(shown.naturalWidth, shown.naturalHeight) > LONGEST || isTurned(file.bytes)) {
      data = await toJpeg(whole, LONGEST)
      shown = await loadImage(data)
    }
    const image = (await imageIdFor(data)).replace(/^img_/, 'pic_')
    useProjectStore.getState().changeProse((p) => (p.images?.[image] ? p : { ...p, images: { ...p.images, [image]: data } }))
    return { image, name: file.name, size: 'text', share: 100, caption: '', alt: '', w: shown.naturalWidth, h: shown.naturalHeight }
  } catch (err) {
    await showMessage({ title: 'That picture couldn’t be added', message: err instanceof Error ? err.message : String(err) })
    return null
  }
}
