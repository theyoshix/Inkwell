import { describe, expect, it, vi } from 'vitest'

// The store's file-choosing pieces need the app's UI; only the pure helpers are tested here.
vi.mock('@/ui', () => ({ browseForFile: vi.fn(), showMessage: vi.fn() }))
vi.mock('@/features/project/projectStore', () => ({ useProjectStore: { getState: () => ({}) } }))
vi.mock('@/features/project/workspaceStore', () => ({ useWorkspaceStore: { getState: () => ({}) } }))

const { describeManuscript, namesIn } = await import('./importStore')
const { parseManuscript } = await import('./parseManuscript')

const md = (s: string) => parseManuscript(new TextEncoder().encode(s), 'book.md')

describe('namesIn', () => {
  it('folds a shorter name into the longer one it belongs to', () => {
    const m = md('# One\n\nThen Captain Brask came. Later Brask left. Brask sighed. Wren waved at Wren.')
    const found = namesIn(m, [])
    const brask = found.find((n) => n.name === 'Captain Brask')
    expect(brask?.aliases).toEqual(['Brask'])
    expect(brask?.count).toBe(3)
    expect(found.some((n) => n.name === 'Brask')).toBe(false)
  })

  it('leaves out names the codex already knows', () => {
    const m = md('# One\n\nThen Wren came. Then Wren left.')
    expect(namesIn(m, ['Wren'])).toEqual([])
  })
})

describe('describeManuscript', () => {
  it('says words, chapters and how they were split', () => {
    expect(describeManuscript(md('# A\n\nOne two.\n\n# B\n\nThree.'))).toBe('3 words · 2 chapters (split by # headings)')
  })

  it('adds a Scrivener project’s sketches and research', () => {
    const sketch = { kind: 'character' as const, name: 'Mira', summary: '', fields: {} }
    const quote = { kind: 'quote' as const, title: 'Salt', text: 'Salt keeps.' }
    expect(describeManuscript(md('One.'), { sketches: [sketch, sketch], research: [quote] })).toBe('1 word · 1 chapter (one chapter: no headings found) · 2 sketches · 1 research item')
  })
})
