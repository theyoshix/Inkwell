import { useMemo, useState } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { DiffView } from '@/features/snapshots/DiffView'
import { askConfirm, askText, Dialog, EmptyState } from '@/ui'
import { compareVersion, wordsIn, type VersionTag } from './versions'
import { deleteVersion, renameVersion, restoreChapterFrom, restoreVersion, tagVersion, useVersionsStore } from './versionsStore'
import './versions.css'

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))
const words = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'word' : 'words'}`
/** "+120" or "−40" words, signed. */
const signed = (n: number) => (n >= 0 ? `+${n.toLocaleString()}` : `−${(-n).toLocaleString()}`)

/**
 * File → Versions…: the whole book kept under a name, to compare with how it
 * is now, bring a chapter back from, or go back to.
 */
export function VersionsDialog() {
  const open = useVersionsStore((s) => s.open)
  return open ? <Versions /> : null
}

function Versions() {
  const close = useVersionsStore((s) => s.close)
  const versions = useVersionsStore((s) => s.versions)
  const error = useVersionsStore((s) => s.error)
  const hasFolder = useProjectStore((s) => s.location !== null)
  const [chosen, setChosen] = useState<Id | null>(null)
  const [failed, setFailed] = useState('')
  const picked = versions?.find((v) => v.id === chosen) ?? null

  const run = async (work: () => Promise<void>) => {
    setFailed('')
    try {
      await work()
    } catch (err) {
      setFailed(reason(err))
    }
  }
  const tag = () =>
    run(async () => {
      const name = await askText({ title: 'Tag this version', label: 'Name', placeholder: 'First draft complete', confirmLabel: 'Tag' })
      if (name === null) return
      setChosen((await tagVersion(name)).id)
    })

  return (
    <Dialog title="Versions" onClose={close} width={640} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="versions">
        <p className="versions-note muted">
          Keep the whole book as it is now under a name, such as “First draft complete”, to compare with later or go back to. Versions stay in the project’s
          versions folder until you delete them.
        </p>
        <div>
          <button className="primary" disabled={!hasFolder} onClick={() => void tag()}>
            Tag this version…
          </button>
        </div>
        {!hasFolder && <p className="versions-note">Save the book in a folder first (File → Save as…).</p>}
        {(error || failed) && (
          <p className="new-project-error" role="alert">
            {failed || error}
          </p>
        )}

        {hasFolder && versions === null && <p className="muted">Looking…</p>}
        {hasFolder && versions?.length === 0 && (
          <EmptyState title="No versions yet" compact>
            Tag one at a milestone, before a big rewrite, or when a draft goes to readers.
          </EmptyState>
        )}
        {versions && versions.length > 0 && (
          <ul className="versions-list" role="listbox" aria-label="Versions">
            {versions.map((v) => (
              <li key={v.id}>
                <button role="option" aria-selected={chosen === v.id} className={chosen === v.id ? 'versions-item versions-item--on' : 'versions-item'} onClick={() => setChosen(chosen === v.id ? null : v.id)}>
                  <span className="versions-name">{v.name}</span>
                  <span className="versions-what muted">
                    {when(v.takenAt)} · {v.project.chapterOrder.length} {v.project.chapterOrder.length === 1 ? 'chapter' : 'chapters'} · {words(wordsIn(v.project))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {picked && <Picked version={picked} run={run} onGone={() => setChosen(null)} />}
      </div>
    </Dialog>
  )
}

/** The chosen version: what's changed since, and what can be done with it. */
function Picked({ version, run, onGone }: { version: VersionTag; run: (work: () => Promise<void>) => Promise<void>; onGone: () => void }) {
  const project = useProjectStore((s) => s.project)
  const changes = useMemo(() => compareVersion(version.project, project), [version, project])
  const [shown, setShown] = useState<Id | null>(null)
  const delta = changes.wordsNow - changes.wordsThen

  const rename = () =>
    run(async () => {
      const name = await askText({ title: 'Rename version', label: 'Name', initial: version.name, confirmLabel: 'Rename' })
      if (name !== null && name.trim() !== version.name) await renameVersion(version.id, name)
    })
  const remove = () =>
    run(async () => {
      // Not something undo can bring back, so it always asks (askDelete is for deletes undo can reverse).
      if (!(await askConfirm({ title: `Delete “${version.name}”?`, message: 'The version is deleted for good. The book as it is now isn’t touched.', confirmLabel: 'Delete', danger: true }))) return
      await deleteVersion(version.id)
      onGone()
    })
  const restore = () =>
    run(async () => {
      const ok = await askConfirm({
        title: `Go back to “${version.name}”?`,
        message: `The book goes back to how it was ${when(version.takenAt)}: chapters, codex, canvas and notes. Ctrl+Z (Edit → Undo) brings back how it is now.`,
        confirmLabel: 'Go back',
      })
      if (ok) restoreVersion(version.id)
    })
  const bringBack = (chapterId: Id, title: string) =>
    run(async () => {
      const ok = await askConfirm({
        title: `Bring back “${title}” from “${version.name}”?`,
        message: 'Its text goes back to how it was in the version. A snapshot of how it is now is taken first.',
        confirmLabel: 'Bring it back',
      })
      if (ok) await restoreChapterFrom(version.id, chapterId)
    })

  return (
    <section className="versions-picked" aria-label={`Since “${version.name}”`}>
      <div className="versions-actions">
        <span className="versions-since">
          Since “{version.name}”:{' '}
          {changes.same ? (
            'no changes'
          ) : (
            <>
              {words(changes.wordsNow)} now,{' '}
              {delta === 0 ? 'the same as then' : <span className={delta > 0 ? 'diff-added' : 'diff-removed'}>{signed(delta)}</span>}
            </>
          )}
        </span>
        <button onClick={() => void rename()}>Rename…</button>
        <button onClick={() => void remove()}>Delete…</button>
        <button disabled={changes.same} onClick={() => void restore()} data-tip="The whole book back to this version (one undo step)">
          Go back to it…
        </button>
      </div>

      {!changes.same && (
        <ul className="changes-list">
          {changes.changed.map((c) => (
            <li key={c.id} className="changes-chapter">
              <div className="changes-head">
                <button className="changes-title" aria-expanded={shown === c.id} onClick={() => setShown(shown === c.id ? null : c.id)}>
                  <span aria-hidden>{shown === c.id ? '▾' : '▸'}</span> {c.number} · {c.title}
                  {c.titleThen !== undefined && <span className="muted"> (was “{c.titleThen}”)</span>}
                </button>
                <span className="changes-words">
                  <span className="diff-added">+{c.comparison.addedWords.toLocaleString()}</span> <span className="diff-removed">−{c.comparison.removedWords.toLocaleString()}</span>
                </span>
                <button className="icon-btn" onClick={() => void bringBack(c.id, c.title)} data-tip="Bring back this chapter as it was in the version">
                  Bring back
                </button>
              </div>
              {shown === c.id && <DiffView comparison={c.comparison} since={`Since “${version.name}”`} />}
            </li>
          ))}
          {changes.added.map((c) => (
            <li key={c.id} className="changes-chapter versions-line">
              {c.number} · {c.title} <span className="muted">· written since</span>
            </li>
          ))}
          {changes.removed.map((c) => (
            <li key={c.id} className="changes-chapter versions-line">
              {c.title} <span className="muted">· in the version only (going back to it brings it back)</span>
            </li>
          ))}
          {changes.reordered && <li className="changes-chapter versions-line muted">Chapters have been moved since.</li>}
        </ul>
      )}
    </section>
  )
}
