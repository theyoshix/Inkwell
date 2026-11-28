import { useState } from 'react'
import type { Snapshot } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { docToText } from '@/lib/text/words'
import { askConfirm, askText, Dialog } from '@/ui'
import { useSnapshotStore } from './snapshotStore'
import './snapshots.css'

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** Lists, takes, previews, restores and deletes snapshots of one chapter. */
export function SnapshotsDialog() {
  const chapterId = useSnapshotStore((s) => s.panelChapterId)
  if (!chapterId) return null
  return <SnapshotsPanel key={chapterId} chapterId={chapterId} />
}

function SnapshotsPanel({ chapterId }: { chapterId: string }) {
  const { byChapter, error, take, restore, remove, closePanel } = useSnapshotStore()
  const chapter = useProjectStore((s) => s.project.chapters[chapterId])
  const hasFolder = useProjectStore((s) => s.location !== null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const list = byChapter[chapterId]

  if (!chapter) return null

  const takeNew = async () => {
    const label = await askText({ title: 'Take snapshot', label: 'Label', placeholder: 'e.g. Before the big rewrite', confirmLabel: 'Take snapshot' })
    if (label) await take(chapterId, label)
  }

  const confirmRestore = async (s: Snapshot) => {
    const ok = await askConfirm({
      title: `Restore "${s.label}"?`,
      message: `The chapter's text will be replaced with this ${s.wordCount.toLocaleString()}-word version. Your current text is saved as a snapshot first.`,
      confirmLabel: 'Restore',
    })
    if (ok) {
      await restore(s)
      setPreviewId(null)
    }
  }

  const confirmDelete = async (s: Snapshot) => {
    const ok = await askConfirm({ title: 'Delete snapshot?', message: `"${s.label}" (${when(s.takenAt)}) will be gone for good.`, confirmLabel: 'Delete', danger: true })
    if (ok) await remove(s)
  }

  return (
    <Dialog
      title={`Snapshots · ${chapter.title}`}
      onClose={closePanel}
      width={560}
      actions={<>
        <button onClick={closePanel}>Close</button>
        <button className="primary" onClick={() => void takeNew()}>Take snapshot</button>
      </>}
    >
      {!hasFolder && <p className="muted">This project isn't saved to a folder yet; snapshots are kept until you close the app.</p>}
      {error && <p className="snapshots-error">{error}</p>}
      {!list ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <p className="muted">No snapshots yet. Take one before big edits; you can always come back to it.</p>
      ) : (
        <ul className="snapshots-list">
          {list.map((s) => (
            <li key={s.id} className="snapshot">
              <div className="snapshot-head">
                <div className="snapshot-info">
                  <strong>{s.label}</strong>
                  <span className="muted">{when(s.takenAt)} · {s.wordCount.toLocaleString()} words{s.title !== chapter.title ? ` · was "${s.title}"` : ''}</span>
                </div>
                <button className="icon-btn" onClick={() => setPreviewId(previewId === s.id ? null : s.id)} aria-expanded={previewId === s.id} data-tip="Preview">
                  {previewId === s.id ? 'Hide' : 'View'}
                </button>
                <button className="icon-btn" onClick={() => void confirmRestore(s)} data-tip="Replace the chapter with this version">Restore</button>
                <button className="icon-btn danger" onClick={() => void confirmDelete(s)} aria-label="Delete snapshot" data-tip="Delete">×</button>
              </div>
              {previewId === s.id && <div className="snapshot-preview">{docToText(s.content).trim() || '(empty)'}</div>}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
