import { beforeEach, describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { addChapterNote, besideChapter, chapterCanvasNotes } from './split'
import { SPLIT_MAX, SPLIT_MIN, useSplitStore } from './splitStore'

const base = (extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: [], chapters: {}, codex: {}, relationships: [], canvas: { positions: {} }, ...extra,
})

describe('split view helpers', () => {
  it('shows the next chapter beside the page, else the one before', () => {
    expect(besideChapter(['a', 'b', 'c'], 'a')).toBe('b')
    expect(besideChapter(['a', 'b', 'c'], 'c')).toBe('b')
    expect(besideChapter(['a'], 'a')).toBeNull()
    expect(besideChapter(['a', 'b'], null)).toBe('a')
  })

  it("finds a chapter's canvas notes either way round, empty ones too, once each", () => {
    const project = base({
      notes: { n1: { id: 'n1', text: 'Plan' }, n2: { id: 'n2', text: '' }, n3: { id: 'n3', text: 'Elsewhere' } },
      relationships: [
        { id: 'r1', from: 'ch', to: 'n1', label: '' },
        { id: 'r2', from: 'n2', to: 'ch', label: '' },
        { id: 'r3', from: 'other', to: 'n3', label: '' },
        { id: 'r4', from: 'ch', to: 'e1', label: '' },
      ],
    })
    expect(chapterCanvasNotes(project, 'ch').map((n) => n.id)).toEqual(['n1', 'n2'])
  })

  it('adds an empty note linked to the chapter', () => {
    const { project, noteId } = addChapterNote(base(), 'ch')
    expect(project.notes?.[noteId]).toEqual({ id: noteId, text: '' })
    expect(project.relationships).toEqual([expect.objectContaining({ from: 'ch', to: noteId, label: '' })])
    expect(chapterCanvasNotes(project, 'ch').map((n) => n.id)).toEqual([noteId])
  })
})

describe('the split store', () => {
  const chapter = (id: string) => ({ id, title: id, synopsis: '', status: 'draft' as const, wordCount: 0, content: { type: 'doc', content: [] } })
  beforeEach(() => {
    useProjectStore.setState({ project: base({ id: 'split-test', chapterOrder: ['a', 'b', 'c'], chapters: { a: chapter('a'), b: chapter('b'), c: chapter('c') } }) })
    useWorkspaceStore.getState().openChapter('a')
    useSplitStore.getState().close()
  })

  it('opens the next chapter beside the page, and toggles back to what it showed last', () => {
    const split = useSplitStore.getState()
    split.toggle()
    expect(useSplitStore.getState().side).toEqual({ kind: 'chapter', chapterId: 'b' })
    split.openChapter('c')
    split.toggle()
    expect(useSplitStore.getState().side).toBeNull()
    split.toggle()
    expect(useSplitStore.getState().side).toEqual({ kind: 'chapter', chapterId: 'c' })
    split.openNotes()
    split.toggle()
    split.toggle()
    expect(useSplitStore.getState().side).toEqual({ kind: 'notes' })
  })

  it('swaps the two when the chapter beside the page is opened', () => {
    useSplitStore.getState().openChapter('c')
    useWorkspaceStore.getState().openChapter('c')
    expect(useSplitStore.getState().side).toEqual({ kind: 'chapter', chapterId: 'a' })
    useWorkspaceStore.getState().openChapter('b')
    expect(useSplitStore.getState().side).toEqual({ kind: 'chapter', chapterId: 'a' })
  })

  it('closes when the chapter beside the page is deleted', () => {
    useSplitStore.getState().openChapter('c')
    const { project } = useProjectStore.getState()
    const { c: _gone, ...chapters } = project.chapters
    useProjectStore.setState({ project: { ...project, chapterOrder: ['a', 'b'], chapters } })
    expect(useSplitStore.getState().side).toBeNull()
  })

  it('keeps the pane between a quarter and three fifths of the width', () => {
    useSplitStore.getState().setWidth(0.9)
    expect(useSplitStore.getState().width).toBe(SPLIT_MAX)
    useSplitStore.getState().setWidth(0.1)
    expect(useSplitStore.getState().width).toBe(SPLIT_MIN)
  })
})
