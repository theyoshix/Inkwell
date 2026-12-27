import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { coverOf } from '@/features/bookDetails/bookDetails'
import { loadBookDesign, saveBookDesign, type BookDesign } from '@/features/export/design/bookDesign'
import { EXPORT_FORMATS } from '@/features/export/formats'
import { buildManuscript, type Manuscript } from '@/features/export/manuscript'
import { loadDocxOptions, loadNotePlacement, placementFor } from '@/features/export/options'
import { PageBar } from '@/features/export/preview/PageBar'
import { samePlace } from '@/features/export/preview/spreads'
import { usePageKeys } from '@/features/export/preview/usePageKeys'
import type { PrintBook } from '@/features/export/print/printBook'
import { loadPrintOptions, savePrintOptions, type PrintOptions } from '@/features/export/print/printOptions'
import { useExportDialogStore } from '@/features/export/exportDialogStore'
import { useProjectStore } from '@/features/project/projectStore'
import { Select } from '@/ui'
import { EbookPages } from './EbookPages'
import { markAt, pageOf } from './layoutEdits'
import { LayoutPanel } from './LayoutPanel'
import { useLayoutStore } from './layoutStore'
import { PrintPages } from './PrintPages'
import './layout.css'

/** How long after a change (a letter of a caption, say) the pages are set again. */
const SETTLE_MS = 150

const PAGE_VIEWS = [
  { value: 'two' as const, label: 'Two pages' },
  { value: 'one' as const, label: 'One large page' },
]

/** A finished book, and the manuscript it was made from. */
type Made = { of: Manuscript } & ({ book: PrintBook } | { epub: Uint8Array; warnings: string[] })

/** The keyboard turns pages unless a window or a menu is open over them. */
const listening = () => !document.querySelector('[role="dialog"][aria-modal="true"], .menu')

/**
 * The Layout view: the finished book's own pages, set by the same engine as
 * the exports, with a panel beside them. Pictures and new pages are added,
 * moved and changed here; with neither selected, the panel is the book's
 * settings, which the Export dialog shares.
 */
export function LayoutView() {
  const project = useProjectStore((s) => s.project)
  const mode = useLayoutStore((s) => s.mode)
  const page = useLayoutStore((s) => s.page)
  const facing = useLayoutStore((s) => s.facing)
  const selected = useLayoutStore((s) => s.selected)
  const set = useLayoutStore((s) => s.set)
  const [print, setPrint] = useState<PrintOptions>(loadPrintOptions)
  const [design, setDesign] = useState<BookDesign>(loadBookDesign)
  const [made, setMade] = useState<Made | null>(null)
  const [error, setError] = useState('')
  const [ebookTools, setEbookTools] = useState<HTMLElement | null>(null)

  const manuscript = useMemo(() => buildManuscript(project, { notes: placementFor(mode === 'print' ? 'print' : 'epub', loadNotePlacement()), matter: true }), [project, mode])
  const cover = useMemo(() => coverOf(project), [project])

  // Set the pages, once changes have stopped for a moment. The old ones stay up meanwhile.
  const waited = useRef(false)
  useEffect(() => {
    let current = true
    const timer = setTimeout(
      () => {
        const make = async (): Promise<Made> => {
          if (mode === 'print') return { of: manuscript, book: await (await import('@/features/export/print/printBook')).setPrintBook(manuscript, print, design) }
          const file = await EXPORT_FORMATS.find((f) => f.id === 'epub')!.write(manuscript, { docx: loadDocxOptions(), epub: { cover: cover ?? undefined }, print, design })
          return { of: manuscript, epub: file.data as Uint8Array, warnings: file.warnings ?? [] }
        }
        make().then(
          (next) => {
            if (!current) return
            setError('')
            setMade((last) => {
              if ('book' in next) {
                const { follow, page: open } = useLayoutStore.getState()
                const to = follow && pageOf(next.book, follow)
                const paging = (b: PrintBook) => ({ count: b.pageCount, starts: b.starts })
                const kept = last && 'book' in last ? samePlace(open, paging(last.book), paging(next.book)) : Math.min(open, next.book.pageCount - 1)
                // After this has rendered: a store can't change while it does.
                queueMicrotask(() => useLayoutStore.getState().set({ page: to ?? kept, follow: null }))
              }
              return next
            })
          },
          (err: unknown) => current && setError(`The pages couldn’t be set: ${err instanceof Error ? err.message : String(err)}`),
        )
      },
      waited.current ? SETTLE_MS : 0,
    )
    waited.current = true
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [manuscript, cover, print, design, mode])

  // What was selected has gone (deleted on the writing page, or by undo).
  useEffect(() => {
    if (selected && !markAt(project, selected)) set({ selected: null })
  }, [project, selected, set])

  const book = made && 'book' in made ? made.book : null
  const turnTo = useCallback((to: number) => set({ page: to }), [set])
  usePageKeys({ page, count: book?.pageCount ?? 0, facing, onPage: turnTo }, () => mode === 'print' && listening())

  const show = (next: 'print' | 'ebook') => set({ mode: next, follow: selected })
  const modes = (
    <span className="layout-modes" role="group" aria-label="Which book">
      <button className={mode === 'print' ? 'toggle--on' : ''} aria-pressed={mode === 'print'} onClick={() => show('print')}>Print</button>
      <button className={mode === 'ebook' ? 'toggle--on' : ''} aria-pressed={mode === 'ebook'} onClick={() => show('ebook')}>E-book</button>
    </span>
  )
  const pageView = <Select value={facing ? 'two' : 'one'} options={PAGE_VIEWS} onChange={(v) => set({ facing: v === 'two' })} ariaLabel="How pages are shown" />
  const exporting = <button onClick={() => useExportDialogStore.getState().setOpen(true)}>Export…</button>

  return (
    <div className="layout-view">
      <header className="layout-header">
        {modes}
        {mode === 'print' ? (
          <PageBar page={page} count={book?.pageCount ?? 0} facing={facing} starts={book?.starts ?? []} onPage={turnTo} tools={<>{pageView}{exporting}</>} />
        ) : (
          <>
            <div className="layout-ebook-bar" ref={setEbookTools} />
            {exporting}
          </>
        )}
      </header>
      <div className="layout-body">
        {error ? (
          <p className="layout-wait" role="alert">{error}</p>
        ) : mode === 'print' && book ? (
          <PrintPages book={book} page={page} facing={facing} />
        ) : mode === 'ebook' && made && 'epub' in made ? (
          <EbookPages epub={made.epub} of={made.of} bar={ebookTools} listening={listening} />
        ) : (
          <p className="layout-wait" role="status">Setting the pages…</p>
        )}
        <LayoutPanel
          project={project}
          book={book}
          ebook={mode === 'ebook'}
          warnings={made && 'epub' in made ? made.warnings : (book?.warnings ?? [])}
          print={print}
          design={design}
          onPrint={(next) => {
            setPrint(next)
            savePrintOptions(next)
          }}
          onDesign={(next) => {
            setDesign(next)
            saveBookDesign(next)
          }}
        />
      </div>
    </div>
  )
}
