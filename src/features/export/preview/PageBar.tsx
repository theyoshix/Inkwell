import { useState, type ReactNode } from 'react'
import { Select } from '@/ui'
import type { PageStart } from '../writers/pdfLayout'
import { startedBy, turned } from './spreads'
import './preview.css'

interface PageBarProps {
  /** The page open, from 0. */
  page: number
  count: number
  /** Two pages side by side. */
  facing?: boolean
  starts: readonly PageStart[]
  onPage: (page: number) => void
  /** Choices about how it's shown. */
  tools?: ReactNode
}

/** Over a book's pages: going to a chapter or a page, and turning them. */
export function PageBar({ page, count, facing = false, starts, onPage, tools }: PageBarProps) {
  const [typed, setTyped] = useState<string | null>(null)
  const [back, forward] = [turned(page, count, facing, -1), turned(page, count, facing, 1)]
  const go = (to: number | null) => to !== null && to !== page && onPage(to)
  const goTyped = () => {
    const n = Number.parseInt(typed ?? '', 10)
    if (n) go(Math.min(count, Math.max(1, n)) - 1)
    setTyped(null)
  }
  const at = startedBy(starts, page + (facing && page % 2 && page + 1 < count ? 1 : 0))
  return (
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
  )
}
