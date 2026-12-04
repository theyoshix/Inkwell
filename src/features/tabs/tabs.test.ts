import { afterEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { closeTabs, keepExisting, NO_TABS, openTab, stepTab, type TabsState } from './tabs'
import { useTabsStore } from './tabsStore'

const opened = (...ids: string[]): TabsState => ids.reduce<{ s: TabsState; from: string | null }>(({ s, from }, id) => ({ s: openTab(s, id, from), from: id }), { s: NO_TABS, from: null }).s

describe('chapter tabs', () => {
  it('adds a tab next to the one it was opened from, once', () => {
    let s = opened('a', 'b', 'c')
    expect(s.tabs).toEqual(['a', 'b', 'c'])
    s = openTab(s, 'x', 'a')
    expect(s.tabs).toEqual(['a', 'x', 'b', 'c'])
    s = openTab(s, 'b', 'x')
    expect(s.tabs).toEqual(['a', 'x', 'b', 'c'])
    expect(s.recent).toEqual(['b', 'x', 'c', 'a'])
    expect(openTab(NO_TABS, 'a', 'gone').tabs).toEqual(['a'])
  })

  it('drops the tab used longest ago past the limit', () => {
    let s = opened('a', 'b', 'c')
    s = openTab(s, 'a', 'c') // a is used again, so b is now the oldest
    s = openTab(s, 'd', 'a', 3)
    expect(s.tabs).toEqual(['a', 'd', 'c'])
    expect(s.recent).toEqual(['d', 'a', 'c'])
  })

  it('closes tabs, showing the nearest one when the open chapter goes', () => {
    const s = opened('a', 'b', 'c', 'd')
    expect(closeTabs(s, ['b'], 'b')).toMatchObject({ tabs: ['a', 'c', 'd'], show: 'c' })
    expect(closeTabs(s, ['d'], 'd').show).toBe('c')
    expect(closeTabs(s, ['c', 'd'], 'c').show).toBe('b')
    expect(closeTabs(s, ['a'], 'c')).toMatchObject({ tabs: ['b', 'c', 'd'], show: null })
    expect(closeTabs(opened('a'), ['a'], 'a')).toMatchObject({ tabs: [], recent: [], show: null })
  })

  it('steps round the tabs both ways', () => {
    expect(stepTab(['a', 'b', 'c'], 'c', 1)).toBe('a')
    expect(stepTab(['a', 'b', 'c'], 'a', -1)).toBe('c')
    expect(stepTab(['a', 'b', 'c'], 'gone', 1)).toBe('a')
    expect(stepTab(['a'], 'a', 1)).toBeNull()
  })

  it('keeps only tabs whose chapters exist', () => {
    const s = opened('a', 'b')
    expect(keepExisting(s, () => true)).toBe(s)
    expect(keepExisting(s, (id) => id !== 'a')).toEqual({ tabs: ['b'], recent: ['b'] })
  })
})

describe('the tabs store', () => {
  afterEach(() => useTabsStore.setState(NO_TABS))

  const chapters = () => {
    const { addChapter } = useProjectStore.getState()
    return [addChapter(), addChapter(), addChapter()]
  }

  it('follows the open chapter, and closing the open tab shows the next', () => {
    const [a, b, c] = chapters()
    const ws = useWorkspaceStore.getState()
    ws.openChapter(a)
    ws.openChapter(b)
    ws.openChapter(c)
    expect(useTabsStore.getState().tabs.slice(-3)).toEqual([a, b, c])
    ws.openChapter(a)
    useTabsStore.getState().close(a)
    expect(useWorkspaceStore.getState().activeChapterId).toBe(b)
    expect(useTabsStore.getState().step(1)).toBe(true)
    expect(useWorkspaceStore.getState().activeChapterId).toBe(c)
    useTabsStore.getState().closeOthers(b)
    expect(useTabsStore.getState().tabs).toEqual([b])
    expect(useWorkspaceStore.getState().activeChapterId).toBe(b)
    expect(useTabsStore.getState().step(1)).toBe(false)
  })

  it("drops a deleted chapter's tab", () => {
    const [a, b] = chapters()
    useWorkspaceStore.getState().openChapter(a)
    useWorkspaceStore.getState().openChapter(b)
    useProjectStore.getState().deleteChapter(a)
    expect(useTabsStore.getState().tabs).not.toContain(a)
    expect(useTabsStore.getState().tabs).toContain(b)
  })
})
