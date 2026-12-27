/** What's in an entry's menus: its panel's ⋯, and a right-click on it in the codex. */
import { kindInfo, kindNoun } from '@/domain/kinds'
import { newId, type CodexEntry, type CodexKind, type Id } from '@/domain/types'
import { cardImageMenu } from '@/features/canvas/cardImages'
import { findAppearances } from '@/features/canvas/storyMap'
import { useDialogueStore } from '@/features/dialogue/dialogueStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useRenameStore } from '@/features/rename/renameStore'
import { askText, type MenuEntry } from '@/ui'
import { artMenu } from './artActions'
import { deleteEntry } from './entryActions'
import { useFloatingCards } from './pinnedCards'

/** The things done to an entry now and then, kept off its panel. */
export function entryMenu(entry: CodexEntry): MenuEntry[] {
  const inTheStory = !!findAppearances(useProjectStore.getState().project).byEntry[entry.id]?.length
  return [
    // Typing in the name field changes only the entry; this follows the name into the prose and the codex.
    { label: 'Rename everywhere…', disabled: !entry.name.trim(), onSelect: () => useRenameStore.getState().show(entry.id) },
    ...cardImageMenu(entry.id, 'face picture'),
    ...artMenu(entry.id),
    ...(entry.kind === 'character' ? [{ label: 'Their dialogue…', disabled: !inTheStory, onSelect: () => useDialogueStore.getState().show(entry.id) }] : []),
    { kind: 'separator' },
    { label: 'Delete…', danger: true, onSelect: () => void deleteEntry(entry.id) },
  ]
}

/** Go to an entry's card on the canvas, with its details beside it. */
export function showOnCanvas(id: Id): void {
  const ws = useWorkspaceStore.getState()
  ws.showCanvas()
  ws.focusCard(id)
  ws.inspectEntry(id)
}

/** Open an entry from the codex: at its card on the canvas; anywhere else its card floats over what you're doing. */
export function openFromCodex(id: Id): void {
  if (useWorkspaceStore.getState().view === 'canvas') showOnCanvas(id)
  else useFloatingCards.getState().pin(id)
}

/** A right-click on an entry in the codex: where to open it, another of its kind, then its own menu. */
export function codexRowMenu(entry: CodexEntry): MenuEntry[] {
  return [
    { label: 'Show on the canvas', onSelect: () => showOnCanvas(entry.id) },
    { label: 'Pin card', onSelect: () => useFloatingCards.getState().pin(entry.id) },
    { kind: 'separator' },
    { label: `New ${kindNoun(kindInfo(useProjectStore.getState().project, entry.kind))}`, onSelect: () => void newFromCodex(entry.kind) },
    { kind: 'separator' },
    ...entryMenu(entry),
  ]
}

/** Make an entry from the codex: on the canvas its card is added and named there; elsewhere, asks its name and opens its card. */
export async function newFromCodex(kind: CodexKind): Promise<void> {
  const ws = useWorkspaceStore.getState()
  if (ws.view === 'canvas') return ws.requestAdd(kind)
  const noun = kindNoun(kindInfo(useProjectStore.getState().project, kind))
  const name = await askText({ title: `New ${noun}`, label: 'Name', confirmLabel: 'Add' })
  if (!name?.trim()) return
  const id = newId('cx')
  useProjectStore.getState().upsertCodexEntry({ id, kind, name: name.trim(), aliases: [], summary: '', fields: {} })
  useFloatingCards.getState().pin(id)
}
