import { useMemo, useState } from 'react'
import type { EditorEdit } from '@/domain/types'
import { textBlocks } from '@/features/betaReaders/locate'
import { namesOf } from '@/features/betaReaders/betaReadersStore'
import { placeComments } from '@/features/betaReaders/placeComments'
import { useProjectStore } from '@/features/project/projectStore'
import { chapterDoc } from '@/features/search/searchProject'
import { askConfirm, Dialog } from '@/ui'
import { EditWords } from './EditsBar'
import { findEdit, quoteOf } from './findEdit'
import { editsFor, waiting, waitingByChapter } from './review'
import { acceptWholeBook, chooseEditedCopy, finishReview, rejectEdits, reviewChapter, saveEditorCopy, startReview } from './reviewActions'
import { useReviewStore, type PendingReview } from './reviewStore'
import './editorEdits.css'

const count = (n: number, one: string) => (n === 1 ? `1 ${one}` : `${n.toLocaleString()} ${one}s`)

/** File → Your editor…: send a copy to edit, bring the changes back, and see how the review is going. */
export function EditorDialog() {
  const open = useReviewStore((s) => s.open)
  return open ? <EditorWindow /> : null
}

function EditorWindow() {
  const { close, pending } = useReviewStore()
  const review = useProjectStore((s) => s.project.editorEdits)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [done, setDone] = useState('')

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setFailed('')
    setDone('')
    try {
      await work()
    } catch (err) {
      setFailed(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const acceptAll = async () => {
    const n = waiting(useProjectStore.getState().project).length
    if (!(await askConfirm({ title: `Accept all ${count(n, 'change')}?`, message: 'Every change left in the book is made without going through them. A snapshot of each chapter is taken first.', confirmLabel: 'Accept all' }))) return
    await run(async () => {
      const made = await acceptWholeBook()
      setDone(`Accepted ${count(made, 'change')}.${made < n ? ` ${n - made} couldn’t be found in the text.` : ''}`)
    })
  }
  const stop = async () => {
    const n = waiting(useProjectStore.getState().project).length
    if (n && !(await askConfirm({ title: 'End the review?', message: `${count(n, 'change')} you haven’t decided on will be let go, and the text stays as it is. You can bring the file back again.`, confirmLabel: 'End the review', danger: true }))) return
    finishReview()
  }

  return (
    <Dialog title="Your editor" onClose={close} width={560} actions={<button onClick={close}>Close</button>}>
      {review && <Progress busy={busy} onAcceptAll={() => void acceptAll()} onStop={() => void stop()} />}
      <section className="editor-section" aria-label="Send a copy">
        <h3>Send a copy</h3>
        <p className="muted">A Word document of the whole book with Track Changes already on. Its page layout is the one last used for Word in Export.</p>
        <button
          className={review ? '' : 'primary'}
          disabled={busy}
          onClick={() => void run(async () => {
            const where = await saveEditorCopy()
            if (where) setDone(`Saved ${where}`)
          })}
        >
          Save a copy to edit…
        </button>
      </section>
      <section className="editor-section" aria-label="Bring back changes">
        <h3>Bring back changes</h3>
        <p className="muted">
          Choose the file your editor sent back. You go through the changes one by one in the text, and nothing is changed until you accept it. Comments go in the margins.
        </p>
        {pending ? <Returned pending={pending} busy={busy} onStart={() => void run(startReview)} /> : <button disabled={busy} onClick={() => void run(chooseEditedCopy)}>Choose the edited copy…</button>}
      </section>
      {failed && <p className="editor-failed" role="alert">{failed}</p>}
      {done && <p role="status">{done}</p>}
    </Dialog>
  )
}

/** What a returned file holds, before the review starts. */
function Returned({ pending, busy, onStart }: { pending: PendingReview; busy: boolean; onStart: () => void }) {
  const project = useProjectStore((s) => s.project)
  const { file, fileName } = pending
  const found = useMemo(() => editsFor(project, file), [project, file])
  const notes = useMemo(() => placeComments(project, file).placed.length, [project, file])
  const { edits, titles, elsewhere, known } = found
  const people = [...new Set([...file.edits, ...file.comments].map((e) => e.author))]
  const what = [edits.length && count(edits.length, 'change'), notes && count(notes, 'comment')].filter(Boolean).join(' and ')
  return (
    <div className="editor-returned">
      <p>
        <strong>{fileName}</strong><br />
        <span className="muted">{what || 'Nothing new'} from {namesOf(people)}</span>
      </p>
      {edits.length > 0 && <Chapters rows={waitingByChapter({ ...project, editorEdits: edits })} />}
      {known > 0 && <p className="muted">{count(known, 'change')} from this file {known === 1 ? 'is' : 'are'} in the review already.</p>}
      {elsewhere > 0 && <p className="muted">{count(elsewhere, 'change')} {elsewhere === 1 ? 'is' : 'are'} outside your chapters’ text (on the title page, say, or in a chapter you’ve deleted), so {elsewhere === 1 ? 'it’s' : 'they’re'} left out.</p>}
      {titles.length > 0 && (
        <div>
          <p className="muted">Chapter titles to change yourself, if you agree:</p>
          <ul className="editor-list">
            {titles.map(({ chapterId, to }) => <li key={chapterId}><span className="edits-words"><del>{project.chapters[chapterId].title}</del><ins>{to || 'No title'}</ins></span></li>)}
          </ul>
        </div>
      )}
      {(file.leftOut.formatting || file.leftOut.footnotes) && (
        <p className="muted">Changes to {[file.leftOut.formatting && 'formatting', file.leftOut.footnotes && 'footnotes'].filter(Boolean).join(' and ')} aren’t brought back: look for those in Word.</p>
      )}
      <div className="editor-buttons">
        <button className="primary" disabled={busy || !what} onClick={onStart}>{edits.length || !what ? 'Start the review' : `Add ${what}`}</button>
        <button disabled={busy} onClick={() => useReviewStore.setState({ pending: null })}>Choose another</button>
      </div>
    </div>
  )
}

/** Chapters and how many changes each has; a click opens one, when `onOpen` is there. */
function Chapters({ rows, onOpen }: { rows: { chapterId: string; count: number }[]; onOpen?: (id: string) => void }) {
  const { chapters, chapterOrder } = useProjectStore((s) => s.project)
  return (
    <ul className="editor-list">
      {rows.map(({ chapterId, count: n }) => {
        const inside = <><span className="editor-chapter">{chapterOrder.indexOf(chapterId) + 1}. {chapters[chapterId].title || 'Untitled'}</span><span className="muted">{count(n, 'change')}</span></>
        return <li key={chapterId}>{onOpen ? <button className="editor-row" onClick={() => onOpen(chapterId)}>{inside}</button> : <span className="editor-row">{inside}</span>}</li>
      })}
    </ul>
  )
}

/** The review under way: what's left and where, and the changes whose words are gone. */
function Progress({ busy, onAcceptAll, onStop }: { busy: boolean; onAcceptAll: () => void; onStop: () => void }) {
  const project = useProjectStore((s) => s.project)
  const close = useReviewStore((s) => s.close)
  const rows = waitingByChapter(project)
  const left = rows.reduce((n, r) => n + r.count, 0)
  const total = project.editorEdits?.length ?? 0
  const lost = useMemo(() => rows.flatMap(({ chapterId }) => lostIn(project.chapters[chapterId].content, waiting(project, chapterId))), [project]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="editor-section" aria-label="The review">
      <h3>The review</h3>
      <p className="muted">{left ? `${left.toLocaleString()} of ${count(total, 'change')} left to decide on.` : `You’ve been through ${total === 1 ? 'the one change' : `all ${total.toLocaleString()} changes`}.`}</p>
      {rows.length > 0 && <Chapters rows={rows} onOpen={(id) => { reviewChapter(id); close() }} />}
      {lost.length > 0 && (
        <div className="editor-lost">
          <p className="muted">{lost.length === 1 ? 'One of them isn’t' : `${lost.length} of them aren’t`} in the text as it is now. Make the change yourself if you still want it:</p>
          <ul className="editor-list">
            {lost.map((e) => (
              <li key={e.id} className="editor-row">
                <span className="edits-words">{around(e)[0]}<EditWords quote={quoteOf(e)} insert={e.insert} />{around(e)[1]}</span>
                <button onClick={() => rejectEdits([e.id])}>Dismiss</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="editor-buttons">
        {left > 0 && <button disabled={busy} onClick={onAcceptAll}>Accept all…</button>}
        <button disabled={busy} onClick={onStop}>{left ? 'End the review…' : 'Finish'}</button>
      </div>
    </section>
  )
}

/** The changes whose words aren't in a chapter. */
function lostIn(content: Parameters<typeof chapterDoc>[0], edits: EditorEdit[]): EditorEdit[] {
  const doc = chapterDoc(content)
  if (!doc) return edits
  const blocks = textBlocks(doc, true)
  return edits.filter((e) => !findEdit(blocks, e))
}

/** A few words either side of a change, as they were sent. */
function around({ paras, from, to }: EditorEdit): [string, string] {
  const [before, after] = [paras[0].slice(0, from), paras.at(-1)!.slice(to)]
  return [before.length > 40 ? `…${before.slice(-40)}` : before, after.length > 40 ? `${after.slice(0, 40)}…` : after]
}
