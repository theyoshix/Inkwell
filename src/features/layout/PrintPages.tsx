import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { PAGE_BREAK, PICTURE } from '@/domain/pictures'
import { PageCanvas } from '@/features/export/preview/PageCanvas'
import { pagesShowing } from '@/features/export/preview/spreads'
import { usePictures } from '@/features/export/preview/usePictures'
import { useStageSize } from '@/features/export/preview/useStageSize'
import type { PrintBook } from '@/features/export/print/printBook'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon, openMenuBelow } from '@/ui'
import { choosePicture } from './addPicture'
import { gapsOn, insertMark, moveMark, removeMark, type Gap } from './layoutEdits'
import { useLayoutStore, type Spot } from './layoutStore'
import { PageButton } from './PageButton'
import { PrintPicture } from './PrintPicture'

/** Air round the pages, in pixels. */
const AIR = 24
/** How far a picture is dragged before it comes loose, in pixels. */
const LOOSE = 6

const same = (a: Spot | null, b: Spot | null | undefined) => !!a && !!b && a.chapter === b.chapter && a.block === b.block
const select = (selected: Spot | null) => useLayoutStore.getState().set({ selected })
const chapters = () => useProjectStore.getState().project

/** A picture being dragged, and the place it would go. */
interface Drag {
  spot: Spot
  page: number | null
  gap: Gap | null
}

