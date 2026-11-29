import { describe, expect, it } from 'vitest'
import { bytesToDataUrl, coverRect, dataUrlToBytes, imageIdFor, mimeForExtension } from './images'

describe('coverRect', () => {
  it('covers a square frame from a wide image, centered', () => {
    expect(coverRect(400, 200, 1, 1, { x: 0.5, y: 0.5 })).toEqual({ x: 100, y: 0, w: 200, h: 200 })
  })

  it('zooms in, and never shows past the image edge', () => {
    expect(coverRect(400, 200, 1, 2, { x: 0.5, y: 0.5 })).toEqual({ x: 150, y: 50, w: 100, h: 100 })
    // Centered far left: clamped to the edge.
    expect(coverRect(400, 200, 1, 2, { x: 0, y: 0 })).toEqual({ x: 0, y: 0, w: 100, h: 100 })
    expect(coverRect(400, 200, 1, 2, { x: 1, y: 1 })).toEqual({ x: 300, y: 100, w: 100, h: 100 })
  })

  it('fits a wide strip into a tall image', () => {
    expect(coverRect(200, 400, 4, 1, { x: 0.5, y: 0.5 })).toEqual({ x: 0, y: 175, w: 200, h: 50 })
  })
})

describe('image data', () => {
  it('round-trips bytes through a data URL', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255])
    const url = bytesToDataUrl(bytes, 'image/webp')
    expect(url.startsWith('data:image/webp;base64,')).toBe(true)
    expect(dataUrlToBytes(url)).toEqual({ bytes, mime: 'image/webp' })
    expect(mimeForExtension('JPG')).toBe('image/jpeg')
  })

  it('names an image by its content', async () => {
    const a = bytesToDataUrl(new Uint8Array([1, 2, 3]), 'image/webp')
    const b = bytesToDataUrl(new Uint8Array([1, 2, 4]), 'image/webp')
    expect(await imageIdFor(a)).toMatch(/^img_[0-9a-f]{16}$/)
    expect(await imageIdFor(a)).toBe(await imageIdFor(a))
    expect(await imageIdFor(a)).not.toBe(await imageIdFor(b))
  })
})
