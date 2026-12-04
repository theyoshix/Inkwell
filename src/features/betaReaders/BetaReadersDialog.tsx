import { useState } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { Dialog } from '@/ui'
import { addReaderComments, chooseReturnedCopy, namesOf, readersIn, saveReadersCopy, useBetaReadersStore, type PendingComments } from './betaReadersStore'
import './betaReaders.css'

/** Why something failed, in words. */
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** "1 comment", "12 comments". */
const comments = (n: number) => (n === 1 ? '1 comment' : `${n.toLocaleString()} comments`)

/**
 * File → Beta readers…: save a copy readers can comment on but not change,
 * and bring their comments back onto the prose.
 */
export function BetaReadersDialog() {
  const open = useBetaReadersStore((s) => s.open)
  const close = useBetaReadersStore((s) => s.close)
  const pending = useBetaReadersStore((s) => s.pending)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [done, setDone] = useState('')
  if (!open) return null

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setFailed('')
    setDone('')
    try {
      await work()
    } catch (err) {
      setFailed(reason(err))
    } finally {
      setBusy(false)
    }
  }
  const shut = () => {
    setFailed('')
    setDone('')
    close()
  }

  return (
    <Dialog title="Beta readers" onClose={shut} width={540} actions={<button onClick={shut}>Close</button>}>
      <div className="beta-readers">
        <section aria-label="Send a copy">
          <h3 className="beta-readers-head">Send a copy</h3>
          <p className="beta-readers-note muted">
            A Word document of the whole book that readers can comment on but not change. Word and LibreOffice keep the lock; Google Docs ignores it, but its
            comments still come back.
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const where = await saveReadersCopy()
                if (where) setDone(`Saved ${where}`)
              })
            }
          >
            Save a readers’ copy…
          </button>
        </section>

        <section aria-label="Bring back comments">
          <h3 className="beta-readers-head">Bring back comments</h3>
          <p className="beta-readers-note muted">
            Choose a copy a reader sent back. Their comments go on the passages they were on, marked with their name, even if you’ve written more since.
          </p>
          {!pending && (
            <button disabled={busy} onClick={() => void run(async () => void (await chooseReturnedCopy()))}>
              Choose a returned copy…
            </button>
          )}
          {pending && (
            <Returned
              pending={pending}
              busy={busy}
              onAdd={() =>
                void run(async () => {
                  const n = await addReaderComments()
                  setDone(`Added ${comments(n)}. A snapshot of each chapter was taken first.`)
                })
              }
            />
          )}
        </section>

        {failed && (
          <p className="new-project-error" role="alert">
            {failed}
          </p>
        )}
        {done && (
          <p className="beta-readers-done" role="status">
            {done}
          </p>
        )}
      </div>
    </Dialog>
  )
}

/** What a returned copy holds: whose comments, on which chapters, and what can't go back exactly. */
function Returned({ pending, busy, onAdd }: { pending: PendingComments; busy: boolean; onAdd: () => void }) {
  const chapters = useProjectStore((s) => s.project.chapters)
  const order = useProjectStore((s) => s.project.chapterOrder)
  const { placed, unplaced } = pending.placed
  const counts = new Map<string, number>()
  for (const p of placed) counts.set(p.chapterId, (counts.get(p.chapterId) ?? 0) + 1)
  const inexact = placed.filter((p) => !p.exact).length
  return (
    <div className="beta-readers-returned">
      <p className="beta-readers-file">
        <span className="beta-readers-file-name">{pending.fileName}</span>
        <span className="muted">
          {comments(pending.file.comments.length)} from {namesOf(readersIn(pending.file))}
        </span>
      </p>
      {placed.length > 0 && (
        <ul className="beta-readers-chapters">
          {order
            .filter((id) => counts.has(id))
            .map((id) => (
              <li key={id}>
                <span className="beta-readers-chapter">
                  Ch {order.indexOf(id) + 1}: {chapters[id].title || 'Untitled chapter'}
                </span>
                <span className="muted">{comments(counts.get(id)!)}</span>
              </li>
            ))}
        </ul>
      )}
      {inexact > 0 && (
        <p className="beta-readers-note muted">
          {inexact === 1 ? 'One passage has' : `${inexact} passages have`} changed too much to find, so{' '}
          {inexact === 1 ? 'its comment goes' : 'their comments go'} on the chapter’s first word, quoting the passage.
        </p>
      )}
      {unplaced.length > 0 && (
        <p className="beta-readers-note muted">
          {unplaced.length === 1 ? 'One comment is' : `${unplaced.length} comments are`} on the title page or a chapter that isn’t in the book now, so{' '}
          {unplaced.length === 1 ? 'it' : 'they'} can’t be added.
        </p>
      )}
      <div className="beta-readers-actions">
        <button className="primary" disabled={busy || !placed.length} onClick={onAdd}>
          Add {comments(placed.length)}
        </button>
        <button disabled={busy} onClick={() => useBetaReadersStore.setState({ pending: null })}>
          Choose another
        </button>
      </div>
    </div>
  )
}
