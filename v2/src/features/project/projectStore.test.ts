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

  it('refuses self-links, unknown entries and exact duplicates', () => {
    const s = useProjectStore.getState()
    expect(s.addRelationship('a', 'a', 'Mirrors')).toBeNull()
    expect(s.addRelationship('a', 'ghost', 'Haunts')).toBeNull()
    expect(s.addRelationship('a', 'b', 'Hunts')).not.toBeNull()
    expect(s.addRelationship('a', 'b', 'Hunts')).toBeNull()
    expect(s.addRelationship('a', 'b', 'Fears')).not.toBeNull()
    expect(rels()).toHaveLength(2)
  })
})
