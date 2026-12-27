import { useLayoutEffect, useRef } from 'react'
import type { PrintBook } from '../print/printBook'
import { drawPage, type LoadedPictures } from './drawPage'

/** One page of a print book, `width` pixels across. */
export function PageCanvas({ book, page, width, pictures }: { book: PrintBook; page: number; width: number; pictures: LoadedPictures }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (canvas.current) drawPage(canvas.current, book, page, (width * window.devicePixelRatio) / book.width, pictures)
  }, [book, page, width, pictures])
  return <canvas ref={canvas} className="preview-page" role="img" aria-label={`Page ${page + 1}`} style={{ width, height: (width * book.height) / book.width }} />
}
