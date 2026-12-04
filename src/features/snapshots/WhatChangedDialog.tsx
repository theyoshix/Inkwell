import { useEffect, useMemo, useState } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Dialog, EmptyState } from '@/ui'
import { compareDocs } from './compare'
import { DiffView } from './DiffView'
import { sittingChange, type SittingView } from './sessions'
import { useSnapshotStore } from './snapshotStore'
import { useWhatChangedStore } from './whatChangedStore'

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** What changed this sitting, or in the last one, chapter by chapter. */
export function WhatChangedDialog() {
  const open = useWhatChangedStore((s) => s.open)
  return open ? <WhatChanged /> : null
}

function WhatChanged() {
  const close = useWhatChangedStore((s) => s.close)
  const project = useProjectStore((s) => s.project)
  const byChapter = useSnapshotStore((s) => s.byChapter)
  // Until the writer picks: this sitting once it has changed something, else the last one.
  const [picked, setPicked] = useState<SittingView | null>(null)
  const [shown, setShown] = useState<Id | null>(null)

  // Every chapter's snapshots are needed; load the ones not read yet.
  useEffect(() => {
    for (const id of project.chapterOrder) void useSnapshotStore.getState().load(id)
  }, [project.chapterOrder])
  const loading = project.chapterOrder.some((id) => !byChapter[id])

  const changesIn = useMemo(() => {
    const of = (view: SittingView) =>
      project.chapterOrder.flatMap((id, i) => {
        const chapter = project.chapters[id]
        const list = byChapter[id]
        if (!chapter || !list) return []
        const change = sittingChange(list, chapter.content, view)
        if (!change) return []
        const comparison = compareDocs(change.before, change.after)
        return comparison.identical ? [] : [{ id, number: i + 1, title: chapter.title, since: change.since, comparison }]
      })
    return { this: of('this'), last: of('last') }
  }, [project, byChapter])
  const view: SittingView = picked ?? (changesIn.this.length ? 'this' : 'last')
  const changes = changesIn[view]
  const added = changes.reduce((n, c) => n + c.comparison.addedWords, 0)
  const removed = changes.reduce((n, c) => n + c.comparison.removedWords, 0)

  const pick = (v: SittingView) => {
    setPicked(v)
    setShown(null)
  }
  const write = (id: Id) => {
    close()
    useWorkspaceStore.getState().openChapter(id)
  }

  return (
    <Dialog title="What changed" onClose={close} width={640} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="changes-views" role="group" aria-label="Which sitting">
        <button className={view === 'this' ? 'toggle--on' : ''} aria-pressed={view === 'this'} onClick={() => pick('this')}>
          This sitting
        </button>
        <button className={view === 'last' ? 'toggle--on' : ''} aria-pressed={view === 'last'} onClick={() => pick('last')} data-tip="Each chapter's last sitting before this one">
          Last sitting
        </button>
        {changes.length > 0 && (
          <span className="changes-total">
            {changes.length} {changes.length === 1 ? 'chapter' : 'chapters'} · <span className="diff-added">+{added.toLocaleString()}</span> <span className="diff-removed">−{removed.toLocaleString()}</span> words
          </span>
        )}
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : changes.length === 0 ? (
        <EmptyState title={view === 'this' ? 'Nothing changed yet this sitting' : 'No earlier sitting to show'} compact>
          {view === 'this'
            ? 'Once you change a chapter, what you added and cut shows here.'
            : 'When a sitting first changes a chapter, Inkwell keeps how it stood (in its snapshots), so next time you can see what that sitting did.'}
        </EmptyState>
      ) : (
        <ul className="changes-list">
          {changes.map((c) => (
            <li key={c.id} className="changes-chapter">
              <div className="changes-head">
                <button className="changes-title" aria-expanded={shown === c.id} onClick={() => setShown(shown === c.id ? null : c.id)}>
                  <span aria-hidden>{shown === c.id ? '▾' : '▸'}</span> {c.number} · {c.title}
                </button>
                <span className="changes-words">
                  <span className="diff-added">+{c.comparison.addedWords.toLocaleString()}</span> <span className="diff-removed">−{c.comparison.removedWords.toLocaleString()}</span>
                </span>
                {view === 'last' && <span className="changes-when">{when(c.since)}</span>}
                <button className="icon-btn" onClick={() => write(c.id)} aria-label={`Write ${c.title}`} data-tip="Write">
                  →
                </button>
              </div>
              {shown === c.id && <DiffView comparison={c.comparison} since={view === 'this' ? 'This sitting' : 'That sitting'} />}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
