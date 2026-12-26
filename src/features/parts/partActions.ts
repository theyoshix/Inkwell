/** What the binder, the outline and the Story menu do with parts, each one undo step. */
import type { Id, Part } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askDelete, askText, type MenuEntry } from '@/ui'
import { addPart, bookSections, movePart, newPart, nextPartTitle, partName, removePart, renamePart, startPartAt, stepChapter } from './parts'

const store = () => useProjectStore.getState()

/** Ask for a new part's name, starting from the next after `before`. */
const askPartTitle = (before: Part | null | undefined) =>
  askText({ title: 'New part', label: 'Title', initial: nextPartTitle(before?.title), confirmLabel: 'Add' })

/** Ask for a name and add a part at the end of the book. */
export async function askNewPart() {
  const title = await askPartTitle(store().project.parts?.at(-1))
  if (title) store().change((p) => addPart(p, newPart(title)), { label: 'add part' })
}

/** Ask for a name and start a part at a chapter. */
export async function askStartPart(chapterId: Id) {
  const title = await askPartTitle(bookSections(store().project).find((s) => s.chapterIds.includes(chapterId))?.part)
  if (title) store().change((p) => startPartAt(p, chapterId, newPart(title)), { label: 'add part' })
}

/** Move a chapter one step up or down, across the edge of a part if it's there. */
export const moveChapterStep = (chapterId: Id, by: -1 | 1) => store().change((p) => stepChapter(p, chapterId, by) ?? p, { label: 'move chapter' })

/** Move a part and its chapters one place up or down. */
export const movePartStep = (partId: Id, by: -1 | 1) => store().change((p) => movePart(p, partId, by) ?? p, { label: 'move part' })

/** The right-click menu of a part's heading. */
export function partMenu(part: Part): MenuEntry[] {
  const { project } = store()
  return [
    { label: 'New chapter in this part', onSelect: () => useWorkspaceStore.getState().openChapter(store().addChapter(undefined, part.id)) },
    {
      label: 'Rename…',
      onSelect: async () => {
        const title = await askText({ title: 'Rename part', label: 'Title', initial: part.title, confirmLabel: 'Rename' })
        if (title) store().change((p) => renamePart(p, part.id, title), { label: 'rename part' })
      },
    },
    { kind: 'separator' },
    { label: 'Move part up', disabled: !movePart(project, part.id, -1), onSelect: () => movePartStep(part.id, -1) },
    { label: 'Move part down', disabled: !movePart(project, part.id, 1), onSelect: () => movePartStep(part.id, 1) },
    { kind: 'separator' },
    {
      label: 'Remove part, keep its chapters…',
      onSelect: async () => {
        const ok = await askDelete({ title: 'Remove part?', message: `“${partName(part)}” goes; its chapters stay where they are in the book.`, confirmLabel: 'Remove' })
        if (ok) store().change((p) => removePart(p, part.id), { label: 'remove part' })
      },
    },
  ]
}
