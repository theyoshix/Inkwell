import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Select } from '@/ui'
import type { PrintBook } from '../print/printBook'
import { drawPage } from './drawPage'
import { PreviewWindow } from './PreviewWindow'
import { pagesShowing } from './spreads'
import { useStageSize } from './useStageSize'

type View = 'facing' | 'large'

/** Air round the pages, in pixels. */
const AIR = 24
/** The widest a single page is shown. */
const LARGE = 820

/** A print book, two pages at a time as it lies open, or one large page to look at closely. */
export function PrintPreview({ book, onClose }: { book: PrintBook; onClose: () => void }) {
  const [page, setPage] = useState(0)
  const [view, setView] = useState<View>('facing')
  const stage = useRef<HTMLDivElement>(null)
  const room = useStageSize(stage)
  const facing = view === 'facing'
  const width = facing
    ? Math.min((room.width - AIR * 2) / 2, ((room.height - AIR * 2) * book.width) / book.height)
    : Math.min(room.width - AIR * 2, LARGE)
  const shown = pagesShowing(page, book.pageCount, facing)

  useEffect(() => {
    stage.current?.scrollTo({ top: 0 })
  }, [page, view])

  return (
    <PreviewWindow
      page={page}
      count={book.pageCount}
      facing={facing}
      starts={book.starts}
      onPage={setPage}
      onClose={onClose}
      tools={<Select<View> value={view} options={[{ value: 'facing', label: 'Two pages' }, { value: 'large', label: 'One large page' }]} onChange={setView} ariaLabel="How pages are shown" />}
      note={<>
        <p>{book.summary}</p>
        {book.warnings.map((w) => <p key={w} className="preview-warn">{w}</p>)}
      </>}
    >
      <div ref={stage} className={`preview-stage${facing ? ' preview-stage--facing' : ''}`}>
        {width > 0 && shown.map((p, side) => (p === null
          ? <span key={side} style={{ width }} />
          : <Page key={side} book={book} page={p} width={width} />))}
      </div>
    </PreviewWindow>
  )
}

function Page({ book, page, width }: { book: PrintBook; page: number; width: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (canvas.current) drawPage(canvas.current, book, page, (width * window.devicePixelRatio) / book.width)
  }, [book, page, width])
  return <canvas ref={canvas} className="preview-page" role="img" aria-label={`Page ${page + 1}`} style={{ width, height: (width * book.height) / book.width }} />
}
