import { useRef } from 'react'
import { PreviewWindow } from './PreviewWindow'
import { useEbookPages } from './useEbookPages'

/** An e-book as a reader might show it: a page to a screen, on a screen and at a text size of your choice. */
export function EbookPreview({ epub, onClose }: { epub: Uint8Array; onClose: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const book = useEbookPages(epub, stage)
  return (
    <PreviewWindow
      page={book.page}
      count={book.count}
      starts={book.starts}
      onPage={book.goTo}
      onClose={onClose}
      tools={book.tools}
      note={<p>Every reader has its own screen, font and text size, so pages will break differently there.</p>}
    >
      <div ref={stage} className="preview-stage preview-stage--facing">
        {book.pages}
      </div>
    </PreviewWindow>
  )
}
