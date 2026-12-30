import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Manuscript } from '@/features/export/manuscript'
import { PageBar } from '@/features/export/preview/PageBar'
import { useEbookPages } from '@/features/export/preview/useEbookPages'
import { startedBy } from '@/features/export/preview/spreads'
import { usePageKeys } from '@/features/export/preview/usePageKeys'
import { pictureId } from '@/features/export/writers/epub'
import { useLayoutStore, type Spot } from './layoutStore'

/** The e-book in the Layout view: its pictures can be clicked. `bar` is where its page buttons go. */
export function EbookPages({ epub, of, bar, listening }: { epub: Uint8Array; of: Manuscript; bar: HTMLElement | null; listening: () => boolean }) {
  const stage = useRef<HTMLDivElement>(null)
  const doc = useRef<Document | null>(null)
  const selected = useLayoutStore((s) => s.selected)
  const idOf = (spot: Spot | null) => (spot ? pictureId(of.chapters.findIndex((c) => c.id === spot.chapter) + 1, spot.block) : undefined)
  const id = idOf(selected)

  /** Mark the selected picture. */
  const mark = () => {
    doc.current?.querySelector('.is-selected')?.classList.remove('is-selected')
    if (id) doc.current?.getElementById(id)?.classList.add('is-selected')
  }
  const onLoad = (loaded: Document) => {
    doc.current = loaded
    const style = loaded.createElement('style')
    // The book's own page is always white, whatever the skin.
    style.textContent = 'figure[id] { cursor: pointer; } figure.is-selected img { outline: 3px solid Highlight; outline-offset: 2px; } a { pointer-events: none; }'
    loaded.head.append(style)
    loaded.addEventListener('click', (e) => {
      const figure = (e.target as Element | null)?.closest?.('figure[id]')
      const [, chapter, block] = /^pic-(\d+)-(\d+)$/.exec(figure?.id ?? '') ?? []
      const spot = chapter ? { chapter: of.chapters[Number(chapter) - 1].id!, block: Number(block) } : null
      useLayoutStore.getState().set({ selected: spot })
    })
    // The keyboard stays with the app.
    loaded.addEventListener('focusin', () => window.focus())
    mark()
  }
  const book = useEbookPages(epub, stage, { onLoad, showing: id })
  usePageKeys({ page: book.page, count: book.count, facing: false, onPage: book.goTo }, listening)
  useEffect(mark)

  // Turn to the chapter that's wanted, and say which one is open.
  const toward = useLayoutStore((s) => s.toward)
  const { page, count, starts, goTo } = book
  useEffect(() => {
    if (!count) return
    const chapterOn = (at: number) => of.chapters[Number(/^ch(\d+)$/.exec(starts[startedBy(starts, at)]?.file ?? '')?.[1]) - 1]?.id ?? null
    const n = of.chapters.findIndex((c) => c.id === toward?.chapter) + 1
    const start = starts.find((s) => s.file === `ch${n}`)
    let at = page
    if (start && !(toward?.keep && chapterOn(page) === toward.chapter)) goTo((at = start.page))
    useLayoutStore.getState().set({ chapter: chapterOn(at), ...(start && { toward: null }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toward, of, page, count, starts])

  return (
    <div className="layout-stage layout-stage--ebook" ref={stage} onPointerDown={(e) => e.target === e.currentTarget && useLayoutStore.getState().set({ selected: null })}>
      {bar && createPortal(<PageBar page={book.page} count={book.count} starts={book.starts} onPage={book.goTo} tools={book.tools} />, bar)}
      {book.pages}
    </div>
  )
}
