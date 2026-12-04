import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { entryFor, ideaText, nameMessages, parseNames } from './nameHelper'

const project = {
  codex: {
    e1: { id: 'e1', kind: 'location', name: 'Hollowmere', aliases: ['the Mere'], summary: 'A drowned marsh town.', fields: {} },
    e2: { id: 'e2', kind: 'character', name: 'Captain Voss', aliases: [], summary: '', fields: {} },
  },
} as unknown as Project

describe('name helper', () => {
  it('finds the entry the names should fit', () => {
    expect(entryFor(project, 'the mere, by the water')?.id).toBe('e1')
    expect(entryFor(project, 'somewhere else')).toBeUndefined()
  })

  it('asks with the place, the feel and the story’s own names', () => {
    const [, user] = nameMessages(project, { for: 'person', fits: 'Hollowmere', feel: 'soft, old', count: 6 }, ['Wren'])
    expect(user.content).toContain('Suggest 6 names for a person.')
    expect(user.content).toContain('About Hollowmere: A drowned marsh town.')
    expect(user.content).toContain('How they should feel: soft, old')
    expect(user.content).toContain('Captain Voss')
    expect(user.content).toContain("Don't repeat these: Wren")
  })

  it('reads names, dropping repeats and the story’s own', () => {
    const reply = '```json\n[{"name": "Ilse Marrow", "note": "soft, watery"}, {"name": "ilse marrow"}, "Tamsin Reed", {"name": "Wren"}, {"note": "no name"}]\n```'
    expect(parseNames(reply, ['Wren'])).toEqual([
      { name: 'Ilse Marrow', note: 'soft, watery' },
      { name: 'Tamsin Reed', note: '' },
    ])
    expect(parseNames('{"names": [{"name": "\\"Oda.\\""}]}')).toEqual([{ name: 'Oda', note: '' }])
  })

  it('makes idea text', () => {
    expect(ideaText({ name: 'Oda', note: 'short, old' })).toBe('Oda\nshort, old')
  })
})
