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
