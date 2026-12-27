import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { openContextMenu, usePrefsStore } from '@/ui'
import { chapterRhythm, placeBars, rhythmTip, type SentenceLength } from './rhythm'
import './rhythm.css'

/** Pause after typing before the bars are drawn again. */
const PAUSE_MS = 200

/** Pixels a word. */
const WORD_PX = 1.5

/** Longest bar, the strip's width (rhythm.css). */
const BAR_MAX = 48

/** The least a paragraph's last bar stays above its bottom edge. */
const FOOT = 5

interface Bar extends SentenceLength {
  y: number
}

/** Level every sentence's bar with the page, `origin` being the strip's top. */
function layOut(editor: Editor, origin: number): Bar[] {
  const { view, state } = editor
  const bars: Bar[] = []
  const sentences = chapterRhythm(state.doc)
  for (let i = 0; i < sentences.length; ) {
    const { block } = sentences[i]
    let end = i
    while (end < sentences.length && sentences[end].block === block) end++
    const part = sentences.slice(i, end)
    i = end
    const el = view.nodeDOM(block)
    if (!(el instanceof HTMLElement)) continue
    const tops = part.map((s) => {
      const line = view.coordsAtPos(s.from, 1)
      return line.top + (line.bottom - line.top) * 0.3 - origin
    })
    placeBars(tops, el.getBoundingClientRect().bottom - origin - FOOT).forEach((y, n) => bars.push({ ...part[n], y }))
  }
  return bars
}

/**
 * Sentence rhythm: a bar for every sentence, as long as the sentence is,
 * level with where it starts and growing away from the text. Several in a
 * row of about the same length are drawn in the accent color. Hover for the
 * word count, click to select the sentence, right-click to hide it. Opt-in
 * (Story → Check → Word watch, Settings → Writing or the View menu).
 */
export function RhythmStrip({ editor }: { editor: Editor }) {
  const ref = useRef<HTMLDivElement>(null)
  const [bars, setBars] = useState<Bar[]>([])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const draw = () => {
      if (!editor.isDestroyed && ref.current) setBars(layOut(editor, ref.current.getBoundingClientRect().top))
    }
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(draw, PAUSE_MS)
    }
    draw()
    editor.on('update', later)
    // The text reflows as the page narrows or the font changes; this also catches a paragraph growing a line.
    let frame = 0
    const resized = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    })
    resized.observe(editor.view.dom)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      editor.off('update', later)
      resized.disconnect()
    }
  }, [editor])

  return (
    // Pointer only: it's a picture of the text beside it, which a screen reader already reads.
    <div
      ref={ref}
      className="rhythm-strip"
      aria-hidden
      onContextMenu={(e) => openContextMenu(e, [{ label: 'Hide sentence lengths', onSelect: () => usePrefsStore.getState().set({ sentenceRhythm: false }) }])}
    >
      {bars.map((bar, i) => (
        <div
          key={i}
          className={bar.run ? 'rhythm-bar rhythm-bar--run' : 'rhythm-bar'}
          style={{ top: bar.y, width: Math.min(Math.max(bar.words * WORD_PX, 3), BAR_MAX) }}
          data-tip={rhythmTip(bar)}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.preventDefault()
            const end = editor.state.doc.content.size
            editor.chain().focus(undefined, { scrollIntoView: false }).setTextSelection({ from: Math.min(bar.from, end), to: Math.min(bar.to, end) }).run()
          }}
        />
      ))}
    </div>
  )
}
