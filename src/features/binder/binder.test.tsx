// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The chat store asks the model server for its window when loaded: no server here.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import { useProjectStore } from '@/features/project/projectStore'
import { smallStory } from '@/testing/smallStory'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useMenuStore, type MenuItem } from '@/ui'
import { Binder } from './Binder'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('a right-click in the chapter list', () => {
  let root: Root
  let host: HTMLElement
  const menuAt = async (selector: string) => {
    await act(async () => void host.querySelector(selector)!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))
    const items = (useMenuStore.getState().open?.entries ?? []).filter((e): e is MenuItem => 'onSelect' in e)
    useMenuStore.getState().close()
    return items
  }

  beforeEach(async () => {
    useProjectStore.setState({ project: smallStory() })
    useProjectStore.getState().addChapter()
    host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    await act(async () => root.render(<Binder />))
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
  })

  it('adds a chapter or a part on empty space, and opens the new chapter', async () => {
    const items = await menuAt('.binder')
    expect(items.map((i) => i.label)).toEqual(['New chapter', 'New part…'])
    const before = useProjectStore.getState().project.chapterOrder.length
    await act(async () => items[0].onSelect())
    const { chapterOrder } = useProjectStore.getState().project
    expect(chapterOrder).toHaveLength(before + 1)
    expect(useWorkspaceStore.getState().activeChapterId).toBe(chapterOrder.at(-1))
  })

  it('keeps a chapter’s own menu on a chapter', async () => {
    expect((await menuAt('.binder-row')).map((i) => i.label)).toContain('Delete chapter…')
  })
})
