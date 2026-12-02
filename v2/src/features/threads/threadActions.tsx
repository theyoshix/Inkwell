import type { Id, PlotThread, Project } from '@/domain/types'
import { REGION_COLORS } from '@/features/canvas/regions'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete, askText, type MenuEntry } from '@/ui'
import { addThread, deleteThread, editThread, toggleThread } from './threads'

/** Change threads as one undo step. */
export const changeThreads = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().updateThreads(fn, { label })

/** The CSS color for a thread (its region tint's token). */
export function threadColor(thread: Pick<PlotThread, 'color'>): string {
  return `var(${REGION_COLORS.find((c) => c.id === thread.color)?.token ?? '--text-muted'})`
}

/** Ask for a name and make a thread, tagging `onto` with it. */
export async function newThread(onto?: { chapterId: Id; sceneKey?: string }): Promise<void> {
  const name = await askText({ title: 'New plot thread', label: 'Name', placeholder: 'The stolen lantern, Mira and Voss…', confirmLabel: 'Add thread' })
  if (!name) return
  changeThreads((p) => {
    const added = addThread(p, name)
    return onto ? toggleThread(added.project, onto.chapterId, added.id, onto.sceneKey) : added.project
  }, 'add a plot thread')
}

/** Right-click on a thread: rename, recolor, take it off here, or delete it. */
export function threadMenu(thread: PlotThread, onto: { chapterId: Id; sceneKey?: string }): MenuEntry[] {
  return [
    {
      label: 'Rename…',
      onSelect: async () => {
        const name = await askText({ title: 'Rename thread', label: 'Name', initial: thread.name, confirmLabel: 'Rename' })
        if (name) changeThreads((p) => editThread(p, thread.id, { name }), 'rename a plot thread')
      },
    },
    { kind: 'heading', label: 'Color' },
    ...REGION_COLORS.filter((c) => c.id !== 'plain').map(
      (c): MenuEntry => ({
        label: c.label,
        icon: <span className="thread-swatch" style={{ background: `var(${c.token})` }} />,
        checked: thread.color === c.id,
        onSelect: () => changeThreads((p) => editThread(p, thread.id, { color: c.id }), 'recolor a plot thread'),
      }),
    ),
    { kind: 'separator' },
    { label: onto.sceneKey === undefined ? 'Take off this chapter' : 'Take off this scene', onSelect: () => changeThreads((p) => toggleThread(p, onto.chapterId, thread.id, onto.sceneKey), 'untag a plot thread') },
    {
      label: 'Delete the thread…',
      danger: true,
      onSelect: async () => {
        if (await askDelete({ title: 'Delete thread', message: `Delete “${thread.name}” and take it off every chapter and scene?`, confirmLabel: 'Delete', danger: true }))
          changeThreads((p) => deleteThread(p, thread.id), 'delete a plot thread')
      },
    },
  ]
}

