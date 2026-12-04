import { create } from 'zustand'
import type { CardShape } from './shapes'

/** A pending crop, with the promise resolver that answers it. */
export interface CropRequest {
  id: number
  /** The picked image (a data URL). */
  src: string
  shape: CardShape
  title: string
  resolve: (dataUrl: string | null) => void
}

let seq = 0
/** The pending crop, if any. Rendered by CropDialog. */
export const useCropStore = create<{ request: CropRequest | null }>()(() => ({ request: null }))

/**
 * Let the writer frame an image for a card: drag to position, scroll to zoom,
 * with the card's own shape shown. Resolves to the cropped image (WebP data
 * URL: 512 px square, or 1200 x 300 for a chapter `strip`), or null if cancelled.
 *
 * @example const face = await cropImage(dataUrl, 'circle', 'Frame Mira')
 */
export function cropImage(src: string, shape: CardShape, title: string): Promise<string | null> {
  return new Promise((resolve) => useCropStore.setState({ request: { id: ++seq, src, shape, title, resolve } }))
}