/** The pages lying open, as they'll be printed: pictures and new pages can be clicked, dragged, and added between paragraphs. */
export function PrintPages({ book, page, facing, zoom }: { book: PrintBook; page: number; facing: boolean; zoom: number | null }) {
  const stage = useRef<HTMLDivElement>(null)
  const room = useStageSize(stage)
  const pictures = usePictures(book.images)
  const [drag, setDrag] = useState<Drag | null>(null)
  const from = useRef<{ spot: Spot; x: number; y: number } | null>(null)
  /** Letting go of a drag is also a click, wherever it ends: not one that selects. */
  const dropped = useRef(false)
  const fit = Math.floor(Math.min((room.width - AIR * 2) / (facing ? 2 : 1), ((room.height - AIR * 2) * book.width) / book.height))
  const width = zoom && room.width ? Math.round((book.width / 72) * 96 * zoom) : fit
  const shown = pagesShowing(Math.min(page, book.pageCount - 1), book.pageCount, facing)

  /** The place nearest a point on the screen. */
  const placeAt = (x: number, y: number): Omit<Drag, 'spot'> => {
    for (const el of stage.current?.querySelectorAll<HTMLElement>('[data-page]') ?? []) {
      const box = el.getBoundingClientRect()
      if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue
      const n = Number(el.dataset.page)
      return { page: n, gap: nearest(gapsOn(book, n), ((y - box.top) * book.height) / box.height) }
    }
    return { page: null, gap: null }
  }
  const move = (e: PointerEvent) => {
    const start = from.current
    if (!start || (!drag && Math.hypot(e.clientX - start.x, e.clientY - start.y) < LOOSE)) return
    setDrag({ spot: start.spot, ...placeAt(e.clientX, e.clientY) })
  }
  const drop = () => {
    from.current = null
    if (!drag) return
    setDrag(null)
    dropped.current = true
    setTimeout(() => (dropped.current = false))
    const edit = drag.gap && moveMark(chapters(), drag.spot, drag.gap.at)
    if (edit) useLayoutStore.getState().edit('move', edit.after, edit.selected)
  }
  // Pages larger than the room for them start at the open one's top.
  const onRight = shown[1] === page
  useEffect(() => {
    stage.current?.scrollTo(onRight ? stage.current.scrollWidth : 0, 0)
  }, [page, onRight, zoom])
  const dragging = !!drag
  // Escape puts it back.
  useEffect(() => {
    if (!dragging) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      from.current = null
      setDrag(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [dragging])

  return (
    <div
      ref={stage}
      className={`layout-stage${zoom ? ' layout-stage--zoomed' : ''}${drag ? ' layout-stage--dragging' : ''}`}
      onClickCapture={(e) => dropped.current && e.stopPropagation()}
      onClick={(e) => !(e.target as Element).closest('[role="button"]') && select(null)}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={() => {
        from.current = null
        setDrag(null)
      }}
    >
      {width > 0 &&
        shown.map((n, side) =>
          n === null ? (
            <span key={side} style={{ width }} />
          ) : (
            <Page key={side} book={book} page={n} width={width} pictures={pictures} drag={drag} onGrab={(spot, e) => (from.current = { spot, x: e.clientX, y: e.clientY })} />
          ),
        )}
    </div>
  )
}

/** The gap nearest a height on the page. */
function nearest(gaps: Gap[], y: number): Gap | null {
  return gaps.reduce<Gap | null>((best, g) => (!best || Math.abs(g.y - y) < Math.abs(best.y - y) ? g : best), null)
}

/** Add a picture or a new page at a place in the text. */
function addAt(el: Element, at: Spot) {
  openMenuBelow(el, [
    { kind: 'heading', label: 'Add here' },
    {
      label: 'Picture…',
      onSelect: () =>
        void choosePicture().then((picture) => {
          if (!picture || !chapters().chapters[at.chapter]) return
          const edit = insertMark(chapters(), at, { type: PICTURE, attrs: { ...picture } })
          useLayoutStore.getState().edit('add a picture', edit.after, edit.selected)
        }),
    },
    {
      label: 'Start a new page',
      onSelect: () => {
        const edit = insertMark(chapters(), at, { type: PAGE_BREAK })
        useLayoutStore.getState().edit('start a new page', edit.after, edit.selected)
      },
    },
  ])
}

interface PageProps {
  book: PrintBook
  page: number
  width: number
  pictures: ReturnType<typeof usePictures>
  drag: Drag | null
  onGrab: (spot: Spot, e: PointerEvent) => void
}

function Page({ book, page, width, pictures, drag, onGrab }: PageProps) {
  const selected = useLayoutStore((s) => s.selected)
  const [near, setNear] = useState<Gap | null>(null)
  const [resizing, setResizing] = useState(false)
  const gaps = useMemo(() => gapsOn(book, page), [book, page])
  const scale = width / book.width
  // Another page, or the same one changed: the place under the pointer isn't known any more.
  const open = near && !resizing && gaps.includes(near) ? near : null
  const remove = (spot: Spot) => (e: KeyboardEvent) => {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return
    e.preventDefault()
    const edit = removeMark(chapters(), spot)
    useLayoutStore.getState().edit('remove', edit.after, edit.selected)
  }
  // The outside margin: on the left of left-hand pages.
  const outside = page % 2 ? { left: 4 } : { right: 4 }
  const target = drag?.page === page ? drag.gap : null

  return (
    <div
      className="layout-page"
      data-page={page}
      style={{ width }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        setNear(nearest(gaps, (e.clientY - box.top) / scale))
      }}
      onPointerLeave={() => setNear(null)}
    >
      <PageCanvas book={book} page={page} width={width} pictures={pictures} />
      {book.pictures.map((p, i) =>
        p.page === page && p.source ? (
          <PrintPicture
            key={i}
            book={book}
            picture={p}
            spot={p.source}
            scale={scale}
            selected={same(selected, p.source)}
            onSelect={() => select(p.source!)}
            onGrab={(e) => onGrab(p.source!, e)}
            onKeyDown={remove(p.source)}
            onResizing={setResizing}
          />
        ) : null,
      )}
      {book.marks.filter((m) => m.page === page).map((m) => (
        <PageButton
          key={`${m.source.chapter}-${m.source.block}`}
          className={same(selected, m.source) ? 'layout-new-page is-selected' : 'layout-new-page'}
          aria-pressed={same(selected, m.source)}
          data-tip="A page you started here"
          onClick={() => select(m.source)}
          onKeyDown={remove(m.source)}
        >
          New page
        </PageButton>
      ))}
      {!drag && gaps.map((g) => (
        <PageButton
          key={`${g.at.chapter}-${g.at.block}`}
          className={g === open ? 'layout-add is-near' : 'layout-add'}
          style={{ top: g.y * scale, ...outside }}
          aria-label="Add a picture or a new page here"
          onClick={(e) => addAt(e.currentTarget, g.at)}
        >
          <Icon name="plus" size={14} />
        </PageButton>
      ))}
      {!drag && open && <span className="layout-line layout-line--faint" style={{ top: open.y * scale }} />}
      {target && <span className="layout-line" style={{ top: target.y * scale }} />}
    </div>
  )
}
