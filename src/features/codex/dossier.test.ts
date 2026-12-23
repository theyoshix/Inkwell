import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { appearancesOf, detailIdeas, suggestedFields } from './dossier'

const chapter = (id: string, title: string, text: string): Chapter => ({
  id, title, synopsis: '', status: 'draft', wordCount: 0,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
})
const voss: CodexEntry = { id: 'voss', kind: 'character', name: 'Captain Voss', aliases: ['Voss'], summary: '', fields: { Goal: 'Catch Mira' }, pinned: false }
const project: Project = {
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: ['c1', 'c2', 'c3'],
  chapters: {
    c1: chapter('c1', 'The Road', 'Mira ran. Nobody followed.'),
    c2: chapter('c2', 'Ashfall', 'The ash was thick that year. Voss read it the way other men read letters. Voss smiled.'),
    c3: chapter('c3', 'Marsh', 'Later, Captain Voss came too.'),
  },
  codex: { voss },
  relationships: [], canvas: { positions: {} },
}

describe('appearancesOf', () => {
  it('lists chapters in book order with counts and the first line', () => {
    const list = appearancesOf(voss, project, findAppearances(project))
    expect(list.map((a) => [a.chapterId, a.count, a.firstName])).toEqual([
      ['c2', 2, 'Voss'],
      ['c3', 1, 'Captain Voss'],
    ])
    expect(list[0].firstLine).toBe('Voss read it the way other men read letters.')
  })
})

describe('suggestedFields', () => {
  it("offers a kind's details the entry doesn't have yet", () => {
    expect(suggestedFields({}, voss)).not.toContain('Goal')
    expect(suggestedFields({}, voss)).toContain('Fear')
  })

  it("offers a book's own kind's details", () => {
    const spell = { ...voss, kind: 'kind_spell' as const, fields: { Cost: 'a memory' } }
    const kinds = [{ id: 'kind_spell' as const, label: 'Spell', color: 'violet' as const, shape: 'diamond' as const, fields: ['Cost', 'Range'] }]
    expect(suggestedFields({ kinds }, spell)).toEqual(['Range'])
    expect(suggestedFields({}, spell)).toEqual([])
  })
})

describe('detailIdeas', () => {
  const mira: CodexEntry = { ...voss, id: 'mira', name: 'Mira', aliases: [], fields: { Scar: 'left palm', Debt: '' } }
  const wren: CodexEntry = { ...voss, id: 'wren', name: 'Wren', aliases: [], fields: { debt: 'to Mira', Song: '' } }
  const lamp: CodexEntry = { ...voss, id: 'lamp', kind: 'item', name: 'Lamp', aliases: [], fields: { Fuel: 'ash' } }
  const book = { codex: { voss, mira, wren, lamp } }

  it("starts with the kind's usual details, then the ones other entries of the kind have, most used first", () => {
    const ideas = detailIdeas(book, voss, '')
    expect(ideas.usual).toEqual(suggestedFields({}, voss))
    expect(ideas.elsewhere).toEqual(['Debt', 'Scar', 'Song'])
    expect([ideas.existing, ideas.fresh]).toEqual([null, null])
  })

  it('narrows to names that start that way, and offers the name typed as a new one', () => {
    expect(detailIdeas(book, voss, 's')).toMatchObject({ elsewhere: ['Scar', 'Song'], fresh: 's' })
    expect(detailIdeas(book, voss, ' Fuel ')).toEqual({ usual: [], elsewhere: [], existing: null, fresh: 'Fuel' })
  })

  it("doesn't offer a name twice, however it's written", () => {
    // Already on the entry: go there instead.
    expect(detailIdeas(book, voss, 'goal')).toMatchObject({ existing: 'Goal', fresh: null })
    expect(detailIdeas(book, voss, 'SCAR')).toMatchObject({ elsewhere: ['Scar'], existing: null, fresh: null })
  })
})
