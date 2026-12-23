import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from './projectStore'

const order = () => useProjectStore.getState().project.chapterOrder.map((id) => useProjectStore.getState().project.chapters[id].title)

describe('chapter drag and drop', () => {
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    const ids = ['a', 'b', 'c', 'd']
    useProjectStore.setState({
      project: {
        ...project,
        chapterOrder: ids,
        chapters: Object.fromEntries(ids.map((id) => [id, { id, title: id.toUpperCase(), synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc' } }])),
      },
    })
  })

  it('drops a chapter dragged down just before the target row', () => {
    useProjectStore.getState().moveChapterBefore('a', 2)
    expect(order()).toEqual(['B', 'A', 'C', 'D'])
  })

  it('drops a chapter dragged up just before the target row', () => {
    useProjectStore.getState().moveChapterBefore('d', 1)
    expect(order()).toEqual(['A', 'D', 'B', 'C'])
  })

  it('leaves the order alone when dropped on itself or just after itself', () => {
    useProjectStore.getState().moveChapterBefore('b', 1)
    useProjectStore.getState().moveChapterBefore('b', 2)
    expect(order()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('moves to the end when dropped past the last row', () => {
    useProjectStore.getState().moveChapterBefore('a', 4)
    expect(order()).toEqual(['B', 'C', 'D', 'A'])
  })
})

describe('relationships', () => {
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    const entry = (id: string) => ({ id, kind: 'character' as const, name: id, aliases: [], summary: '', fields: {} })
    useProjectStore.setState({ project: { ...project, codex: { a: entry('a'), b: entry('b') }, relationships: [] } })
  })
  const rels = () => useProjectStore.getState().project.relationships

  it('adds, renames, reverses and deletes', () => {
    const s = useProjectStore.getState()
    const id = s.addRelationship('a', 'b', '  Hunts ')!
    expect(rels()).toEqual([{ id, from: 'a', to: 'b', label: 'Hunts' }])
    s.updateRelationship(id, { label: 'Protects ' })
    s.updateRelationship(id, { from: 'b', to: 'a' })
    expect(rels()[0]).toMatchObject({ from: 'b', to: 'a', label: 'Protects' })
    s.deleteRelationship(id)
    expect(rels()).toEqual([])
  })

  it('refuses self-links, unknown entries and a second link between the same pair, either way round', () => {
    const s = useProjectStore.getState()
    expect(s.addRelationship('a', 'a', 'Mirrors')).toBeNull()
    expect(s.addRelationship('a', 'ghost', 'Haunts')).toBeNull()
    expect(s.addRelationship('a', 'b', 'Hunts')).not.toBeNull()
    expect(s.addRelationship('a', 'b', 'Hunts')).toBeNull()
    expect(s.addRelationship('a', 'b', 'Fears')).toBeNull()
    expect(s.addRelationship('b', 'a', '')).toBeNull()
    expect(rels()).toHaveLength(1)
  })
})

describe('chapter links', () => {
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    const entry = { id: 'e', kind: 'character' as const, name: 'e', aliases: [], summary: '', fields: {} }
    const chapter = (id: string) => ({ id, title: id, synopsis: '', status: 'draft' as const, content: { type: 'doc' }, wordCount: 0 })
    useProjectStore.setState({
      project: { ...project, chapters: { c1: chapter('c1'), c2: chapter('c2') }, chapterOrder: ['c1', 'c2'], codex: { e: entry }, relationships: [] },
    })
  })

  it('links any cards, remembers the sides, and drops links with a deleted chapter', () => {
    const s = useProjectStore.getState()
    expect(s.addRelationship('c1', 'c2', '', { fromSide: 'top', toSide: 'left' })).not.toBeNull()
    expect(s.addRelationship('e', 'c1', '')).not.toBeNull()
    expect(useProjectStore.getState().project.relationships[0]).toMatchObject({ fromSide: 'top', toSide: 'left' })
    expect(useProjectStore.getState().project.relationships[1]).not.toHaveProperty('fromSide')
    useProjectStore.getState().deleteChapter('c1')
    expect(useProjectStore.getState().project.relationships).toEqual([])
  })

  it('still refuses self-links and unknown cards', () => {
    const s = useProjectStore.getState()
    expect(s.addRelationship('c1', 'c1', '')).toBeNull()
    expect(s.addRelationship('c1', 'ghost', '')).toBeNull()
  })

  it('drops links with a deleted chapter', () => {
    const s = useProjectStore.getState()
    expect(s.addRelationship('c1', 'c2', '')).not.toBeNull()
    useProjectStore.getState().deleteChapter('c2')
    expect(useProjectStore.getState().project.relationships).toEqual([])
  })
})

describe('placeCards', () => {
  it('saves a dragged group in one change, to the free or the storyline layout', () => {
    const { project } = useProjectStore.getState()
    useProjectStore.setState({ project: { ...project, canvas: { positions: { a: { x: 0, y: 0 } } } } })
    useProjectStore.getState().placeCards({ a: { x: 10, y: 20 }, b: { x: 30, y: 40 } })
    expect(useProjectStore.getState().project.canvas.positions).toEqual({ a: { x: 10, y: 20 }, b: { x: 30, y: 40 } })
    useProjectStore.getState().placeCards({ b: { x: 5, y: 5 } }, true)
    expect(useProjectStore.getState().project.canvas.organizedPositions).toEqual({ b: { x: 5, y: 5 } })
    // The free layout is untouched by the storyline's.
    expect(useProjectStore.getState().project.canvas.positions.b).toEqual({ x: 30, y: 40 })
  })
})

describe('setCardImage', () => {
  it('gives cards pictures, shares identical ones, and drops pictures nothing uses', () => {
    const { project } = useProjectStore.getState()
    const entry = (id: string) => ({ id, kind: 'character' as const, name: id, aliases: [], summary: '', fields: {} })
    const chapter = { id: 'c1', title: 'c1', synopsis: '', status: 'draft' as const, content: { type: 'doc' }, wordCount: 0 }
    useProjectStore.setState({ project: { ...project, codex: { a: entry('a'), b: entry('b') }, chapters: { c1: chapter }, chapterOrder: ['c1'], images: {} } })
    const s = useProjectStore.getState()
    s.setCardImage('a', { id: 'img_1', data: 'data:image/webp;base64,AA==' })
    s.setCardImage('b', { id: 'img_1', data: 'data:image/webp;base64,AA==' })
    s.setCardImage('c1', { id: 'img_2', data: 'data:image/webp;base64,AQ==' })
    let p = useProjectStore.getState().project
    expect([p.codex.a.image, p.codex.b.image, p.chapters.c1.image]).toEqual(['img_1', 'img_1', 'img_2'])
    expect(Object.keys(p.images!).sort()).toEqual(['img_1', 'img_2'])
    // Still used by b: kept. Then nobody: dropped.
    useProjectStore.getState().setCardImage('a', null)
    expect(Object.keys(useProjectStore.getState().project.images!).sort()).toEqual(['img_1', 'img_2'])
    useProjectStore.getState().setCardImage('b', null)
    p = useProjectStore.getState().project
    expect(Object.keys(p.images!)).toEqual(['img_2'])
    expect(p.codex.b.image).toBeUndefined()
  })
})

describe('region maps', () => {
  const img = (n: number) => ({ id: `img_${n}`, data: `data:image/webp;base64,A${n}==` })
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    const entry = { id: 'a', kind: 'character' as const, name: 'a', aliases: [], summary: '', fields: {} }
    useProjectStore.setState({
      project: { ...project, codex: { a: entry }, chapters: {}, chapterOrder: [], images: {}, regions: { r: { id: 'r', label: 'North', color: 'plain', size: { w: 400, h: 300 } } } },
    })
  })

  it('gives a region a map and its size, and takes it off again', () => {
    useProjectStore.getState().setRegionMap('r', img(1), { w: 400, h: 200 })
    let p = useProjectStore.getState().project
    expect(p.regions?.r).toMatchObject({ map: 'img_1', size: { w: 400, h: 200 } })
    expect(Object.keys(p.images!)).toEqual(['img_1'])
    useProjectStore.getState().updateRegion('r', { mapStrength: 'full' })
    useProjectStore.getState().setRegionMap('r', null)
    p = useProjectStore.getState().project
    expect(p.regions?.r).not.toHaveProperty('map')
    expect(p.regions?.r).not.toHaveProperty('mapStrength')
    expect(p.images).toEqual({})
  })

  it('keeps a map when card pictures change, and drops it with its region', () => {
    const s = useProjectStore.getState()
    s.setRegionMap('r', img(1))
    s.setCardImage('a', img(2))
    s.setCardImage('a', null)
    expect(Object.keys(useProjectStore.getState().project.images!)).toEqual(['img_1'])
    useProjectStore.getState().deleteRegion('r')
    expect(useProjectStore.getState().project.images).toEqual({})
  })
})

