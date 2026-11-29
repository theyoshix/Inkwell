import { useMemo, useState } from 'react'
import type { Snapshot } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { docToText } from '@/lib/text/words'
import { askConfirm, askText, Dialog } from '@/ui'
import { collapseUnchanged, compareDocs } from './compare'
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
  /** Open preview: the snapshot's text, or its differences from the chapter now. */
  const [preview, setPreview] = useState<{ id: string; mode: 'view' | 'compare' } | null>(null)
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
      setPreview(null)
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
                {(['view', 'compare'] as const).map((mode) => {
                  const open = preview?.id === s.id && preview.mode === mode
                  return (
                    <button
                      key={mode}
                      className={open ? 'icon-btn toggle--on' : 'icon-btn'}
                      onClick={() => setPreview(open ? null : { id: s.id, mode })}
                      aria-expanded={open}
                      data-tip={mode === 'view' ? 'Read this version' : 'What changed since this version'}
                    >
                      {mode === 'view' ? 'View' : 'Compare'}
                    </button>
                  )
                })}
                <button className="icon-btn" onClick={() => void confirmRestore(s)} data-tip="Replace the chapter with this version">Restore</button>
                <button className="icon-btn danger" onClick={() => void confirmDelete(s)} aria-label="Delete snapshot" data-tip="Delete">×</button>
              </div>
              {preview?.id === s.id && preview.mode === 'view' && <div className="snapshot-preview">{docToText(s.content).trim() || '(empty)'}</div>}
              {preview?.id === s.id && preview.mode === 'compare' && <SnapshotDiff snapshot={s} chapterId={chapterId} />}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}

/** What changed between a snapshot and the chapter as it is now. */
function SnapshotDiff({ snapshot, chapterId }: { snapshot: Snapshot; chapterId: string }) {
  const current = useProjectStore((s) => s.project.chapters[chapterId]?.content)
  const comparison = useMemo(() => (current ? compareDocs(snapshot.content, current) : null), [snapshot, current])
  if (!comparison) return null
  if (comparison.identical) return <div className="snapshot-preview muted">No changes: the chapter reads exactly like this snapshot.</div>
  return (
    <div className="snapshot-preview snapshot-diff">
      <p className="snapshot-diff-summary">
        Since this snapshot: <span className="diff-added">+{comparison.addedWords.toLocaleString()} words</span>,{' '}
        <span className="diff-removed">−{comparison.removedWords.toLocaleString()} words</span>
      </p>
      {collapseUnchanged(comparison.paragraphs).map((row, i) =>
        'hidden' in row ? (
          <p key={i} className="snapshot-diff-gap">… {row.hidden} unchanged paragraph{row.hidden === 1 ? '' : 's'} …</p>
        ) : (
          <p key={i} className={`snapshot-diff-para snapshot-diff-para--${row.paragraph.kind}`}>
            {row.paragraph.parts.map((part, j) =>
              part.kind === 'same' ? (
                <span key={j}>{part.text}</span>
              ) : part.kind === 'added' ? (
                <ins key={j}>{part.text}</ins>
              ) : (
                <del key={j}>{part.text}</del>
              ),
            )}
          </p>
        ),
      )}
    </div>
  )
}
