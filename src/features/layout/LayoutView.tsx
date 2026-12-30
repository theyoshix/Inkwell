import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PAGE_BREAK } from '@/domain/pictures'
import { coverOf } from '@/features/bookDetails/bookDetails'
import { loadBookDesign, saveBookDesign, type BookDesign } from '@/features/export/design/bookDesign'
import { EXPORT_FORMATS } from '@/features/export/formats'
import { buildManuscript, type Manuscript } from '@/features/export/manuscript'
import { loadDocxOptions, loadNotePlacement, placementFor } from '@/features/export/options'
import { PageBar } from '@/features/export/preview/PageBar'
import { pagesShowing, samePlace } from '@/features/export/preview/spreads'
import { usePageKeys } from '@/features/export/preview/usePageKeys'
import { useStageSize } from '@/features/export/preview/useStageSize'
import type { PrintBook } from '@/features/export/print/printBook'
import { loadPrintOptions, savePrintOptions, type PrintOptions } from '@/features/export/print/printOptions'
import { useExportDialogStore } from '@/features/export/exportDialogStore'
import { useProjectStore } from '@/features/project/projectStore'
import { Select } from '@/ui'
import { EbookPages } from './EbookPages'
import { chapterAt, chapterPage, markAt, pageOf } from './layoutEdits'
import { LayoutPanel } from './LayoutPanel'
import { useLayoutStore } from './layoutStore'
import { PrintPages } from './PrintPages'
import './layout.css'

/** How long after a change (a letter of a caption, say) the pages are set again. */
const SETTLE_MS = 150

const PAGE_VIEWS = [
  { value: 'two' as const, label: 'Two pages' },
  { value: 'one' as const, label: 'One page' },
]

const ZOOMS = [{ value: 'fit', label: 'Fit' }, ...[1, 1.25, 1.5, 2].map((z) => ({ value: String(z), label: `${z * 100}%` }))]

/** The view is wide enough for the settings to be open beside the pages from the start (px). */
const WIDE = 760
/** The settings' width beside the pages: in a wide view, and in a narrow one (layout.css has the same). */
const PANEL = [280, 220]
/** Two pages lie open from the start if each gets this much; narrower, their words are too small to read (px). */
const READABLE = 300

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
  const facingChosen = useLayoutStore((s) => s.facing)
  const zoom = useLayoutStore((s) => s.zoom)
  const panelChosen = useLayoutStore((s) => s.panel)
  const toward = useLayoutStore((s) => s.toward)
  const selected = useLayoutStore((s) => s.selected)
  const set = useLayoutStore((s) => s.set)
  const [print, setPrint] = useState<PrintOptions>(loadPrintOptions)
  const [design, setDesign] = useState<BookDesign>(loadBookDesign)
  const [made, setMade] = useState<Made | null>(null)
  const [error, setError] = useState('')
  const view = useRef<HTMLDivElement>(null)
  const { width: room } = useStageSize(view)
  const panel = panelChosen ?? room >= WIDE
  const facing = facingChosen ?? (!zoom && room - (panel ? PANEL[room >= WIDE ? 0 : 1] : 0) >= READABLE * 2)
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
            setMade(next)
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

  const book = mode === 'print' && made && 'book' in made ? made.book : null

  // Once the pages are set, stay at the same place in them, or go to what's wanted. Before they're painted.
  const order = project.chapterOrder
  const placed = useRef<PrintBook | null>(null)
  useLayoutEffect(() => {
    if (!book) return
    const { follow, page: open } = useLayoutStore.getState()
    const last = placed.current
    placed.current = book
    let to = open
    if (last !== book) {
      const paging = (b: PrintBook) => ({ count: b.pageCount, starts: b.starts })
      to = (follow && pageOf(book, follow)) ?? (last ? samePlace(open, paging(last), paging(book)) : Math.min(open, book.pageCount - 1))
    }
    const start = toward && chapterPage(book, toward.chapter)
    if (toward && start !== null && !(toward.keep && chapterAt(book, order, to) === toward.chapter)) to = start
    // A chapter just added isn't in these pages yet: it's still wanted in the next.
    set({ page: to, ...(last !== book && { follow: null }), ...(start !== null && { toward: null }) })
  }, [book, toward, order, set])
  useEffect(() => {
    // With two open, the one that starts on the right-hand page.
    if (book) set({ chapter: chapterAt(book, order, Math.max(...pagesShowing(page, book.pageCount, facing).map((p) => p ?? 0))) })
  }, [book, order, page, facing, set])

  const turnTo = useCallback((to: number) => set({ page: to }), [set])
  usePageKeys({ page, count: book?.pageCount ?? 0, facing, onPage: turnTo }, () => mode === 'print' && listening())

  const show = (next: 'print' | 'ebook') => {
    const { chapter } = useLayoutStore.getState()
    // The other book opens at the same chapter.
    set({ mode: next, follow: selected, toward: chapter && !selected ? { chapter, keep: true } : null })
  }
  const modes = (
    <span className="layout-modes" role="group" aria-label="Which book">
      <button className={mode === 'print' ? 'toggle--on' : ''} aria-pressed={mode === 'print'} onClick={() => show('print')}>Print</button>
      <button className={mode === 'ebook' ? 'toggle--on' : ''} aria-pressed={mode === 'ebook'} onClick={() => show('ebook')}>E-book</button>
    </span>
  )
  const pageView = <Select value={facing ? 'two' : 'one'} options={PAGE_VIEWS} onChange={(v) => set({ facing: v === 'two' })} ariaLabel="How many pages are shown" />
  const pageSize = <Select value={zoom ? String(zoom) : 'fit'} options={ZOOMS} onChange={(v) => set({ zoom: v === 'fit' ? null : Number(v) })} ariaLabel="How large pages are shown" />
  const exporting = <button onClick={() => useExportDialogStore.getState().setOpen(true)}>Export…</button>

  const mark = markAt(project, selected)
  // Folded, it says when what's selected has settings too.
  const settings = (
    <button className={panel ? 'toggle--on' : ''} aria-expanded={panel} data-tip={panel ? 'Fold the settings away, for larger pages' : 'Show the settings beside the pages'} onClick={() => set({ panel: !panel })}>
      {!mark || panel ? 'Settings' : mark.type === PAGE_BREAK ? 'New page…' : 'Picture…'}
    </button>
  )

  return (
    <div className="layout-view" ref={view}>
      <header className="layout-header">
        {modes}
        {mode === 'print' ? (
          <PageBar page={page} count={book?.pageCount ?? 0} facing={facing} starts={book?.starts ?? []} onPage={turnTo} tools={<>{pageView}{pageSize}</>} />
        ) : (
          <div className="layout-ebook-bar" ref={setEbookTools} />
        )}
        <span className="layout-more">{exporting}{settings}</span>
      </header>
      <div className={panel ? 'layout-body layout-body--panel' : 'layout-body'}>
        {error ? (
          <p className="layout-wait" role="alert">{error}</p>
        ) : mode === 'print' && book ? (
          <PrintPages book={book} page={page} facing={facing} zoom={zoom} />
        ) : mode === 'ebook' && made && 'epub' in made ? (
          <EbookPages epub={made.epub} of={made.of} bar={ebookTools} listening={listening} />
        ) : (
          <p className="layout-wait" role="status">Setting the pages…</p>
        )}
        {panel && (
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
        )}
      </div>
    </div>
  )
}
