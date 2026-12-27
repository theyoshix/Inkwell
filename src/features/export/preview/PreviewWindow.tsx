import type { ReactNode } from 'react'
import { Dialog } from '@/ui'
import type { PageStart } from '../writers/pdfLayout'
import { PageBar } from './PageBar'
import { usePageKeys } from './usePageKeys'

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

/** Not while another window (the command palette, a question) is over this one. */
const onTop = () => {
  const open = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
  return !!open[open.length - 1]?.querySelector('.preview-stage')
}

/** The preview's window: the open pages, turning them (buttons or arrow keys), and going to a page or chapter. */
export function PreviewWindow({ page, count, facing = false, starts, onPage, onClose, tools, note, children }: PreviewWindowProps) {
  usePageKeys({ page, count, facing, onPage }, onTop)
  return (
    <Dialog title="Preview" onClose={onClose} width={1180} initialFocus="action" actions={<button className="primary" onClick={onClose}>Done</button>}>
      <PageBar page={page} count={count} facing={facing} starts={starts} onPage={onPage} tools={tools} />
      {children}
      {note && <div className="preview-note muted">{note}</div>}
    </Dialog>
  )
}
