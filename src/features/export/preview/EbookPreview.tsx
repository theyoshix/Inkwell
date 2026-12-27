import { useEffect, useMemo, useRef, useState } from 'react'
import { Select } from '@/ui'
import type { PageStart } from '../writers/pdfLayout'
import { PreviewWindow } from './PreviewWindow'
import { ebookDocument, readEbook, READING_SIZES, SCREENS } from './readEbook'
import { samePlace } from './spreads'
import { useStageSize } from './useStageSize'

type ScreenId = (typeof SCREENS)[number]['id']
type SizeId = (typeof READING_SIZES)[number]['id']

/** Air round the screen, in pixels. */
const AIR = 24

/** Bring a page of the document into the frame. */
function turnTo(doc: Document | null | undefined, page: number, width: number) {
  if (doc?.body) doc.body.style.transform = `translateX(${-page * width}px)`
}

/** An e-book as a reader might show it: a page to a screen, on a screen and at a text size of your choice. */
export function EbookPreview({ epub, onClose }: { epub: Uint8Array; onClose: () => void }) {
  const ebook = useMemo(() => readEbook(epub), [epub])
  const [screenId, setScreenId] = useState<ScreenId>('reader')
  const [size, setSize] = useState<SizeId>('medium')
  const [page, setPage] = useState(0)
  const [laid, setLaid] = useState<{ count: number; starts: PageStart[] }>({ count: 0, starts: [] })
  const [loads, setLoads] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  /** The place last turned to and the pages it was in, to stay there when the pages change. */
  const place = useRef({ page: 0, in: laid })
  const room = useStageSize(stage)

  const screen = SCREENS.find((s) => s.id === screenId)!
  const html = useMemo(() => ebookDocument(ebook, screen), [ebook, screen])

  // Count the pages, once the frame has loaded and whenever the text size changes.
  useEffect(() => {
    const doc = frame.current?.contentDocument
    if (!loads || !doc) return
    let current = true
    doc.documentElement.style.fontSize = `${READING_SIZES.find((s) => s.id === size)!.px}px`
    void doc.fonts.ready.then(() => {
      if (!current) return
      const { body } = doc
      turnTo(doc, 0, 0)
      const count = Math.max(1, Math.round((body.scrollWidth + screen.edge * 2) / screen.width))
      const starts = [...body.children].map((el, i) => ({ page: Math.max(0, Math.floor(el.getBoundingClientRect().left / screen.width)), name: ebook.names[i] }))
      setLaid({ count, starts })
      setPage(samePlace(place.current.page, place.current.in, { count, starts }))
    })
    return () => {
      current = false
    }
  }, [ebook, loads, screen, size])

  useEffect(() => {
    turnTo(frame.current?.contentDocument, page, screen.width)
  }, [page, laid, screen])

  const goTo = (to: number) => {
    place.current = { page: to, in: laid }
    setPage(to)
  }
  const scale = Math.max(0, Math.min(1.5, (room.height - AIR * 2) / screen.height))

  return (
    <PreviewWindow
      page={page}
      count={laid.count}
      starts={laid.starts}
      onPage={goTo}
      onClose={onClose}
      tools={<>
        <Select<SizeId> value={size} options={READING_SIZES.map((s) => ({ value: s.id, label: s.label }))} onChange={setSize} ariaLabel="Text size" />
        <Select<ScreenId> value={screenId} options={SCREENS.map((s) => ({ value: s.id, label: s.label }))} onChange={setScreenId} ariaLabel="Screen" />
      </>}
      note={<p>Every reader has its own screen, font and text size, so pages will break differently there.</p>}
    >
      <div ref={stage} className="preview-stage preview-stage--facing">
        <div className="preview-page preview-screen" style={{ width: screen.width * scale, height: screen.height * scale }}>
          {/* No scripts run in it; same origin only so its pages can be counted. */}
          <iframe ref={frame} title="The e-book" sandbox="allow-same-origin" tabIndex={-1} srcDoc={html} onLoad={() => setLoads((n) => n + 1)} style={{ width: screen.width, height: screen.height, transform: `scale(${scale})` }} />
        </div>
      </div>
    </PreviewWindow>
  )
}
