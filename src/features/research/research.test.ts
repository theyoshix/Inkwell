// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { useSearchStore } from '@/features/search/searchStore'
import { addResearchItem, addResearchLink, attachResearchTo, deleteResearch, detachResearchFrom, editResearch } from './researchActions'
import { useResearchStore } from './researchStore'
import { researchTargets, targetName } from './targets'

const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
const chapter = (id: string, title: string) => ({ id, title, synopsis: '', status: 'draft' as const, content: { type: 'doc' }, wordCount: 0 })

beforeEach(() => {
  const { project } = useProjectStore.getState()
  useProjectStore.setState({
    project: {
      ...project,
      codex: { m: entry('m', 'Mira'), a: entry('a', 'Arlo') },
      chapters: { c1: chapter('c1', 'The Wake'), c2: chapter('c2', '') },
      chapterOrder: ['c1', 'c2'],
      research: undefined,
      images: {},
    },
  })
})

describe('research on the shelf', () => {
  it('adds, edits, attaches and removes, each one undo step', async () => {
    // Changes in one tick are one step: let each settle, as clicks would.
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const id = addResearchItem({ kind: 'quote', text: 'Salt and tar', attachedTo: ['m'] })
    await tick()
    editResearch(id, { source: 'An old sailor' })
    await tick()
    attachResearchTo(id, 'c1')
    await tick()
    detachResearchFrom(id, 'm')
    await tick()
    let item = useProjectStore.getState().project.research?.[0]
    expect(item).toMatchObject({ text: 'Salt and tar', source: 'An old sailor', attachedTo: ['c1'] })
    useProjectStore.getState().undo()
    item = useProjectStore.getState().project.research?.[0]
    expect(item?.attachedTo).toEqual(['m', 'c1'])
    deleteResearch(id)
    expect(useProjectStore.getState().project.research).toBeUndefined()
  })

  it('adds only web addresses as links', () => {
    expect(addResearchLink('javascript:alert(1)', '')).toBeNull()
    expect(useProjectStore.getState().project.research).toBeUndefined()
    const id = addResearchLink('example.com/tides', 'Tide tables', ['m'])
    expect(useProjectStore.getState().project.research).toEqual([expect.objectContaining({ id, kind: 'link', url: 'https://example.com/tides', text: 'Tide tables', attachedTo: ['m'] })])
  })

  it('drops a picture once no item shows it', () => {
    const { project } = useProjectStore.getState()
    useProjectStore.setState({
      project: {
        ...project,
        images: { img_1: 'data:image/webp;base64,AA==' },
        research: [{ id: 'r1', kind: 'image', text: '', image: 'img_1', attachedTo: [], added: '' }],
      },
    })
    deleteResearch('r1')
    expect(useProjectStore.getState().project.images).toEqual({})
  })

  it('names what research can be attached to: chapters in order, then entries by name', () => {
    const project = useProjectStore.getState().project
    expect(researchTargets(project).map((t) => t.label)).toEqual(['Ch 1: The Wake', 'Ch 2', 'Arlo (character)', 'Mira (character)'])
    expect(targetName(project, 'm')).toBe('Mira')
    expect(targetName(project, 'gone')).toBeNull()
  })
})

describe('the left panel', () => {
  it('shows the shelf or Find, never both', () => {
    useResearchStore.getState().openPanel({ type: 'for', id: 'm' })
    expect(useResearchStore.getState()).toMatchObject({ open: true, filter: { type: 'for', id: 'm' } })
    useSearchStore.getState().openPanel()
    expect(useResearchStore.getState().open).toBe(false)
    useResearchStore.getState().openPanel()
    expect(useSearchStore.getState().open).toBe(false)
    // Opened again without a filter: the last one stays.
    expect(useResearchStore.getState().filter).toEqual({ type: 'for', id: 'm' })
  })
})
