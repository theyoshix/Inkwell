/**
 * Map mode: a region with a map as its background, cards placed over it.
 * The map is kept whole (no framing), made no larger than `MAP_MAX_SIDE`,
 * stored with the project's other images, and the region takes its
 * proportions (resizing keeps them).
 */
import type { CanvasRegion, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, mimeForExtension, shrinkImage } from '@/lib/images/images'
import { pickFile } from '@/lib/platform/pickFile'
import { showMessage, type MenuEntry } from '@/ui'
import { REGION_MIN } from './regions'

/** Longest side a map is kept at (pixels): sharp enough zoomed in, small enough to save quickly. */
export const MAP_MAX_SIDE = 2400

const IMAGE_TYPES = ['png', 'jpg', 'jpeg', 'webp', 'gif']

/**
 * A region's size for a map of `imgW` x `imgH`: its width kept, its height
 * from the map's proportions, then made larger if that's below the smallest
 * region (never smaller, never distorted).
 */
export function mapRegionSize(size: { w: number; h: number }, imgW: number, imgH: number): { w: number; h: number } {
  const ratio = imgH / Math.max(imgW, 1)
  let w = Math.max(size.w, REGION_MIN.w)
  let h = w * ratio
  if (h < REGION_MIN.h) {
    h = REGION_MIN.h
    w = h / ratio
  }
  return { w: Math.round(w), h: Math.round(h) }
}

/** Give a region a map from an image (a data URL). */
async function setMap(regionId: Id, src: string): Promise<void> {
  const region = useProjectStore.getState().project.regions?.[regionId]
  if (!region) return
  let map
  try {
    map = await shrinkImage(src, MAP_MAX_SIDE)
  } catch (err) {
    await showMessage({ title: 'Not a map Inkwell can use', message: err instanceof Error ? err.message : String(err) })
    return
  }
  useProjectStore.getState().setRegionMap(regionId, { id: await imageIdFor(map.data), data: map.data }, mapRegionSize(region.size, map.w, map.h))
}

/** Ask for an image file and make it the region's map. */
export async function chooseRegionMap(regionId: Id): Promise<void> {
  const file = await pickFile({ title: 'Choose a map', filterName: 'Images', extensions: IMAGE_TYPES })
  if (!file) return
  const ext = file.name.split('.').pop() ?? ''
  await setMap(regionId, bytesToDataUrl(file.bytes, mimeForExtension(ext)))
}

/** Make an image file (dropped or pasted) the region's map. Says so if it isn't an image. */
export async function regionMapFromFile(regionId: Id, file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    await showMessage({ title: 'Not an image', message: `"${file.name}" isn't an image Inkwell can use. Try a PNG, JPEG, WebP or GIF.` })
    return
  }
  await setMap(regionId, bytesToDataUrl(new Uint8Array(await file.arrayBuffer()), file.type))
}

/** Menu entries for a region's map: add (or change), how strongly it shows, remove. */
export function regionMapMenu(region: CanvasRegion): MenuEntry[] {
  const store = useProjectStore.getState()
  if (!region.map) return [{ label: 'Add a map…', onSelect: () => void chooseRegionMap(region.id) }]
  const full = region.mapStrength === 'full'
  return [
    { label: 'Change map…', onSelect: () => void chooseRegionMap(region.id) },
    { label: 'Fade the map', checked: !full, onSelect: () => store.updateRegion(region.id, { mapStrength: full ? 'faded' : 'full' }) },
    { label: 'Remove map', onSelect: () => store.setRegionMap(region.id, null) },
  ]
}
