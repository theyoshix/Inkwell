import { useKeys } from '@/ui'
import type { Editor } from '@tiptap/react'
import { useEffect, useReducer, useRef, type KeyboardEvent } from 'react'
import { findKey } from './findExtension'
import { useFindBarStore } from './findBarStore'
import './find.css'

/**
 * Find & replace bar above the manuscript (Ctrl+F / Ctrl+H).
 * Enter / Shift+Enter: next / previous. Escape: close and return to the text.
 */
export function FindBar({ editor, chapterId }: { editor: Editor; chapterId: string }) {
  const bar = useFindBarStore()
  const replaceKeys = useKeys('search.replace')
  const inputRef = useRef<HTMLInputElement>(null)
  // Re-render on editor transactions so the "3 of 12" count stays live.
  const [, rerender] = useReducer((n: number) => n + 1, 0)

  useEffect(() => {
    editor.on('transaction', rerender)
    return () => void editor.off('transaction', rerender)
  }, [editor])

  // Push the search into the editor whenever it changes (and when the chapter changes).
  const { open, query, caseSensitive, wholeWord } = bar
  useEffect(() => {
    if (open) editor.commands.setFindOptions({ query, caseSensitive, wholeWord })
    else editor.commands.clearFind()
  }, [editor, open, query, caseSensitive, wholeWord])

  // A jump from project search: runs after the options above reached the editor.
  const { pendingJump, clearJump } = bar
  useEffect(() => {
    if (!pendingJump || pendingJump.chapterId !== chapterId) return
    editor.commands.findSelect(pendingJump.index)
    clearJump()
  }, [editor, chapterId, pendingJump, clearJump])

  useEffect(() => {
    if (bar.open) inputRef.current?.select()
  }, [bar.open, bar.focusRequest])

  if (!bar.open) return null

  const state = findKey.getState(editor.state)
  const total = state?.matches.length ?? 0
  const current = state && state.current >= 0 ? state.current + 1 : 0

  const close = () => {
    bar.close()
    editor.commands.focus()
  }
  const step = (dir: 1 | -1) => editor.commands.findStep(dir)

  /** Enter in a text field runs its action. (Escape is handled for the whole bar.) */
  const onKey = (e: KeyboardEvent, onEnter: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onEnter()
    }
  }

  return (
    <div
      className="find-bar"
      role="search"
      aria-label="Find in chapter"
      onKeyDown={(e) => {
        // From any field or button: close and put the cursor back in the text.
        if (e.key === 'Escape') {
          e.preventDefault()
          close()
        }
      }}
    >
      <div className="find-row">
        <button
          className={`icon-btn find-toggle ${bar.replaceMode ? 'find-toggle--on' : ''}`}
          onClick={() => bar.set({ replaceMode: !bar.replaceMode })}
          aria-label="Toggle replace"
          aria-pressed={bar.replaceMode}
          data-tip="Replace"
          data-tip-keys={replaceKeys}
        >
          ⇄
        </button>
        <input
          ref={inputRef}
          className="find-input"
          value={bar.query}
          placeholder="Find in chapter"
          aria-label="Find"
          onChange={(e) => bar.set({ query: e.target.value })}
          onKeyDown={(e) => onKey(e, () => step(e.shiftKey ? -1 : 1))}
        />
        <span className={`find-count ${bar.query && !total ? 'find-count--none' : ''}`} aria-live="polite">
          {bar.query ? (total ? `${current} of ${total}` : 'No results') : ''}
        </span>
        <button
          className={`icon-btn find-toggle ${bar.caseSensitive ? 'find-toggle--on' : ''}`}
          onClick={() => bar.set({ caseSensitive: !bar.caseSensitive })}
          aria-pressed={bar.caseSensitive}
          aria-label="Match case"
          data-tip="Match case"
        >
          Aa
        </button>
        <button
          className={`icon-btn find-toggle ${bar.wholeWord ? 'find-toggle--on' : ''}`}
          onClick={() => bar.set({ wholeWord: !bar.wholeWord })}
          aria-pressed={bar.wholeWord}
          aria-label="Whole words"
          data-tip="Whole words only"
        >
          <u>ab</u>
        </button>
        <button className="icon-btn" disabled={!total} onClick={() => step(-1)} aria-label="Previous match" data-tip="Previous" data-tip-keys="Shift+Enter">↑</button>
        <button className="icon-btn" disabled={!total} onClick={() => step(1)} aria-label="Next match" data-tip="Next" data-tip-keys="Enter">↓</button>
        <button className="icon-btn" onClick={close} aria-label="Close find" data-tip="Close" data-tip-keys="Esc">×</button>
      </div>
      {bar.replaceMode && (
        <div className="find-row find-row--replace">
          <input
            className="find-input"
            value={bar.replacement}
            placeholder="Replace with"
            aria-label="Replace with"
            onChange={(e) => bar.set({ replacement: e.target.value })}
            onKeyDown={(e) => onKey(e, () => editor.commands.replaceCurrent(bar.replacement))}
          />
          <button disabled={!total} onClick={() => editor.commands.replaceCurrent(bar.replacement)} data-tip="Replace this match" data-tip-keys="Enter">
            Replace
          </button>
          <button disabled={!total} onClick={() => editor.commands.replaceAll(bar.replacement)} data-tip="Replace every match (one undo)">
            All
          </button>
        </div>
      )}
    </div>
  )
}
