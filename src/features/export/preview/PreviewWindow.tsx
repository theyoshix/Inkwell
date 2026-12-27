import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Dialog, Select } from '@/ui'
import type { PageStart } from '../writers/pdfLayout'
import { startedBy, turned } from './spreads'
import './preview.css'

interface PreviewWindowProps {
  /** The page open, from 0. */
  page: number
  count: number
  /** Two pages side by side. */
  facing?: boolean
  starts: readonly PageStart[]
  onPage: (page: number) => void
  onClose: () => void
  /** Choices about how it's shown. */
  tools?: ReactNode
  /** What to know about the finished book, under the pages. */
  note?: ReactNode
  /** The pages. */
  children: ReactNode
}

/** The preview's window: the open pages, turning them (buttons or arrow keys), and going to a page or chapter. */
export function PreviewWindow({ page, count, facing = false, starts, onPage, onClose, tools, note, children }: PreviewWindowProps) {
  const [typed, setTyped] = useState<string | null>(null)
  const [back, forward] = [turned(page, count, facing, -1), turned(page, count, facing, 1)]
  const go = (to: number | null) => to !== null && to !== page && onPage(to)
  const goTyped = () => {
    const n = Number.parseInt(typed ?? '', 10)
    if (n) go(Math.min(count, Math.max(1, n)) - 1)
    setTyped(null)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
    if (e.target instanceof Element && e.target.closest('input, [role^="menu"]')) return
    // Not while another window (the command palette, a question) is over this one.
    const open = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
    if (!open[open.length - 1]?.querySelector('.preview-stage')) return
    const to: Record<string, number | null> = { ArrowLeft: back, PageUp: back, ArrowRight: forward, PageDown: forward, Home: 0, End: count - 1 }
    if (!(e.key in to) || !count) return
    e.preventDefault()
    e.stopPropagation()
    go(to[e.key])
  }
  // On the window, so the arrow keys still turn pages after a click on one has taken focus off the buttons.
  const latest = useRef(onKey)
  useEffect(() => {
    latest.current = onKey
  })
  useEffect(() => {
    const listen = (e: KeyboardEvent) => latest.current(e)
    window.addEventListener('keydown', listen, true)
    return () => window.removeEventListener('keydown', listen, true)
  }, [])
  const at = startedBy(starts, page + (facing && page % 2 && page + 1 < count ? 1 : 0))

  return (
    <Dialog title="Preview" onClose={onClose} width={1180} initialFocus="action" actions={<button className="primary" onClick={onClose}>Done</button>}>
      <div className="preview-bar">
        <Select
          value={at < 0 ? '' : String(at)}
          options={starts.map((s, i) => ({ value: String(i), label: s.name }))}
          onChange={(i) => go(starts[Number(i)].page)}
          placeholder="Go to…"
          ariaLabel="Go to a chapter"
          disabled={!starts.length}
        />
        <span className="preview-turn">
          <button aria-label="Previous page" data-tip="Previous page" data-tip-keys="←" disabled={back === null} onClick={() => go(back)}>‹</button>
          <label>
            Page
            <input
              inputMode="numeric"
              aria-label="Page"
              value={typed ?? (count ? String(page + 1) : '')}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setTyped(e.target.value)}
              onBlur={goTyped}
              onKeyDown={(e) => e.key === 'Enter' && goTyped()}
            />
            of {count || '…'}
          </label>
          <button aria-label="Next page" data-tip="Next page" data-tip-keys="→" disabled={forward === null} onClick={() => go(forward)}>›</button>
        </span>
        <span className="preview-tools">{tools}</span>
      </div>
      {children}
      {note && <div className="preview-note muted">{note}</div>}
    </Dialog>
  )
}
