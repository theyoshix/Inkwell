import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { chapterDoc, replaceInDoc } from '@/features/search/searchProject'
import { leftOutAtFirst, nameTaken, previewRename, renameCodex, renameInEntry, renameNotes, renameOptions, renameProblem } from './renameEverywhere'

const para = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const chapter = (id: string, ...texts: string[]): Chapter => ({
  id,
  title: id.toUpperCase(),
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: texts.map(para) },
  wordCount: 0,
})
const entry = (id: string, name: string, extra: Partial<CodexEntry> = {}): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {}, ...extra })

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 't',
  author: '',
  chapterOrder: ['c1', 'c2', 'c3'],
  chapters: {
    c1: chapter('c1', 'Mira pulled her hood low.', "Mira's lantern hummed. Miranda waved."),
    c2: chapter('c2', 'The rain will not stop.'),
    c3: chapter('c3', 'Voss watched MIRA, then Mira.'),
  },
  codex: {
    mira: entry('mira', 'Mira', { aliases: ['the courier'], summary: 'Mira carries the lantern.', fields: { Mira: 'Mira hates rain.' } }),
    voss: entry('voss', 'Captain Voss', { summary: 'Hunts Mira.', aliases: ["Mira's shadow"] }),
    rest: entry('rest', "Mira's Rest", { kind: 'location' }),
    will: entry('will', 'Will'),
  },
  relationships: [],
  canvas: { positions: {} },
}

describe('previewRename', () => {
  const preview = previewRename(project, 'mira')!

  it('finds the name as a whole word in the exact case, chapter by chapter', () => {
    expect(preview.oldName).toBe('Mira')
    expect(preview.chapters.map((c) => [c.chapterId, c.hits.length])).toEqual([
      ['c1', 2],
      ['c3', 1],
    ])
    expect(preview.chapters[1].hits[0]).toMatchObject({ match: 'Mira', after: '.' })
  })

  it('lists the codex text that mentions it, the entry’s own name aside', () => {
    expect(preview.entries.map((e) => [e.entryId, e.hits.map((h) => h.field)])).toEqual([
      ['voss', ['Also known as', 'Summary']],
      ['mira', ['Summary', 'Mira']],
      ['rest', ['Name']],
    ])
  })

  it('starts with other entries named after it left out', () => {
    expect(leftOutAtFirst(preview, 'mira')).toEqual(['rest'])
  })

  it('has nothing to follow for an unnamed or missing entry', () => {
    expect(previewRename({ ...project, codex: { x: entry('x', '  ') } }, 'x')).toBeNull()
    expect(previewRename(project, 'nobody')).toBeNull()
  })

  it('leaves the lowercase word alone for a name like Will', () => {
    expect(previewRename(project, 'will')!.chapters).toEqual([])
  })
})

describe('renaming', () => {
  it('replaces the name in prose, keeping the rest of the word', () => {
    const doc = chapterDoc(project.chapters.c1.content)!
    const result = replaceInDoc(doc, renameOptions('Mira'), 'Kaya')!
    expect(result.replaced).toBe(2)
    expect(JSON.stringify(result.content)).toContain("Kaya's lantern hummed. Miranda waved.")
  })

  it('replaces it in an entry’s text, field names aside', () => {
    expect(renameInEntry(project.codex.mira, 'Mira', 'Kaya')).toMatchObject({ summary: 'Kaya carries the lantern.', fields: { Mira: 'Kaya hates rain.' } })
    expect(renameInEntry(project.codex.voss, 'Mira', '$& Kaya $1')).toMatchObject({ summary: 'Hunts $& Kaya $1.' })
  })

  it('renames the entry and only the chosen entries’ text, as one codex', () => {
    const codex = renameCodex(project, { entryId: 'mira', newName: ' Kaya ', entries: ['voss', 'mira'], keepOldName: false })
    expect(codex.mira).toMatchObject({ name: 'Kaya', aliases: ['the courier'], summary: 'Kaya carries the lantern.' })
    expect(codex.voss).toMatchObject({ summary: 'Hunts Kaya.', aliases: ["Kaya's shadow"] })
    expect(codex.rest.name).toBe("Mira's Rest")
    expect(project.codex.mira.name).toBe('Mira')
  })

  it('can keep the old name among its other names, never the new one', () => {
    const withKaya = { ...project, codex: { ...project.codex, mira: { ...project.codex.mira, aliases: ['Kaya'] } } }
    expect(renameCodex(withKaya, { entryId: 'mira', newName: 'Kaya', entries: [], keepOldName: true }).mira.aliases).toEqual(['Mira'])
  })

  it('follows the name into the notes on linked pairs, where their entry was chosen', () => {
    const noted = { ...project, relationships: [{ id: 'r', from: 'voss', to: 'mira', label: '', note: 'Mira owes him $1. Miranda knows.' }] }
    expect(previewRename(noted, 'mira')!.entries.find((e) => e.entryId === 'voss')!.hits.map((h) => h.field)).toContain('With Mira')
    const choice = { entryId: 'mira', newName: 'Kaya', entries: ['voss'], keepOldName: false }
    expect(renameNotes(noted, choice)[0].note).toBe('Kaya owes him $1. Miranda knows.')
    expect(renameNotes(noted, { ...choice, entries: [] })).toEqual(noted.relationships)
  })

  it('says why a name can’t be used, and warns of a twin', () => {
    expect(renameProblem('Mira', ' ')).toBe('Type the new name.')
    expect(renameProblem('Mira', 'Mira ')).toMatch(/now/)
    expect(renameProblem('Mira', 'Kaya')).toBeNull()
    expect(nameTaken(project, 'mira', 'Will')?.id).toBe('will')
    expect(nameTaken(project, 'will', 'Will')).toBeUndefined()
  })
})
