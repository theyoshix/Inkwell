import { describe, expect, it } from 'vitest'
import { safeFolderName } from './repository'
import { createProjectFromTemplate } from './templates'

describe('safeFolderName', () => {
  it('strips characters Windows rejects and trailing dots', () => {
    expect(safeFolderName('What: the "Tide"? / Part 1...')).toBe('What the Tide Part 1')
  })
  it('falls back when nothing is left', () => {
    expect(safeFolderName('???')).toBe('Untitled project')
  })
})

describe('createProjectFromTemplate', () => {
  it('blank: one empty chapter, fresh id', () => {
    const p = createProjectFromTemplate('blank', 'Salt and Iron', 'A. Writer')
    expect(p.title).toBe('Salt and Iron')
    expect(p.chapterOrder).toHaveLength(1)
    expect(p.codex).toEqual({})
    expect(p.id).not.toBe('sample')
  })
  it('sample: keeps the sample content under the new title', () => {
    const p = createProjectFromTemplate('sample', 'Mine', '')
    expect(p.title).toBe('Mine')
    expect(p.chapterOrder.length).toBeGreaterThan(1)
    expect(p.id).not.toBe('sample')
  })
})
