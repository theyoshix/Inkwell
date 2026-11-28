import { useState, type MouseEvent } from 'react'
import type { Chapter, ChapterStatus } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askConfirm, askText, openContextMenu } from '@/ui'
import './binder.css'

/** Chapter list: click to open, drag to reorder. Always visible. */
export function Binder() {
  const project = useProjectStore((s) => s.project)
  const addChapter = useProjectStore((s) => s.addChapter)
  const moveChapter = useProjectStore((s) => s.moveChapter)
  const activeId = useWorkspaceStore((s) => s.activeChapterId)
  const view = useWorkspaceStore((s) => s.view)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  const chapterMenu = (e: MouseEvent, c: Chapter, index: number) => {
    const { updateChapter, deleteChapter } = useProjectStore.getState()
    const statuses: ChapterStatus[] = ['draft', 'revising', 'done']
    openContextMenu(e, [
      { label: 'Open', onSelect: () => openChapter(c.id) },
      {
        label: 'Rename…',
        onSelect: async () => {
          const title = await askText({ title: 'Rename chapter', label: 'Title', initial: c.title, confirmLabel: 'Rename' })
          if (title) updateChapter(c.id, { title })
        },
      },
      { kind: 'separator' },
      { kind: 'heading', label: 'Status' },
      ...statuses.map((status) => ({
        label: status[0].toUpperCase() + status.slice(1),
        checked: c.status === status,
        onSelect: () => updateChapter(c.id, { status }),
      })),
      { kind: 'separator' },
      { label: 'Move up', disabled: index === 0, onSelect: () => moveChapter(c.id, index - 1) },
      { label: 'Move down', disabled: index === project.chapterOrder.length - 1, onSelect: () => moveChapter(c.id, index + 1) },
      { kind: 'separator' },
      {
        label: 'Delete chapter…',
        danger: true,
        onSelect: async () => {
          const ok = await askConfirm({
            title: 'Delete chapter?',
            message: `"${c.title}" and its ${c.wordCount.toLocaleString()} words will be removed from the project.`,
            confirmLabel: 'Delete',
            danger: true,
          })
          if (ok) deleteChapter(c.id)
        },
      },
    ])
  }

  const total = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)

  return (
    <nav className="binder" aria-label="Chapters">
      <div className="binder-head">
        <span>Chapters</span>
        <button className="icon-btn" data-tip="New chapter" onClick={() => openChapter(addChapter())}>+</button>
      </div>
      <ol className="binder-list">
        {project.chapterOrder.map((id, index) => {
          const c = project.chapters[id]
          const isActive = view === 'write' && id === activeId
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDragId(id)}
              onDragOver={(e) => { e.preventDefault(); setDropIndex(index) }}
              onDrop={() => { if (dragId) moveChapter(dragId, index); setDragId(null); setDropIndex(null) }}
              onDragEnd={() => { setDragId(null); setDropIndex(null) }}
              className={[
                'binder-item',
                isActive && 'binder-item--active',
                dropIndex === index && dragId !== id && 'binder-item--drop',
              ].filter(Boolean).join(' ')}
              onClick={() => openChapter(id)}
              data-tip={c.synopsis || undefined}
              onContextMenu={(e) => chapterMenu(e, c, index)}
            >
              <span className={`status-dot status-dot--${c.status}`} aria-label={c.status} />
              <span className="binder-title">{c.title}</span>
              <span className="binder-count">{c.wordCount.toLocaleString()}</span>
            </li>
          )
        })}
      </ol>
      <div className="binder-foot">{total.toLocaleString()} words · Ctrl+K to jump</div>
    </nav>
  )
}
