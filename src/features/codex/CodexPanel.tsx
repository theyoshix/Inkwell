import { useDeferredValue, useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from 'react'
import { entryLabel, kindNoun, kindPlural, kindsOf } from '@/domain/kinds'
import type { CodexEntry } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { findAppearances } from '@/features/canvas/storyMap'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { EmptyState, Icon, openContextMenu, openMenuBelow, type MenuEntry } from '@/ui'
import { codexGroups } from './codexList'
import { useCodexPanelStore } from './codexPanelStore'
import { codexRowMenu, newFromCodex, openFromCodex } from './entryCommands'
import { useFloatingCards } from './pinnedCards'
import './codexPanel.css'

/**
 * The codex, shown in place of the chapters: everyone and everything in the
 * book, under their kinds. Click one to open it: at its card on the canvas,
 * or as a floating card over any other view. Whoever is open is marked, so
 * the list and the canvas keep in step.
 */
export function CodexPanel() {
  const { query, folded, setQuery, toggle, close } = useCodexPanelStore()
  const project = useProjectStore((s) => s.project)
  // The prose changes on every keystroke: count chapters again once typing settles.
  const settled = useDeferredValue(project)
  const appearances = useMemo(() => findAppearances(settled), [settled])
  const groups = useMemo(() => codexGroups(project, query), [project, query])
  const inspected = useWorkspaceStore((s) => (s.view === 'canvas' ? s.inspectedEntryId : null))
  const cards = useFloatingCards((s) => s.cards)
  const list = useRef<HTMLDivElement>(null)
  const total = Object.keys(project.codex).length
  const looking = query.trim() !== ''

  // An entry opened elsewhere (its card on the canvas) comes into sight here.
  useEffect(() => {
    if (inspected) list.current?.querySelector(`[data-id="${CSS.escape(inspected)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [inspected])

  const newMenu = (): MenuEntry[] =>
    kindsOf(project).map((k) => ({ label: `New ${kindNoun(k)}`, icon: <span className={`kind-swatch kind-swatch--${k.id}`} />, onSelect: () => void newFromCodex(k.id) }))

  /** A right-click anywhere that isn't an entry adds one, like the +. The search keeps its own menu. */
  const addMenu = (e: MouseEvent) => {
    if (!(e.target instanceof HTMLInputElement)) openContextMenu(e, newMenu())
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return
    if (e.key === 'Escape') {
      e.preventDefault()
      if (looking) setQuery('')
      else close()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      // Between the rows, and down into them from the search.
      const rows = [...(list.current?.querySelectorAll<HTMLElement>('.codex-row, .codex-kind-name') ?? [])]
      const next = rows[rows.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]
      if (!next) return
      e.preventDefault()
      next.focus()
    } else if (e.key === 'Enter' && e.target instanceof HTMLInputElement && looking && groups[0]) {
      e.preventDefault()
      openFromCodex(groups[0].entries[0].id)
    }
  }

  const row = (entry: CodexEntry) => {
    const chapters = appearances.byEntry[entry.id]?.length ?? 0
    const open = entry.id === inspected || cards.some((c) => c.entryId === entry.id && !c.collapsed)
    const where = chapters ? `in ${chapters} ${chapters === 1 ? 'chapter' : 'chapters'}` : 'not in the story yet'
    return (
      <li key={entry.id}>
        <button
          className={open ? 'codex-row codex-row--open' : 'codex-row'}
          data-id={entry.id}
          aria-label={`${entryLabel(project, entry)}, ${where}`}
          aria-current={open || undefined}
          data-tip={entry.summary || undefined}
          onClick={() => openFromCodex(entry.id)}
          onContextMenu={(e) => openContextMenu(e, codexRowMenu(entry))}
        >
          <CardFace kind={entry.kind} name={entry.name || '?'} image={entry.image ? project.images?.[entry.image] : undefined} size={24} />
          <span className={entry.name.trim() ? 'codex-row-name' : 'codex-row-name codex-row-name--none'}>{entryLabel(project, entry)}</span>
          <span className="codex-row-count">{chapters ? `${chapters} ch` : 'not yet'}</span>
        </button>
      </li>
    )
  }

  return (
    <nav className="codex-panel" aria-label="Codex" data-area="codex" onKeyDown={onKeyDown} onContextMenu={addMenu}>
      <div className="binder-head">
        <span>Codex</span>
        <button className="icon-btn" data-tip="New entry" aria-label="New codex entry" aria-haspopup="menu" onClick={(e) => openMenuBelow(e.currentTarget, newMenu())}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      {total > 0 && (
        <input className="codex-find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Find among ${total}`} aria-label="Find in the codex" data-area-start />
      )}
      <div className="codex-list" ref={list}>
        {total === 0 && (
          <EmptyState title="Nobody here yet" compact action={{ label: 'Add a character', onClick: () => void newFromCodex('character') }}>
            The people, places and things of your book, all in one list.
          </EmptyState>
        )}
        {total > 0 && groups.length === 0 && <p className="codex-none muted">Nothing here mentions “{query.trim()}”.</p>}
        {groups.map(({ kind, entries }) => {
          // Looking for something shows it, folded or not.
          const shown = looking || !folded.has(kind.id)
          return (
            <section key={kind.id} aria-label={kindPlural(kind)}>
              <div className="codex-kind" onContextMenu={(e) => openContextMenu(e, [{ label: `New ${kindNoun(kind)}`, onSelect: () => void newFromCodex(kind.id) }, { label: shown ? 'Fold' : 'Unfold', disabled: looking, onSelect: () => toggle(kind.id) }])}>
                <button className="codex-kind-name" aria-expanded={shown} onClick={() => toggle(kind.id)}>
                  <Icon name={shown ? 'chevronDown' : 'chevronRight'} size={14} />
                  <span>{kindPlural(kind)}</span>
                  <span className="codex-kind-count">{entries.length}</span>
                </button>
                <button className="icon-btn codex-kind-add" data-tip={`New ${kindNoun(kind)}`} aria-label={`New ${kindNoun(kind)}`} onClick={() => void newFromCodex(kind.id)}>
                  <Icon name="plus" size={13} />
                </button>
              </div>
              {shown && <ul>{entries.map(row)}</ul>}
            </section>
          )
        })}
      </div>
    </nav>
  )
}
