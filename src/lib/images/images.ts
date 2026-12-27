/**
 * Card images: cropping, resizing and naming. Images are kept small (a face
 * is 512 px square, a chapter strip 1200 x 300) and stored as WebP inside the
 * project, named after their content so the same picture is stored once.
 */

/** A rectangle of the source image, in its own pixels. */
export interface SourceRect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * The part of an image (`imgW` x `imgH`) shown in a frame of `aspect`
 * (width / height) at `zoom` (1 = the whole frame just covered), centered on
 * `center` (0..1 of the image, clamped so the frame never shows past the edge).
 */
export function coverRect(imgW: number, imgH: number, aspect: number, zoom: number, center: { x: number; y: number }): SourceRect {
  // The largest frame-shaped rectangle that fits in the image, then smaller by the zoom.
  const fitW = Math.min(imgW, imgH * aspect)
  const w = fitW / Math.max(1, zoom)
  const h = w / aspect
  const x = Math.min(imgW - w, Math.max(0, center.x * imgW - w / 2))
  const y = Math.min(imgH - h, Math.max(0, center.y * imgH - h / 2))
  return { x, y, w, h }
}

/** A data URL's bytes and type. */
export function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const comma = dataUrl.indexOf(',')
  const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? 'application/octet-stream'
  const bin = atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return { bytes, mime }
}

/** Bytes as a data URL of type `mime`. */
export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return `data:${mime};base64,${btoa(bin)}`
}

/** A type for an image file's extension ('webp' → 'image/webp'). */
export function mimeForExtension(ext: string): string {
  const e = ext.toLowerCase()
  return e === 'jpg' || e === 'jpeg' ? 'image/jpeg' : e === 'png' ? 'image/png' : e === 'gif' ? 'image/gif' : e === 'webp' ? 'image/webp' : 'application/octet-stream'
}

/** A stable id for an image's content ("img_" + 16 hex digits of its SHA-256). */
export async function imageIdFor(dataUrl: string): Promise<string> {
  const { bytes } = dataUrlToBytes(dataUrl)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as BufferSource))
  return `img_${[...digest.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

/** Load an image from a URL (data URLs included). */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("That file couldn't be read as an image."))
    img.src = src
  })
}

/** Draw `rect` of `img` at `width` x `height` and return it as WebP (PNG where WebP isn't supported). */
export function renderCrop(img: HTMLImageElement, rect: SourceRect, width: number, height: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, width, height)
  const webp = canvas.toDataURL('image/webp', 0.86)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png')
}

/** A size no longer than `max` on either side, keeping its proportions (never enlarged). */
export function fitWithin(w: number, h: number, max: number): { w: number; h: number } {
  const scale = Math.min(1, max / Math.max(w, h, 1))
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) }
}

/**
 * An image made no longer than `max` on either side, as WebP (PNG where WebP
 * isn't supported), with its size: for pictures kept whole, like maps.
 */
export async function shrinkImage(src: string, max: number): Promise<{ data: string; w: number; h: number }> {
  const img = await loadImage(src)
  const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, max)
  return { data: renderCrop(img, { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }, w, h), w, h }
}

/** An image as a JPEG in shades of grey, its own size. */
export const toGray = (src: string): Promise<string> => toJpeg(src, Infinity, true)

/** An image as a JPEG no longer than `side` on either side, on white where it was see-through; in shades of grey if asked. */
export async function toJpeg(src: string, side: number, gray = false): Promise<string> {
  const img = await loadImage(src)
  const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, side)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  if (gray) ctx.filter = 'grayscale(1)'
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.92)
}
