import { useState } from 'react'
import { fuzzyFilter } from '@/lib/text/fuzzy'
import { isHelp } from '@/features/ai/requests'
import { runSavedPrompt } from './runSavedPrompt'
import type { SavedPrompt } from './savedPrompts'
import { useSavedPromptsStore } from './savedPromptsStore'
import './savedPrompts.css'

/** What the message box needs to show the menu and hand it its keys. */
export interface SlashMenu {
  /** The list, to put over the message box; null when it's not wanted. */
  menu: React.ReactNode
  /** Takes the keys that move in the list. @returns whether it took this one. */
  onKey: (e: React.KeyboardEvent) => boolean
  /** For the message box, so a screen reader follows the list. */
  aria: { 'aria-controls'?: string; 'aria-activedescendant'?: string }
}

/**
 * The writer's saved prompts, listed while the message is "/" and the start
 * of a name. The last row opens the dialog to write or change them.
 * @param onDone - Clears the message once a row was chosen.
 */
export function useSlashMenu(text: string, onDone: () => void): SlashMenu {
  const prompts = useSavedPromptsStore((s) => s.prompts)
  const [active, setActive] = useState(0)
  // The text Escape was pressed on: the list stays away until it changes.
  const [hiddenFor, setHiddenFor] = useState<string | null>(null)
  const query = /^\/([^\n]*)$/.exec(text)?.[1]
  const found = query === undefined ? [] : fuzzyFilter(query, prompts, (p) => p.name)
  // With nothing by that name it's an ordinary message, or a name with more after it.
  // "/help" is Inkwell's own, whatever the prompts are called.
  if (query === undefined || isHelp(text) || hiddenFor === text || (query.trim() && !found.length)) return { menu: null, onKey: () => false, aria: {} }

  const rows: (SavedPrompt | null)[] = [...found, null]
  const current = Math.min(active, rows.length - 1)
  const choose = (row: SavedPrompt | null) => {
    setActive(0)
    if (!row) {
      onDone()
      useSavedPromptsStore.getState().show()
    } else if (runSavedPrompt({ prompt: row, extra: '' })) onDone()
  }
  return {
    aria: { 'aria-controls': 'slash-menu', 'aria-activedescendant': `slash-row-${current}` },
    onKey: (e) => {
      if (e.key === 'ArrowDown') setActive((current + 1) % rows.length)
      else if (e.key === 'ArrowUp') setActive((current - 1 + rows.length) % rows.length)
      else if (e.key === 'Enter' && !e.shiftKey) choose(rows[current])
      else if (e.key === 'Escape') setHiddenFor(text)
      else return false
      e.preventDefault()
      e.stopPropagation()
      return true
    },
    menu: (
      <div className="slash-menu" id="slash-menu" role="listbox" aria-label="Saved prompts">
        {rows.map((row, i) => (
          <div
            key={row?.id ?? 'edit'}
            id={`slash-row-${i}`}
            role="option"
            aria-selected={i === current}
            className={row ? 'slash-row' : 'slash-row slash-row--edit'}
            onPointerMove={() => i !== current && setActive(i)}
            // Keeps the message box focused.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(row)}
          >
            {row ? (
              <>
                <span className="saved-prompts-name">{row.name}</span>
                <span className="saved-prompts-text">{row.text}</span>
              </>
            ) : prompts.length ? (
              'Edit saved prompts…'
            ) : (
              'Save a prompt you ask often…'
            )}
          </div>
        ))}
      </div>
    ),
  }
}
