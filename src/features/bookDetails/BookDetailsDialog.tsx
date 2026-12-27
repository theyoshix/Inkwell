import type { BookDetails, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Dialog } from '@/ui'
import { BOOK_PAGES, isbnDigits, setDetails, usualCopyright, type BookPage } from './bookDetails'
import { useBookDetailsStore } from './bookDetailsStore'
import { CoverPicker } from './CoverPicker'
import './bookDetails.css'

/** File → Book details…: the title, author and cover, and the pages before and after the story. Changes are kept as they're made. */
export function BookDetailsDialog() {
  const open = useBookDetailsStore((s) => s.open)
  return open ? <DetailsWindow /> : null
}

function DetailsWindow() {
  const project = useProjectStore((s) => s.project)
  const change = useProjectStore((s) => s.change)
  const close = useBookDetailsStore((s) => s.close)
  const details = project.bookDetails ?? {}

  const edit = (fn: (p: Project) => Project, key: string) => change(fn, { label: 'edit book details', key: `book:${key}` })
  const set = (field: Exclude<keyof BookDetails, 'cover'>, value: string) => edit((p) => setDetails(p, { [field]: value }), field)
  const text = (field: 'subtitle' | 'publisher' | 'isbn' | 'isbnEbook', label: string, placeholder = 'Optional') => (
    <label>
      {label}
      <input value={details[field] ?? ''} placeholder={placeholder} onChange={(e) => set(field, e.target.value)} />
      {field.startsWith('isbn') && details[field]?.trim() && !isbnDigits(details[field]) && <span className="book-details-warn">Check the digits: this isn’t a valid ISBN.</span>}
    </label>
  )
  const page = (p: BookPage) => (
    <label key={p.id}>
      {p.label}
      <textarea value={details[p.id] ?? ''} rows={rowsFor(details[p.id])} placeholder={p.placeholder} spellCheck onChange={(e) => set(p.id, e.target.value)} />
    </label>
  )
  const [copyright, ...front] = BOOK_PAGES.filter((p) => p.place === 'front')

  return (
    <Dialog title="Book details" onClose={close} width={640} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="book-details-top">
        <div className="book-details-fields">
          <label>
            Title
            {/* An empty title is allowed while typing, and put right on leaving the field. */}
            <input value={project.title} onChange={(e) => edit((p) => ({ ...p, title: e.target.value }), 'title')} onBlur={() => !project.title.trim() && edit((p) => ({ ...p, title: 'Untitled project' }), 'title')} />
          </label>
          {text('subtitle', 'Subtitle')}
          <label>
            Author
            <input value={project.author} placeholder="As it should be on the cover" onChange={(e) => edit((p) => ({ ...p, author: e.target.value }), 'author')} />
          </label>
          {text('publisher', 'Publisher')}
          {text('isbn', 'ISBN of the paperback')}
          {text('isbnEbook', 'ISBN of the e-book')}
        </div>
        <CoverPicker />
      </div>

      <h3 className="book-details-head">Before the story</h3>
      <p className="book-details-hint">Leave a page empty and the book won’t have it. The ISBN goes on the copyright page by itself.</p>
      {page(copyright)}
      {!details.copyright?.trim() && (
        <button className="book-details-usual" onClick={() => set('copyright', usualCopyright(project.author, new Date().getFullYear()))}>
          Start with the usual wording
        </button>
      )}
      {front.map(page)}

      <h3 className="book-details-head">After the story</h3>
      {BOOK_PAGES.filter((p) => p.place === 'back').map(page)}
    </Dialog>
  )
}

/** Room for the text, within reason. */
const rowsFor = (text = '') => Math.min(8, Math.max(2, text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 85)), 0)))
