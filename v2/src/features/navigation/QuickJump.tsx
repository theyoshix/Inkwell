import { useMemo, useState, type KeyboardEvent } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { fuzzyFilter } from '@/lib/text/fuzzy'
import './navigation.css'

interface JumpItem {
  id: string
  label: string
  detail: string
  run: () => void
}

/** Ctrl+K: fuzzy-jump to any chapter or codex entry. */
export function QuickJump() {
  const open = useWorkspaceStore((s) => s.quickJumpOpen)
  return open ? <QuickJumpDialog /> : null
}

function QuickJumpDialog() {
  const project = useProjectStore((s) => s.project)
  const ws = useWorkspaceStore.getState()
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)

  const items = useMemo<JumpItem[]>(() => {
    const close = () => ws.setQuickJumpOpen(false)
    const chapters = project.chapterOrder.map((id, i) => {
      const c = project.chapters[id]
      return {
        id,
        label: `${i + 1}. ${c.title}`,
        detail: `Chapter · ${c.wordCount.toLocaleString()} words`,
        run: () => { ws.openChapter(id); close() },
      }
    })
    const entries = Object.values(project.codex).map((e) => ({
      id: e.id,
      label: e.name,
      detail: e.kind,
      run: () => { ws.showCanvas(); ws.focusCard(e.id); ws.inspectEntry(e.id); close() },
    }))
    return [...chapters, ...entries]
  }, [project, ws])

  const results = query ? fuzzyFilter(query, items, (i) => i.label) : items
  const active = Math.min(cursor, Math.max(0, results.length - 1))

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(active + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor(Math.max(0, active - 1)) }
    else if (e.key === 'Enter') results[active]?.run()
    else if (e.key === 'Escape') ws.setQuickJumpOpen(false)
  }

  return (
    <div className="qj-backdrop" onMouseDown={() => ws.setQuickJumpOpen(false)}>
      <div className="qj" role="dialog" aria-label="Quick jump" onMouseDown={(e) => e.stopPropagation()}>
        <input
          autoFocus
          className="qj-input"
          placeholder="Jump to chapter, character, place…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setCursor(0) }}
          onKeyDown={onKeyDown}
        />
        <ul className="qj-list" role="listbox">
          {results.slice(0, 12).map((item, i) => (
            <li
              key={item.id}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'qj-item qj-item--active' : 'qj-item'}
              onMouseEnter={() => setCursor(i)}
              onClick={item.run}
            >
              <span>{item.label}</span>
              <span className="qj-detail">{item.detail}</span>
            </li>
          ))}
          {results.length === 0 && <li className="qj-empty">No matches</li>}
        </ul>
      </div>
    </div>
  )
}
