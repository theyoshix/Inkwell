import { useState } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import type { Snippet } from '@/features/search/searchProject'
import { Dialog } from '@/ui'
import { applyRename, type RenameSummary } from './applyRename'
import { leftOutAtFirst, nameTaken, previewRename, renameProblem } from './renameEverywhere'
import { useRenameStore } from './renameStore'
import './rename.css'

/** Most passages shown per chapter or entry; the counts stay exact. */
const SHOWN = 3

const plural = (n: number, word: string, words = `${word}s`) => `${n.toLocaleString()} ${n === 1 ? word : words}`

/** "Rename everywhere": a codex entry's new name, followed through the story and the codex. */
export function RenameDialog() {
  const entryId = useRenameStore((s) => s.entryId)
  // Keyed by the entry, so opening it for another starts afresh.
  return entryId ? <Rename key={entryId} entryId={entryId} /> : null
}

/** One passage, the old name struck through and the new one beside it. */
function Passage({ hit, newName, field }: { hit: Snippet; newName: string; field?: string }) {
  return (
    <li className="rename-passage">
      {field && <span className="rename-field">{field}: </span>}
      {hit.before}
      <del>{hit.match}</del>
      {newName && <ins>{newName}</ins>}
      {hit.after}
    </li>
  )
}

function Rename({ entryId }: { entryId: Id }) {
  const close = useRenameStore((s) => s.close)
  // Read once: the preview is of the text as it was when the dialog opened.
  const [project] = useState(() => useProjectStore.getState().project)
  const [preview] = useState(() => previewRename(project, entryId))
  const [newName, setNewName] = useState('')
  // Left out: everything is in at first, except other entries whose own name holds the old one.
  const [skipped, setSkipped] = useState<ReadonlySet<Id>>(() => new Set(preview ? leftOutAtFirst(preview, entryId) : []))
  const [keepOldName, setKeepOldName] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<RenameSummary | null>(null)
  const [failed, setFailed] = useState('')

  if (!preview) {
    return (
      <Dialog title="Rename everywhere" onClose={close} actions={<button onClick={close}>Close</button>}>
        <p>Give the entry a name first: there’s nothing to follow yet.</p>
      </Dialog>
    )
  }

  const { oldName, chapters, entries } = preview
  const name = newName.trim()
  const problem = renameProblem(oldName, newName)
  const twin = name ? nameTaken(project, entryId, name) : undefined
  const toggle = (id: Id) =>
    setSkipped((s) => {
      const next = new Set(s)
      if (!next.delete(id)) next.add(id)
      return next
    })
  const pickedChapters = chapters.filter((c) => !skipped.has(c.chapterId))
  const pickedEntries = entries.filter((e) => !skipped.has(e.entryId))
  const mentions = pickedChapters.reduce((n, c) => n + c.hits.length, 0)
  const total = chapters.reduce((n, c) => n + c.hits.length, 0)

  const rename = async () => {
    if (problem || busy) return
    setBusy(true)
    setFailed('')
    try {
      const result = await applyRename(
        { entryId, newName: name, entries: pickedEntries.map((e) => e.entryId), keepOldName },
        pickedChapters.map((c) => c.chapterId),
      )
      setDone(result)
    } catch (err) {
      setFailed(`Renaming failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Dialog title={`Renamed to ${name}`} onClose={close} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
        <p className="rename-done" role="status">
          {done.replaced
            ? `“${oldName}” is now “${name}” in ${plural(done.replaced, 'place')} across ${plural(done.chapters, 'chapter')}.`
            : `The entry is now called “${name}”.`}
          {done.chapters > 0 && ' Each changed chapter has a snapshot from just before, under its Snapshots.'}
        </p>
      </Dialog>
    )
  }

  return (
    <Dialog
      title={`Rename “${oldName}” everywhere`}
      onClose={close}
      width={560}
      actions={
        <>
          <button onClick={close}>Cancel</button>
          <button className="primary" disabled={!!problem || busy} onClick={() => void rename()}>
            {busy ? 'Renaming…' : mentions ? `Rename in ${plural(pickedChapters.length, 'chapter')}` : 'Rename'}
          </button>
        </>
      }
    >
      <form
        className="rename"
        onSubmit={(e) => {
          e.preventDefault()
          void rename()
        }}
      >
        <label className="rename-name">
          New name
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={oldName} spellCheck={false} aria-describedby="rename-note" />
        </label>
        <p id="rename-note" className="rename-note muted">
          {twin
            ? `Another ${twin.kind} is already called “${twin.name}”. That’s allowed, but mentions will count for both.`
            : `Whole words in the exact case, so “${oldName}’s” changes too and longer words don’t. Its other names stay as they are.`}
        </p>

        <section className="rename-section" aria-label="In the story">
          <h3>
            In the story <span className="muted">{total ? `${plural(total, 'mention')} in ${plural(chapters.length, 'chapter')}` : 'not named yet'}</span>
          </h3>
          {chapters.length > 0 && (
            <ul className="rename-groups">
              {chapters.map((c) => (
                <li key={c.chapterId} className={skipped.has(c.chapterId) ? 'rename-group rename-group--off' : 'rename-group'}>
                  <label className="rename-group-head">
                    <input type="checkbox" checked={!skipped.has(c.chapterId)} onChange={() => toggle(c.chapterId)} />
                    <span className="rename-group-title">{c.title || 'Untitled'}</span>
                    <span className="muted">{c.hits.length}</span>
                  </label>
                  <ul className="rename-passages">
                    {c.hits.slice(0, SHOWN).map((hit) => (
                      <Passage key={hit.index} hit={hit} newName={name} />
                    ))}
                    {c.hits.length > SHOWN && <li className="rename-more muted">and {plural(c.hits.length - SHOWN, 'more')}</li>}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>

        {entries.length > 0 && (
          <section className="rename-section" aria-label="In the codex">
            <h3>
              In the codex <span className="muted">{plural(entries.length, 'entry', 'entries')}</span>
            </h3>
            <ul className="rename-groups">
              {entries.map((e) => (
                <li key={e.entryId} className={skipped.has(e.entryId) ? 'rename-group rename-group--off' : 'rename-group'}>
                  <label className="rename-group-head">
                    <input type="checkbox" checked={!skipped.has(e.entryId)} onChange={() => toggle(e.entryId)} />
                    <span className="rename-group-title">{e.entryId === entryId ? `${e.name} (its own details)` : e.name}</span>
                    <span className="muted">{e.hits.length}</span>
                  </label>
                  <ul className="rename-passages">
                    {e.hits.slice(0, SHOWN).map((hit, i) => (
                      <Passage key={i} hit={hit} newName={name} field={hit.field} />
                    ))}
                    {e.hits.length > SHOWN && <li className="rename-more muted">and {plural(e.hits.length - SHOWN, 'more')}</li>}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        <label className="rename-keep">
          <input type="checkbox" checked={keepOldName} onChange={(e) => setKeepOldName(e.target.checked)} />
          Keep “{oldName}” as another name, so mentions left as they are still count
        </label>
        {mentions > 0 && <p className="rename-note muted">Each chapter that changes gets a snapshot first, so it can be brought back.</p>}
        {failed && (
          <p className="rename-failed" role="alert">
            {failed}
          </p>
        )}
      </form>
    </Dialog>
  )
}