describe('notes', () => {
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    const entry = { id: 'a', kind: 'character' as const, name: 'a', aliases: [], summary: '', fields: {} }
    useProjectStore.setState({ project: { ...project, codex: { a: entry }, notes: {}, relationships: [], canvas: { positions: {} } } })
  })

  it('adds, edits, links and deletes a note, taking its links and position with it', () => {
    const s = useProjectStore.getState()
    const id = s.addNote()
    s.updateNote(id, 'Is the lantern alive?')
    s.setCardPosition(id, { x: 1, y: 2 })
    expect(s.addRelationship(id, 'a', '')).toBeTruthy()
    expect(useProjectStore.getState().project.notes?.[id]).toEqual({ id, text: 'Is the lantern alive?' })
    s.deleteNote(id)
    const { project } = useProjectStore.getState()
    expect(project.notes?.[id]).toBeUndefined()
    expect(project.relationships).toEqual([])
    expect(project.canvas.positions[id]).toBeUndefined()
  })
})

describe('undo and redo', () => {
  const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
  // Changes in one synchronous action join one step; let each test change start its own.
  const nextTick = () => new Promise((r) => setTimeout(r, 0))
  beforeEach(() => {
    const { project } = useProjectStore.getState()
    useProjectStore.setState({
      project: { ...project, codex: { a: entry('a', 'Mira') }, relationships: [], notes: {}, canvas: { positions: {} } },
      history: { past: [], future: [] },
    })
  })
  const s = () => useProjectStore.getState()

  it('undoes and redoes a delete', async () => {
    s().deleteCodexEntry('a')
    expect(s().project.codex.a).toBeUndefined()
    expect(s().history.past.at(-1)?.label).toBe('delete character')
    s().undo()
    expect(s().project.codex.a?.name).toBe('Mira')
    s().redo()
    expect(s().project.codex.a).toBeUndefined()
  })

  it('makes typing in one field one step', async () => {
    for (const name of ['Mira A', 'Mira As', 'Mira Ash']) {
      s().upsertCodexEntry(entry('a', name))
      await nextTick()
    }
    expect(s().history.past).toHaveLength(1)
    s().undo()
    expect(s().project.codex.a?.name).toBe('Mira')
  })

  it('never records prose, and undo keeps what was typed since', async () => {
    const ch = s().addChapter('One')
    await nextTick()
    const steps = s().history.past.length
    s().updateChapter(ch, { content: { type: 'doc', content: [] }, wordCount: 42 })
    expect(s().history.past).toHaveLength(steps)
    // Undoing its creation keeps it: it has writing now, and undo never takes prose away.
    s().undo()
    expect(s().project.chapters[ch]?.wordCount).toBe(42)
    expect(s().project.chapterOrder).toContain(ch)
  })

  it("joins a new card and its name, and lets one left unnamed be undone on its own", async () => {
    s().upsertCodexEntry(entry('b', ''))
    s().carryOnStep()
    await nextTick()
    s().upsertCodexEntry(entry('b', 'Wren'))
    expect(s().history.past).toHaveLength(1)
    expect(s().history.past[0].label).toBe('add character')
    await nextTick()
    s().upsertCodexEntry(entry('c', ''))
    s().carryOnStep()
    await nextTick()
    // Left unnamed: the card stays, and naming it later is a step of its own.
    s().settleStep()
    s().updateChapter(s().project.chapterOrder[0], { title: 'Next' })
    expect(s().history.past).toHaveLength(3)
    s().undo()
    expect(s().project.codex.c).toBeDefined()
    s().undo()
    expect(s().project.codex.c).toBeUndefined()
  })
})
