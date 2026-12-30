import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Select } from '@/ui'
import type { PageStart } from '../writers/pdfLayout'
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

/**
 * An e-book as a reader might show it: a page to a screen, on a screen and at
 * a text size of the viewer's choice.
 * @param stage The element the screen is shown in.
 * @param onLoad Gets the document each time it has been loaded.
 * @param showing The id of something in the book to open at, when it has loaded.
 */
export function useEbookPages(epub: Uint8Array, stage: RefObject<HTMLElement | null>, { onLoad, showing }: { onLoad?: (doc: Document) => void; showing?: string } = {}) {
  const ebook = useMemo(() => readEbook(epub), [epub])
  const [screenId, setScreenId] = useState<ScreenId>('reader')
  const [size, setSize] = useState<SizeId>('medium')
  const [page, setPage] = useState(0)
  const [laid, setLaid] = useState<{ count: number; starts: PageStart[] }>({ count: 0, starts: [] })
  const [loads, setLoads] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  /** The place last turned to and the pages it was in, to stay there when the pages change. */
  const place = useRef({ page: 0, in: laid })
  const openAt = useRef(showing)
  useEffect(() => {
    openAt.current = showing
  })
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
      const pageOf = (el: Element) => Math.max(0, Math.floor(el.getBoundingClientRect().left / screen.width))
      const count = Math.max(1, Math.round((body.scrollWidth + screen.edge * 2) / screen.width))
      const starts = [...body.children].map((el, i) => ({ page: pageOf(el), name: ebook.names[i], file: ebook.ids[i] }))
      const wanted = openAt.current ? doc.getElementById(openAt.current) : null
      const next = { count, starts }
      const to = wanted ? pageOf(wanted) : samePlace(place.current.page, place.current.in, next)
      if (wanted) place.current = { page: to, in: next }
      setLaid(next)
      setPage(to)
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
  const scale = Math.max(0, Math.min(1.5, (room.height - AIR * 2) / screen.height, (room.width - AIR * 2) / screen.width))
  const loaded = () => {
    setLoads((n) => n + 1)
    const doc = frame.current?.contentDocument
    if (doc) onLoad?.(doc)
  }

  return {
    page,
    count: laid.count,
    starts: laid.starts,
    goTo,
    tools: (
      <>
        <Select<SizeId> value={size} options={READING_SIZES.map((s) => ({ value: s.id, label: s.label }))} onChange={setSize} ariaLabel="Text size" />
        <Select<ScreenId> value={screenId} options={SCREENS.map((s) => ({ value: s.id, label: s.label }))} onChange={setScreenId} ariaLabel="Screen" />
      </>
    ),
    pages: (
      <div className="preview-page preview-screen" style={{ width: screen.width * scale, height: screen.height * scale }}>
        {/* No scripts run in it; same origin only so its pages can be counted. */}
        <iframe ref={frame} title="The e-book" sandbox="allow-same-origin" tabIndex={-1} srcDoc={html} onLoad={loaded} style={{ width: screen.width, height: screen.height, transform: `scale(${scale})` }} />
      </div>
    ),
  }
}
