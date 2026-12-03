import { useEffect, type KeyboardEvent, type MouseEvent } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon, keysFor, openContextMenu, useKeys, usePrefsStore } from '@/ui'
import { useTabsStore } from './tabsStore'
import './tabs.css'

/**
 * The chapter tabs over the writing page: the chapters opened this session.
 * Click one to go back to it; × or a middle click closes it, and the
 * right-click menu closes others. Shown once two chapters have been opened,
 * unless turned off in Settings → Writing. Arrow keys move along the strip,
 * Delete closes the focused tab.
 */
export function ChapterTabs() {
  const tabs = useTabsStore((s) => s.tabs)
  const enabled = usePrefsStore((s) => s.chapterTabs)
  const active = useWorkspaceStore((s) => s.activeChapterId)
  const chapters = useProjectStore((s) => s.project.chapters)
  const order = useProjectStore((s) => s.project.chapterOrder)
  const closeKeys = useKeys('tabs.close')
  const shown = enabled && tabs.length >= 2

  // Keep the open chapter's tab in view when the strip scrolls.
  useEffect(() => {
    if (shown && active) document.querySelector(`.chapter-tab[data-chapter="${CSS.escape(active)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [shown, active])

  if (!shown) return null

  const store = useTabsStore.getState()
  const open = (id: Id) => useWorkspaceStore.getState().openChapter(id)
  const focusTab = (id: Id) => document.querySelector<HTMLElement>(`.chapter-tab[data-chapter="${CSS.escape(id)}"]`)?.focus()

  const onKeyDown = (e: KeyboardEvent, id: Id) => {
    const at = tabs.indexOf(id)
    const to = e.key === 'ArrowLeft' ? tabs[at - 1] : e.key === 'ArrowRight' ? tabs[at + 1] : e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs.at(-1) : undefined
    if (to) {
      e.preventDefault()
      open(to)
      // The strip re-renders with the new tab selected; keep the keyboard on it.
      setTimeout(() => focusTab(to))
    } else if (e.key === 'Delete') {
      e.preventDefault()
      const next = tabs[at + 1] ?? tabs[at - 1]
      store.close(id)
      if (next) setTimeout(() => focusTab(next))
    }
  }

  const menu = (e: MouseEvent, id: Id) =>
    openContextMenu(e, [
      { label: 'Close', keys: id === active ? keysFor('tabs.close') : undefined, onSelect: () => store.close(id) },
      { label: 'Close others', onSelect: () => store.closeOthers(id) },
      { label: 'Close tabs to the right', disabled: tabs.indexOf(id) === tabs.length - 1, onSelect: () => store.closeToRight(id) },
    ])

  return (
    <div className="chapter-tabs" role="tablist" aria-label="Open chapters">
      {tabs.map((id) => {
        const chapter = chapters[id]
        if (!chapter) return null
        const selected = id === active
        const title = chapter.title.trim() || 'Untitled'
        return (
          <div
            key={id}
            className={selected ? 'chapter-tab-wrap chapter-tab-wrap--active' : 'chapter-tab-wrap'}
            onAuxClick={(e) => {
              if (e.button !== 1) return
              e.preventDefault()
              store.close(id)
            }}
            // A middle press would otherwise start the browser's autoscroll.
            onMouseDown={(e) => e.button === 1 && e.preventDefault()}
            onContextMenu={(e) => menu(e, id)}
          >
            <button
              className="chapter-tab"
              role="tab"
              data-chapter={id}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => open(id)}
              onKeyDown={(e) => onKeyDown(e, id)}
              data-tip={`Chapter ${order.indexOf(id) + 1}: ${title}`}
            >
              {title}
            </button>
            <button
              className="chapter-tab-close"
              tabIndex={-1}
              aria-label={`Close ${title}`}
              onClick={() => store.close(id)}
              data-tip="Close the tab"
              data-tip-keys={selected ? closeKeys : undefined}
            >
              <Icon name="close" size={12} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
