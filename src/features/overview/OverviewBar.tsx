import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import type { Editor } from '@tiptap/react'
import { collectComments } from '@/features/comments/comments'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { editorBridge } from '@/features/editor/editorBridge'
import { findKey } from '@/features/editor/find/findExtension'
import { proofIssues } from '@/features/proofread/proofreadExtension'
import { useProjectStore } from '@/features/project/projectStore'
import { openContextMenu, usePrefsStore } from '@/ui'
import { laneAt, markAt, overviewMarks, thinMarks, type PlacedMark } from './overview'
import { useOverviewStore } from './overviewStore'
import './overview.css'

/** How close (px) a click must be to a mark to jump to it. */
const HIT = 5

/** Put the caret (or select the passage) at a mark, scrolled to the middle of the page. */
function jumpTo(editor: Editor, mark: PlacedMark) {
  const end = editor.state.doc.content.size
  const clamp = (n: number) => Math.max(1, Math.min(n, end))
  // A scene break: the start of the scene after it. A comment: inside it, so the margin shows it.
  const from = clamp(mark.kind === 'scene' ? mark.to + 1 : mark.kind === 'comment' ? Math.min(mark.from + 1, mark.to) : mark.from)
  const to = mark.kind === 'scene' || mark.kind === 'comment' ? from : clamp(mark.to)
  editor.chain().focus().setTextSelection({ from, to }).run()
  const { node } = editor.view.domAtPos(from)
  const el = node instanceof Element ? node : node.parentElement
  el?.scrollIntoView({ block: 'center' })
}

/**
 * A thin bar beside the page showing the whole chapter at once: scene breaks
 * (lines across), comments and proofreading issues (middle), search hits
 * (right) and, if one is chosen, where a character is named (left), each at
 * the height it has on the page, with the part on screen shaded. Click a
 * mark to jump to it, or anywhere else to scroll there; right-click to pick
 * the character or hide the bar. Opt-in (Settings → Writing).
 */
export function OverviewBar({ pageRef }: { pageRef: RefObject<HTMLDivElement | null> }) {
  const barRef = useRef<HTMLDivElement>(null)
  const [marks, setMarks] = useState<PlacedMark[]>([])
  const [shown, setShown] = useState({ top: 0, height: 0 })
  const showResolved = useCommentsStore((s) => s.showResolved)
  const entryId = useOverviewStore((s) => s.entryId)
  const entry = useProjectStore((s) => (entryId ? s.project.codex[entryId] : undefined))
  const codex = useProjectStore((s) => s.project.codex)

  // The mounted chapter editor, followed as chapters open (it registers just after this first renders).
  const editor = useSyncExternalStore(editorBridge.subscribe, editorBridge.get)

  useEffect(() => {
    const page = pageRef.current
    const bar = barRef.current
    if (!editor || !page || !bar) return
    const scale = () => bar.clientHeight / Math.max(page.scrollHeight, 1)
    const measureView = () => setShown({ top: page.scrollTop * scale(), height: page.clientHeight * scale() })
    const measure = () => {
      if (editor.isDestroyed) return
      const { state, view } = editor
      const find = findKey.getState(state)
      const all = overviewMarks(state.doc, {
        comments: collectComments(state.doc).filter((c) => showResolved || !c.resolved),
        issues: proofIssues(state),
        matches: find?.matches,
        current: find?.current,
        entry,
      })
      const top = page.getBoundingClientRect().top - page.scrollTop
      const k = scale()
      const placed: PlacedMark[] = []
      for (const m of all) {
        try {
          placed.push({ ...m, y: (view.coordsAtPos(m.from).top - top) * k })
        } catch {
          // A position that no longer maps (mid-update): it's placed on the next pass.
        }
      }
      setMarks(thinMarks(placed.sort((a, b) => a.y - b.y)))
      measureView()
    }
    let frame = 0
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }
    measure()
    editor.on('transaction', schedule)
    page.addEventListener('scroll', measureView, { passive: true })
    const resized = new ResizeObserver(schedule)
    resized.observe(page)
    resized.observe(bar)
    // The text reflows as the page narrows or the font changes.
    resized.observe(editor.view.dom)
    return () => {
      cancelAnimationFrame(frame)
      editor.off('transaction', schedule)
      page.removeEventListener('scroll', measureView)
      resized.disconnect()
    }
  }, [editor, pageRef, showResolved, entry])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const page = pageRef.current
    if (e.button !== 0 || !editor || !page) return
    e.preventDefault()
    const box = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - box.top
    const near = markAt(marks, laneAt(e.clientX - box.left), y, HIT)
    if (near) jumpTo(editor, near)
    else page.scrollTo({ top: (y / e.currentTarget.clientHeight) * page.scrollHeight - page.clientHeight / 2 })
  }

  const menu = (e: MouseEvent) => {
    const characters = Object.values(codex)
      .filter((c) => c.kind === 'character' && c.name.trim())
      .sort((a, b) => a.name.localeCompare(b.name))
    const set = useOverviewStore.getState().setEntry
    openContextMenu(e, [
      { label: 'No character', checked: !entryId, onSelect: () => set(null) },
      ...characters.map((c) => ({ label: `Where ${c.name} appears`, checked: c.id === entryId, onSelect: () => set(c.id) })),
      { kind: 'separator' },
      { label: 'Hide the overview bar', onSelect: () => usePrefsStore.getState().set({ overviewBar: false }) },
    ])
  }

  return (
    // Pointer only: everything on it has a keyboard way in (find, the comment margin, the proofreading panel).
    <div ref={barRef} className="overview-bar" aria-hidden onPointerDown={onPointerDown} onContextMenu={menu}>
      <div className="overview-shown" style={{ top: shown.top, height: shown.height }} />
      {marks.map((m, i) => (
        <div key={i} className={`overview-mark overview-mark--${m.kind}`} style={{ top: m.y }} data-tip={m.label} />
      ))}
    </div>
  )
}
