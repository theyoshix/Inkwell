import { afterEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useCanvasViewStore } from '@/ui/sky/canvasView'
import { NO_HISTORY, refresh, samePlace, step, visit, type History, type Place } from './history'
import { useHistoryStore } from './historyStore'

const ch = (chapterId: string, pos?: number): Place => ({ kind: 'chapter', chapterId, ...(pos === undefined ? {} : { pos }) })
const canvas = (entryId: string | null = null): Place => ({ kind: 'canvas', entryId, inspected: entryId !== null })
const all = () => true
const walk = (...places: Place[]) => places.reduce<History>((h, p) => visit(h, p), NO_HISTORY)

describe('history', () => {
  it('records new places and keeps the same one as one step', () => {
    const h = walk(canvas(), ch('a'), ch('a', 5), ch('b'))
    expect(h.back).toEqual([canvas(), ch('a', 5)])
    expect(h.current).toEqual(ch('b'))
    expect(samePlace(canvas('x'), canvas('y'))).toBe(false)
    expect(samePlace({ kind: 'view', view: 'outline' }, { kind: 'view', view: 'outline' })).toBe(true)
  })

  it('goes back and forward, and a new place clears what is ahead', () => {
    let h = walk(ch('a'), ch('b'), ch('c'))
    let moved = step(h, -1, all)!
    expect(moved.place).toEqual(ch('b'))
    moved = step(moved.history, -1, all)!
    expect(moved.place).toEqual(ch('a'))
    expect(step(moved.history, -1, all)).toBeNull()
    h = step(moved.history, 1, all)!.history
    expect(h.current).toEqual(ch('b'))
    expect(h.forward).toEqual([ch('c')])
    h = visit(h, canvas())
    expect(h.forward).toEqual([])
    expect(h.back).toEqual([ch('a'), ch('b')])
  })

  it('skips places that are gone', () => {
    const h = walk(ch('a'), ch('gone'), ch('c'))
    const moved = step(h, -1, (p) => !(p.kind === 'chapter' && p.chapterId === 'gone'))!
    expect(moved.place).toEqual(ch('a'))
    expect(moved.history.forward).toEqual([ch('c')])
  })

  it('keeps the caret and camera on the current place', () => {
    const view = { x: 10, y: 20, zoom: 0.5 }
    expect(refresh(walk(ch('a')), ch('a', 42)).current).toEqual(ch('a', 42))
    expect(refresh(walk(ch('a')), ch('b', 42)).current).toEqual(ch('a'))
    expect(refresh(walk(canvas('x')), { kind: 'canvas', entryId: null, inspected: false, viewport: view }).current).toEqual({ kind: 'canvas', entryId: 'x', inspected: true, viewport: view })
    expect(refresh(NO_HISTORY, ch('a')).current).toEqual(ch('a'))
  })

  it('caps how far back it goes', () => {
    const h = [1, 2, 3, 4, 5].reduce<History>((acc, n) => visit(acc, ch(`c${n}`), { max: 3 }), NO_HISTORY)
    expect(h.back).toEqual([ch('c2'), ch('c3'), ch('c4')])
  })
})

describe('the history store', () => {
  const flush = () => new Promise((r) => setTimeout(r))
  afterEach(() => useHistoryStore.setState(NO_HISTORY))

  it('records chapters, cards and views, and goes back to them', async () => {
    const store = useProjectStore.getState()
    const a = store.addChapter()
    const b = store.addChapter()
    const ws = useWorkspaceStore.getState()
    ws.showCanvas()
    await flush()
    useCanvasViewStore.getState().setView({ x: 5, y: 6, zoom: 0.8 })
    ws.openChapter(a)
    await flush()
    ws.openChapter(b)
    await flush()
    ws.showOutline()
    await flush()
    expect(useHistoryStore.getState().back.map((p) => p.kind)).toEqual(['canvas', 'chapter', 'chapter'])

    expect(useHistoryStore.getState().goBack()).toBe(true)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'write', activeChapterId: b })
    useHistoryStore.getState().goBack()
    useHistoryStore.getState().goBack()
    // The canvas comes back where it was looking.
    expect(useWorkspaceStore.getState().view).toBe('canvas')
    expect(useWorkspaceStore.getState().viewportRequest).toEqual({ x: 5, y: 6, zoom: 0.8 })
    await flush()
    // Going back records nothing new.
    expect(useHistoryStore.getState().forward.map((p) => p.kind)).toEqual(['chapter', 'chapter', 'view'])
    expect(useHistoryStore.getState().goForward()).toBe(true)
    expect(useWorkspaceStore.getState().activeChapterId).toBe(a)
  })

  it('makes one stop of a jump to a card, and closing the card is no new stop', async () => {
    const ws = useWorkspaceStore.getState()
    ws.showOutline()
    await flush()
    ws.showCanvas()
    ws.focusCard('e1')
    ws.inspectEntry('e1')
    await flush()
    expect(useHistoryStore.getState().current).toMatchObject({ kind: 'canvas', entryId: 'e1', inspected: true })
    const behind = useHistoryStore.getState().back.length
    ws.inspectEntry(null)
    await flush()
    expect(useHistoryStore.getState().back.length).toBe(behind)
    expect(useHistoryStore.getState().current).toMatchObject({ kind: 'canvas', entryId: null })
  })
})
