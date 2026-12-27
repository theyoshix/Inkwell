// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The chat store asks the model server for its window when loaded: no server here.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import type { CodexEntry, Project } from '@/domain/types'
import { emptyHistory } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSearchStore } from '@/features/search/searchStore'
import { useMenuStore } from '@/ui'
import { codexGroups } from './codexList'
import { CodexPanel } from './CodexPanel'
import { useCodexPanelStore } from './codexPanelStore'
import { useFloatingCards } from './pinnedCards'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const entry = (id: string, name: string, more: Partial<CodexEntry> = {}): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {}, ...more })
const book: Project = {
  formatVersion: 2, id: 'codex-panel-test', title: 'T', author: '', chapterOrder: ['c1'],
  chapters: { c1: { id: 'c1', title: 'Ashfall', synopsis: '', status: 'draft', wordCount: 3, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mira ran.' }] }] } } },
  codex: {
    voss: entry('voss', 'Voss', { summary: 'Hunts Mira for the guild.' }),
    mira: entry('mira', 'Mira', { aliases: ['the thief'] }),
    blank: entry('blank', ''),
    salt: entry('salt', 'Saltgate', { kind: 'location' }),
    odd: entry('odd', 'Oddment', { kind: 'kind_gone' }),
  },
  relationships: [], canvas: { positions: {} },
}
const names = (query?: string) => codexGroups(book, query).map((g) => [g.kind.label, ...g.entries.map((e) => e.name)])

describe('codexGroups', () => {
  it('lists every entry under its kind, by name, with unnamed ones and lost kinds last', () => {
    expect(names()).toEqual([['Character', 'Mira', 'Voss', ''], ['Location', 'Saltgate'], ['Other', 'Oddment']])
  })
  it('finds names first, then other names and details', () => {
    expect(names('mira')).toEqual([['Character', 'Mira', 'Voss']])
    expect(names('THIEF')).toEqual([['Character', 'Mira']])
    expect(names('nobody')).toEqual([])
  })
})

describe('the codex panel', () => {
  let root: Root
  let host: HTMLElement
  const row = (id: string) => host.querySelector<HTMLElement>(`[data-id="${id}"]`)
  const click = (el: Element) => act(async () => (el as HTMLElement).click())

  beforeEach(async () => {
    useProjectStore.setState({ project: book, history: emptyHistory() })
    useFloatingCards.getState().load(book.id)
    useCodexPanelStore.setState({ open: true, query: '', folded: new Set() })
    host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    await act(async () => root.render(<CodexPanel />))
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
    localStorage.clear()
  })

  it('says how much of the story each one is in', () => {
    expect(row('mira')!.getAttribute('aria-label')).toBe('Mira, in 1 chapter')
    expect(row('salt')!.getAttribute('aria-label')).toBe('Saltgate, not in the story yet')
  })

  it('opens a floating card while writing, and the entry beside its card on the canvas', async () => {
    await act(async () => useWorkspaceStore.setState({ view: 'write', activeChapterId: 'c1' }))
    await click(row('voss')!)
    expect(useFloatingCards.getState().cards.map((c) => c.entryId)).toEqual(['voss'])
    expect(row('voss')!.getAttribute('aria-current')).toBe('true')
    await act(async () => useWorkspaceStore.setState({ view: 'canvas' }))
    await click(row('mira')!)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'canvas', inspectedEntryId: 'mira', focusCardId: 'mira' })
    expect(useFloatingCards.getState().cards).toHaveLength(1)
  })

  it('folds a kind, but still finds what is in it', async () => {
    await click(host.querySelector('.codex-kind-name')!)
    expect(row('mira')).toBeNull()
    await act(async () => useCodexPanelStore.getState().setQuery('mira'))
    expect(row('mira')).not.toBeNull()
  })

  it('adds from a right-click: any kind on empty space, the same kind on a heading or an entry', async () => {
    const menuAt = async (selector: string) => {
      await act(async () => void host.querySelector(selector)!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))
      const labels = (useMenuStore.getState().open?.entries ?? []).map((e) => ('label' in e ? e.label : ''))
      useMenuStore.getState().close()
      return labels
    }
    expect(await menuAt('.codex-list')).toEqual(expect.arrayContaining(['New character', 'New location', 'New item']))
    expect(await menuAt('.codex-kind')).toEqual(['New character', 'Fold'])
    expect(await menuAt('[data-id="salt"]')).toContain('New location')
    expect(await menuAt('.codex-find')).toEqual([])
  })

  it('gives way to Find, and takes its place back', () => {
    useSearchStore.getState().openPanel()
    expect(useCodexPanelStore.getState().open).toBe(false)
    useCodexPanelStore.getState().openPanel()
    expect(useSearchStore.getState().open).toBe(false)
  })
})
