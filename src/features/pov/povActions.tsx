import { newId, type Id } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { useProjectStore } from '@/features/project/projectStore'
import { askText, type MenuEntry } from '@/ui'
import { povChoices, povOf, setPov } from './pov'

const change = (chapterId: Id, entryId: Id | null, sceneKey?: string) =>
  useProjectStore.getState().change((p) => setPov(p, chapterId, entryId, sceneKey), { label: 'change point of view' })

/** Ask for a name, make the character and see the chapter (or scene) through their eyes, in one step to undo. */
async function newCharacter(chapterId: Id, sceneKey?: string): Promise<void> {
  const name = (await askText({ title: 'New character', label: 'Name', placeholder: 'Whose eyes is this seen through?', confirmLabel: 'Add character' }))?.trim()
  if (!name) return
  const id = newId('cx')
  useProjectStore.getState().change(
    (p) => setPov({ ...p, codex: { ...p.codex, [id]: { id, kind: 'character', name, aliases: [], summary: '', fields: {} } } }, chapterId, id, sceneKey),
    { label: 'add a point of view' },
  )
}

/** The menu for choosing whose eyes a chapter, or one scene of it, is seen through. */
export function povMenu(chapterId: Id, sceneKey?: string): MenuEntry[] {
  const { project } = useProjectStore.getState()
  const chapter = project.chapters[chapterId]
  if (!chapter) return []
  const now = povOf(chapter, project.codex, sceneKey)
  const own = povOf(chapter, project.codex)
  const none = sceneKey === undefined ? 'Not set' : own ? `Same as the chapter (${own.name.trim() || 'unnamed'})` : 'Same as the chapter'
  return [
    { kind: 'heading', label: 'Point of view' },
    { label: none, checked: !now, onSelect: () => change(chapterId, null, sceneKey) },
    ...povChoices(project).map(
      (e): MenuEntry => ({
        label: e.name.trim(),
        icon: <CardFace kind={e.kind} name={e.name} image={e.image ? project.images?.[e.image] : undefined} size={18} />,
        checked: now?.id === e.id,
        onSelect: () => change(chapterId, e.id, sceneKey),
      }),
    ),
    { kind: 'separator' },
    { label: 'New character…', onSelect: () => void newCharacter(chapterId, sceneKey) },
  ]
}
