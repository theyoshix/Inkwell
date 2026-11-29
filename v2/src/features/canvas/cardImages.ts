/**
 * Pictures on cards: an entry's face (cut to its kind's shape) and a chapter's
 * strip. Pick a file, drop one on a card, or paste with a card selected; the
 * writer frames it, and it's stored in the project (see repository.ts).
 */
import type { CodexKind, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, mimeForExtension } from '@/lib/images/images'
import { pickFile } from '@/lib/platform/pickFile'
import { cropImage, showMessage, type CardShape, type MenuEntry } from '@/ui'

/** Each kind's face shape, so kinds read apart at a glance. */
export const KIND_SHAPE: Record<CodexKind, CardShape> = {
  character: 'circle',
  location: 'rounded',
  item: 'diamond',
  faction: 'hexagon',
  lore: 'octagon',
}

const IMAGE_TYPES = ['png', 'jpg', 'jpeg', 'webp', 'gif']

/** A card's shape and name, or null if it's gone. */
function cardInfo(cardId: Id): { shape: CardShape; name: string; image?: Id } | null {
  const { project } = useProjectStore.getState()
  const entry = project.codex[cardId]
  if (entry) return { shape: KIND_SHAPE[entry.kind], name: entry.name, image: entry.image }
  const chapter = project.chapters[cardId]
  return chapter ? { shape: 'strip', name: chapter.title, image: chapter.image } : null
}

/** Frame an image (a data URL) for a card and give it to the card. */
async function frameAndSet(cardId: Id, src: string): Promise<void> {
  const info = cardInfo(cardId)
  if (!info) return
  const framed = await cropImage(src, info.shape, `Frame ${info.name}`)
  if (!framed) return
  useProjectStore.getState().setCardImage(cardId, { id: await imageIdFor(framed), data: framed })
}

/** Ask for an image file and frame it for the card. */
export async function chooseCardImage(cardId: Id): Promise<void> {
  const file = await pickFile({ title: 'Choose an image', filterName: 'Images', extensions: IMAGE_TYPES })
  if (!file) return
  const ext = file.name.split('.').pop() ?? ''
  await frameAndSet(cardId, bytesToDataUrl(file.bytes, mimeForExtension(ext)))
}

/** Frame an image file (dropped or pasted) for the card. Says so if it isn't an image. */
export async function cardImageFromFile(cardId: Id, file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    await showMessage({ title: 'Not an image', message: `"${file.name}" isn't an image Inkwell can use. Try a PNG, JPEG, WebP or GIF.` })
    return
  }
  await frameAndSet(cardId, bytesToDataUrl(new Uint8Array(await file.arrayBuffer()), file.type))
}

/** Take a card's image off. */
export function removeCardImage(cardId: Id): void {
  useProjectStore.getState().setCardImage(cardId, null)
}

/** Menu entries for a card's image: choose (or change) and remove. */
export function cardImageMenu(cardId: Id): MenuEntry[] {
  const info = cardInfo(cardId)
  if (!info) return []
  return [
    { label: info.image ? 'Change image…' : 'Add image…', onSelect: () => void chooseCardImage(cardId) },
    ...(info.image ? [{ label: 'Remove image', onSelect: () => removeCardImage(cardId) }] : []),
  ]
}
