/**
 * Putting things on the research shelf and taking them off: each one undo
 * step. Images are made no larger than `RESEARCH_IMAGE_MAX_SIDE` and stored
 * with the project's other images; one no item shows any more is dropped.
 */
import { usedImagesOnly } from '@/domain/images'
import {
  addResearch,
  attachResearch,
  cleanUrl,
  detachResearch,
  newResearchItem,
  removeResearch,
  updateResearch,
  type ResearchDraft,
} from '@/domain/research'
import type { Id, Project, ResearchItem } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { bytesToDataUrl, imageIdFor, mimeForExtension, shrinkImage } from '@/lib/images/images'
import { openUrl } from '@/lib/platform/openUrl'
import { pickFile } from '@/lib/platform/pickFile'
import { showMessage } from '@/ui'

/** Longest side a research picture is kept at (pixels): enough to study, small enough to save quickly. */
export const RESEARCH_IMAGE_MAX_SIDE = 1600

const IMAGE_TYPES = ['png', 'jpg', 'jpeg', 'webp', 'gif']

const change = (fn: (p: Project) => Project, label: string, key?: string) => useProjectStore.getState().change(fn, { label, key })

/** Put a new item on the shelf. @returns Its id. */
export function addResearchItem(draft: ResearchDraft): Id {
  const item = newResearchItem(draft)
  change((p) => addResearch(p, item), `add ${item.kind === 'image' ? 'an image' : `a ${item.kind}`} to research`)
  return item.id
}

/**
 * Put a link on the shelf, if the address is a web address.
 * @returns Its id, or null when the address isn't one (nothing is added).
 */
export function addResearchLink(address: string, title: string, attachedTo: Id[] = []): Id | null {
  const url = cleanUrl(address)
  return url ? addResearchItem({ kind: 'link', url, text: title, attachedTo }) : null
}

/** Put a picture (a data URL) on the shelf, shrunk to size. Says so if it can't be read. */
async function addImage(src: string, caption: string, attachedTo: Id[]): Promise<Id | null> {
  let image
  try {
    image = await shrinkImage(src, RESEARCH_IMAGE_MAX_SIDE)
  } catch (err) {
    await showMessage({ title: 'Not an image Inkwell can use', message: err instanceof Error ? err.message : String(err) })
    return null
  }
  const id = await imageIdFor(image.data)
  const item = newResearchItem({ kind: 'image', image: id, text: caption, attachedTo })
  change((p) => addResearch({ ...p, images: { ...p.images, [id]: image.data } }, item), 'add an image to research')
  return item.id
}

/** Ask for an image file and put it on the shelf. @returns Its item's id, or null if none was added. */
export async function chooseResearchImage(attachedTo: Id[] = []): Promise<Id | null> {
  const file = await pickFile({ title: 'Choose a picture', filterName: 'Images', extensions: IMAGE_TYPES })
  if (!file) return null
  const ext = file.name.split('.').pop() ?? ''
  return addImage(bytesToDataUrl(file.bytes, mimeForExtension(ext)), '', attachedTo)
}

/** Put an image file (dropped or pasted) on the shelf. Says so if it isn't an image. */
export async function researchImageFromFile(file: File, attachedTo: Id[] = []): Promise<Id | null> {
  if (!file.type.startsWith('image/')) {
    await showMessage({ title: 'Not an image', message: `"${file.name}" isn't an image Inkwell can use. Try a PNG, JPEG, WebP or GIF.` })
    return null
  }
  return addImage(bytesToDataUrl(new Uint8Array(await file.arrayBuffer()), file.type), '', attachedTo)
}

/** Change an item's words (quote, title or caption), source or address. Typing in one item merges into one undo step. */
export function editResearch(id: Id, patch: Partial<Pick<ResearchItem, 'text' | 'source' | 'url'>>): void {
  change((p) => updateResearch(p, id, patch), 'edit research', `research:${id}`)
}

/** Take an item off the shelf (and its picture, unless something else shows it). */
export function deleteResearch(id: Id): void {
  change((p) => {
    const next = removeResearch(p, id)
    return { ...next, images: usedImagesOnly(next) }
  }, 'remove research')
}

/** Attach an item to an entry or chapter. */
export function attachResearchTo(id: Id, targetId: Id): void {
  change((p) => attachResearch(p, id, targetId), 'attach research')
}

/** Detach an item from an entry or chapter (it stays on the shelf). */
export function detachResearchFrom(id: Id, targetId: Id): void {
  change((p) => detachResearch(p, id, targetId), 'detach research')
}

/** Open a link in the writer's browser. Says so if it can't. */
export async function openResearchLink(url: string): Promise<void> {
  try {
    await openUrl(url)
  } catch (err) {
    await showMessage({ title: 'Couldn’t open the link', message: err instanceof Error ? err.message : String(err) })
  }
}
