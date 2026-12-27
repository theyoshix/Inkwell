import { useEffect, useMemo, useRef, useState } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { runSavedPrompt } from '@/features/savedPrompts/runSavedPrompt'
import { useSavedPromptsStore } from '@/features/savedPrompts/savedPromptsStore'
import { useHistoryStore } from '@/features/navigation/historyStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { BAR_MENUS } from '../menuBar'
import { filterPalette, menuCommands, placeCommands, promptCommands, visitedIds, type PaletteCommand } from './paletteCommands'
import { usePaletteStore } from './paletteStore'
import './palette.css'

/** The command palette (Ctrl+Shift+P): every menu command by name, and places to go. */
export function CommandPalette() {
  const open = usePaletteStore((s) => s.open)
  return open ? <PaletteBody /> : null
}

/** The menus in the order the palette lists them: getting about and the story's tools before files. */
const LISTED = ['View', 'Story', 'Edit', 'File', 'Help'].flatMap((name) => BAR_MENUS.filter((m) => m.label === name))

const openPlace = {
  chapter: (id: string) => useWorkspaceStore.getState().openChapter(id),
  entry: (id: string) => {
    const ws = useWorkspaceStore.getState()
    ws.showCanvas()
    ws.focusCard(id)
    ws.inspectEntry(id)
  },
}

function PaletteBody() {
  const project = useProjectStore((s) => s.project)
  const used = usePaletteStore((s) => s.recent)
  // Where the writer was lately, then the commands they used: what an empty palette opens on.
  const [recent] = useState(() => [...visitedIds(useHistoryStore.getState()), ...used])
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  // Where focus was, so commands that act on it (Undo in a field) still can.
  const [previous] = useState(() => document.activeElement)
  // Built once per opening, from the menus as they are right now (before the input takes focus).
  const [commands] = useState(() => {
    const prompts = useAiStore.getState().busy ? [] : useSavedPromptsStore.getState().prompts
    return [...menuCommands(LISTED), ...promptCommands(prompts, (prompt) => runSavedPrompt({ prompt, extra: '' }))]
  })
  const places = useMemo(() => placeCommands(project, openPlace), [project])
  const rows = useMemo(() => filterPalette(query, commands, places, recent), [query, commands, places, recent])
  const current = Math.min(active, rows.length - 1)

  const close = (refocus = true) => {
    usePaletteStore.getState().setOpen(false)
    if (refocus && previous instanceof HTMLElement) previous.focus({ preventScroll: true })
  }
  const run = (cmd: PaletteCommand) => {
    close()
    usePaletteStore.getState().remember(cmd.id)
    cmd.run()
  }

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [current, rows])

  const onKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation()
    const move = (to: number) => {
      e.preventDefault()
      if (rows.length) setActive((to + rows.length) % rows.length)
    }
    if (e.key === 'ArrowDown') move(current + 1)
    else if (e.key === 'ArrowUp') move(current - 1)
    else if (e.key === 'PageDown') move(Math.min(current + 8, rows.length - 1))
    else if (e.key === 'PageUp') move(Math.max(current - 8, 0))
    else if (e.key === 'Enter' && rows[current]) {
      e.preventDefault()
      run(rows[current])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }

  return (
    <div className="dialog-backdrop palette-backdrop" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKeyDown}>
        <input
          className="palette-input"
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={rows[current] ? `palette-row-${current}` : undefined}
          placeholder="Type a command, chapter or codex name…"
          value={query}
          spellCheck={false}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
        />
        <div className="palette-list" id="palette-list" role="listbox" ref={listRef}>
          {rows.length === 0 && <div className="palette-empty">Nothing by that name.</div>}
          {rows.map((cmd, i) => (
            <div
              key={cmd.id}
              id={`palette-row-${i}`}
              role="option"
              aria-selected={i === current}
              className={`palette-row ${i === current ? 'palette-row--active' : ''}`}
              onPointerMove={() => i !== current && setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => run(cmd)}
            >
              <span className="palette-label">
                {cmd.label}
                {cmd.checked && <span className="palette-on"> · on</span>}
              </span>
              <span className="palette-group">{!query.trim() && used.includes(cmd.id) ? 'Recent' : cmd.group}</span>
              {cmd.keys && <kbd className="menu-keys">{cmd.keys}</kbd>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
