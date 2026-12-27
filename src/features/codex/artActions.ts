/**
 * An entry's wide art, across the top of its panel: picking it, choosing
 * which slice of it shows, and taking it off. (Its small face is
 * features/canvas/cardImages.ts.) The picture is kept whole, only smaller,
 * so the slice can be changed any time.
 */
import { create } from 'zustand'
import { usedImagesOnly } from '@/domain/images'
import type { CodexEntry, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, mimeForExtension, shrinkImage } from '@/lib/images/images'
import { pickFile } from '@/lib/platform/pickFile'
import { showMessage, type MenuEntry } from '@/ui'

/** Sharp across the widest panel, on a screen with small pixels. */
const LONGEST_SIDE = 1600

/** Whose art is being moved to choose its slice, if anyone's. */
export const useArtStore = create<{ moving: Id | null; move: (id: Id | null) => void }>()((set) => ({
  moving: null,
  move: (moving) => set({ moving }),
}))

/** Where an entry's slice is: 0 is the art's top (or left), 100 its bottom (or right). */
export function artAt(entry: Pick<CodexEntry, 'artAt'>): number {
  const at = entry.artAt
  return typeof at === 'number' && Number.isFinite(at) ? Math.min(100, Math.max(0, at)) : 50
}

/** Change an entry's art (or take it off with null), dropping a picture nothing shows any more. */
function setArt(entryId: Id, art: { id: Id; data: string } | null): void {
  useProjectStore.getState().change(
    (p) => {
      const entry = p.codex[entryId]
      if (!entry) return p
      const { art: _was, artAt: _at, ...rest } = entry
      const next = { ...p, codex: { ...p.codex, [entryId]: art ? { ...rest, art: art.id } : rest }, images: { ...p.images, ...(art && { [art.id]: art.data }) } }
      return { ...next, images: usedImagesOnly(next) }
    },
    { label: art ? 'set art' : 'remove art' },
  )
}

async function setFrom(entryId: Id, src: string): Promise<void> {
  let small: string
  try {
    small = (await shrinkImage(src, LONGEST_SIDE)).data
  } catch (e) {
    return void showMessage({ title: 'Not an image', message: e instanceof Error ? e.message : 'That file couldn’t be read as an image.' })
  }
  setArt(entryId, { id: await imageIdFor(small), data: small })
  // The middle is rarely the best part: straight on to choosing the slice.
  useArtStore.getState().move(entryId)
}

/** Ask for a picture for the top of an entry's panel. */
export async function chooseArt(entryId: Id): Promise<void> {
  const file = await pickFile({ title: 'Choose the art', filterName: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] })
  if (file) await setFrom(entryId, bytesToDataUrl(file.bytes, mimeForExtension(file.name.split('.').pop() ?? '')))
}

/** Use a dropped image file as an entry's art. Says so if it isn't an image. */
export async function artFromFile(entryId: Id, file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    return void showMessage({ title: 'Not an image', message: `"${file.name}" isn't an image Inkwell can use. Try a PNG, JPEG, WebP or GIF.` })
  }
  await setFrom(entryId, bytesToDataUrl(new Uint8Array(await file.arrayBuffer()), file.type))
}

/** Menu entries for an entry's art. */
export function artMenu(entryId: Id): MenuEntry[] {
  const has = !!useProjectStore.getState().project.codex[entryId]?.art
  if (!has) return [{ label: 'Add art across the top…', onSelect: () => void chooseArt(entryId) }]
  return [
    { label: 'Move the art', onSelect: () => useArtStore.getState().move(entryId) },
    { label: 'Change art…', onSelect: () => void chooseArt(entryId) },
    { label: 'Remove art', onSelect: () => setArt(entryId, null) },
  ]
}
