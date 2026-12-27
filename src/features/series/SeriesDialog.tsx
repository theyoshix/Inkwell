import { useState } from 'react'
import type { SeriesInfo } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { isTauri } from '@/lib/platform/env'
import { Dialog } from '@/ui'
import { addBook, makeSeries, moveBookTo, renameSeries } from './seriesActions'
import { useSeriesStore } from './seriesStore'
import './series.css'

/** The Series dialog: make the open book the first of a series, or, in one, its books. */
export function SeriesDialog() {
  const open = useSeriesStore((s) => s.open)
  const series = useProjectStore((s) => s.project.series)
  if (!open) return null
  return series ? <Books series={series} /> : <MakeSeries />
}

/** Why something failed, in words. */
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** Make a series: its name and where its folder goes. The book's own folder is left as it was. */
function MakeSeries() {
  const close = useSeriesStore((s) => s.close)
  const bookTitle = useProjectStore((s) => s.project.title)
  const [title, setTitle] = useState('')
  const [parent, setParent] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const name = title.trim()
  const where = parent && name ? projectRepository.childLocation(parent, name) : null

  const chooseFolder = async () => {
    const dir = await projectRepository.pickFolder('Where should the series folder go?')
    if (dir) setParent(dir)
  }
  const create = async () => {
    if (!name) return setError('Give the series a name.')
    setBusy(true)
    setError('')
    try {
      await makeSeries(name, isTauri ? parent! : 'localStorage')
      close()
    } catch (err) {
      setError(reason(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      title="Make a series"
      onClose={close}
      width={480}
      actions={
        <>
          <button onClick={close}>Cancel</button>
          <button className="primary" disabled={busy || !name || (isTauri && !parent)} onClick={() => void create()}>
            {busy ? 'Making…' : 'Make the series'}
          </button>
        </>
      }
    >
      <form
        className="series"
        onSubmit={(e) => {
          e.preventDefault()
          void create()
        }}
      >
        <p className="series-note muted">
          “{bookTitle}” becomes the first book of a series. Its books share one world: the codex, the links between entries, your kinds of entry and
          link, the research shelf, its calendar and languages, the dictionary and the house style. Each keeps its own chapters, canvas, notes and goals.
        </p>
        <label>
          Series name
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The Lantern Cycle" />
        </label>
        {isTauri ? (
          <label>
            Location
            <span className="new-project-location">
              <button type="button" onClick={() => void chooseFolder()}>
                {parent ? 'Change…' : 'Choose folder…'}
              </button>
              <span className="muted">{where ?? (parent ?? 'No folder chosen yet')}</span>
            </span>
          </label>
        ) : (
          <p className="muted">Browser preview: the series is kept in this browser's storage.</p>
        )}
        <p className="series-note muted">The book is copied into the series’ folder, snapshots and all; its own folder stays as it was.</p>
        {error && (
          <p className="new-project-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}

/** A series' books: open one, put them in order, add one; and the series' name. */
function Books({ series }: { series: SeriesInfo }) {
  const close = useSeriesStore((s) => s.close)
  const openId = useProjectStore((s) => s.project.id)
  const openTitle = useProjectStore((s) => s.project.title)
  const openChapters = useProjectStore((s) => s.project.chapterOrder.length)
  const [name, setName] = useState(series.title)
  const [shown, setShown] = useState(series.title)
  // Renamed from outside (undo): show it.
  if (shown !== series.title) {
    setShown(series.title)
    setName(series.title)
  }
  const [newTitle, setNewTitle] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await work()
      close()
    } catch (err) {
      setError(reason(err))
    } finally {
      setBusy(false)
    }
  }
  const keepName = () => {
    if (name.trim()) renameSeries(name)
    else setName(series.title)
  }

  return (
    <Dialog title={`Series: ${series.title}`} onClose={close} width={520} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="series">
        <label>
          Series name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={keepName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                keepName()
              }
            }}
          />
        </label>

        <section aria-label="Books">
          <h3 className="series-head">Books, in reading order</h3>
          <ol className="series-books">
            {series.books.map((book, i) => {
              const here = book.id === openId
              // The open book as it is now (the list is brought up to date when it's saved).
              const title = (here ? openTitle : book.title).trim() || 'Untitled book'
              const chapters = here ? openChapters : book.chapters.length
              return (
                <li key={book.id} className={here ? 'series-book series-book--open' : 'series-book'}>
                  <span className="series-book-num">{i + 1}</span>
                  <span className="series-book-title">
                    {title}
                    <span className="muted">
                      {' '}
                      {chapters === 1 ? '1 chapter' : `${chapters} chapters`}
                      {here && ' · open'}
                    </span>
                  </span>
                  <button className="icon-btn" disabled={i === 0} aria-label={`Move ${title} earlier`} data-tip="Earlier" onClick={() => moveBookTo(book.id, i - 1)}>
                    ↑
                  </button>
                  <button
                    className="icon-btn"
                    disabled={i === series.books.length - 1}
                    aria-label={`Move ${title} later`}
                    data-tip="Later"
                    onClick={() => moveBookTo(book.id, i + 1)}
                  >
                    ↓
                  </button>
                  {!here && (
                    <button disabled={busy} onClick={() => void run(() => useProjectStore.getState().openBook(book.id))}>
                      Open
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
          <p className="series-note muted">The order is the story’s: a detail that changes in one book still holds in the books after it.</p>
        </section>

        <form
          className="series-add"
          aria-label="Add a book"
          onSubmit={(e) => {
            e.preventDefault()
            if (newTitle.trim()) void run(() => addBook(newTitle))
          }}
        >
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="A new book's title" aria-label="New book's title" />
          <button type="submit" className="primary" disabled={busy || !newTitle.trim()}>
            Add and open it
          </button>
        </form>
        {error && (
          <p className="new-project-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  )
}
