import { describe, expect, it } from 'vitest'
import type { CodexEntry, Project } from '@/domain/types'
import { createProjectFromTemplate } from '@/features/project/templates'
import { bibleChapters, bibleDetails, bibleEntries, bibleManuscript, bibleOptionsOf, bibleTitle, defaultBibleChoice, type BibleOptions } from './codexBible'
import { buildManuscript, inlineText, type Block } from './manuscript'
import { toMarkdown, toPlainText } from './writers/text'

const entry = (id: string, kind: CodexEntry['kind'], name: string, more: Partial<CodexEntry> = {}): CodexEntry => ({ id, kind, name, aliases: [], summary: '', fields: {}, ...more })
const chapterOf = (id: string, title: string, text: string) => ({
  id,
  title,
  synopsis: '',
  status: 'draft' as const,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  wordCount: text.split(' ').length,
})

/** A small book: two chapters, three characters, a place, a link. Mira's status changes in chapter 2. */
function book(): Project {
  const project = createProjectFromTemplate('blank', 'The Ember Lantern', 'Ana')
  project.chapterOrder = ['c1', 'c2']
  project.chapters = { c1: chapterOf('c1', 'The Road', 'Mira left Hollowmere.'), c2: chapterOf('c2', 'Ashfall', 'Voss followed Mira.') }
  project.codex = {
    mira: entry('mira', 'character', 'Mira', {
      aliases: ['the Lanternbearer'],
      summary: 'A thief.\n\nShe carries the lantern.',
      fields: { Role: 'Heroine', Status: 'Free', Secret: 'She is the heir' },
      changes: [{ id: 'f1', field: 'Status', chapterId: 'c2', value: 'Hunted' }],
    }),
    voss: entry('voss', 'character', 'Captain Voss', { aliases: ['Voss'], fields: { Role: 'Hunter' } }),
    zed: entry('zed', 'character', 'Zed', { summary: 'Never appears.' }),
    hollow: entry('hollow', 'location', 'Hollowmere'),
    blank: entry('blank', 'lore', '   '),
  }
  project.relationships = [{ id: 'r1', from: 'voss', to: 'mira', label: 'hunts her', kind: 'rival' }]
  return project
}

const all: BibleOptions = { facts: 'all' }
const texts = (blocks: Block[]): string[] => blocks.map((b) => (b.kind === 'list' ? b.items.map((i): string => `- ${texts(i).join(' ')}`).join('\n') : 'inlines' in b ? inlineText(b.inlines) : b.kind))

describe('the codex as chapters', () => {
  it('groups entries by kind in the kinds’ order, by name, leaving out nameless ones', () => {
    const chapters = bibleChapters(book(), all)
    expect(chapters.map((c) => c.title)).toEqual(['Characters', 'Locations'])
    expect(chapters.every((c) => c.backMatter && c.notes.length === 0)).toBe(true)
    const names = chapters[0].blocks.filter((b) => b.kind === 'heading').map((b) => (b.kind === 'heading' ? inlineText(b.inlines) : ''))
    expect(names).toEqual(['Captain Voss', 'Mira', 'Zed'])
  })

  it('gives each entry its other names, summary, details, every change and connections', () => {
    const [characters] = bibleChapters(book(), all)
    const at = characters.blocks.findIndex((b) => b.kind === 'heading' && inlineText(b.inlines) === 'Mira')
    expect(texts(characters.blocks.slice(at, at + 9))).toEqual([
      'Mira',
      'Also called the Lanternbearer',
      'A thief.',
      'She carries the lantern.',
      'Role: Heroine',
      'Status: Free',
      '- From Ch 2: Ashfall: Hunted',
      'Secret: She is the heir',
      'Connections: Captain Voss (Rival: hunts her)',
    ])
  })

  it('shows changing details as they start, or as they stand at the end, without listing changes', () => {
    const text = (options: BibleOptions) => texts(bibleChapters(book(), options)[0].blocks).join('\n')
    expect(text({ facts: 'start' })).toContain('Status: Free')
    expect(text({ facts: 'start' })).not.toContain('Hunted')
    expect(text({ facts: 'end' })).toContain('Status: Hunted')
    expect(text({ facts: 'end', endChapter: 'c1' })).toContain('Status: Free')
  })

  it('leaves out details by name, kinds not chosen, and entries not in the chosen chapters (and links to them)', () => {
    const project = book()
    const text = texts(bibleChapters(project, { facts: 'start', leaveOut: ['secret'], kinds: ['character'], chapterIds: ['c1'] }).flatMap((c) => c.blocks)).join('\n')
    expect(text).not.toContain('She is the heir')
    expect(text).not.toContain('Hollowmere')
    expect(text).not.toContain('Voss')
    expect(text).toContain('Mira')
    expect(bibleEntries(project, { chapterIds: ['c2'] }).map((e) => e.id)).toEqual(['voss', 'mira'])
    expect(bibleDetails(project, {})).toEqual(['Role', 'Status', 'Secret'])
  })
})

describe('in an export', () => {
  it('is a bible on its own, titled for the book or its series', () => {
    const project = book()
    expect(bibleTitle(project)).toBe('The Ember Lantern: Story Bible')
    expect(bibleTitle({ ...project, series: { id: 's', title: 'The Lantern Cycle', books: [] } })).toBe('The Lantern Cycle: Series Bible')
    const md = toMarkdown(bibleManuscript(project, all)).data as string
    expect(md).toContain('# The Ember Lantern: Story Bible\n\n*by Ana*\n\n## Characters')
    expect(md).toContain('**Role:** Heroine')
  })

  it('keeps its titles after chapters exported without theirs', () => {
    const project = book()
    const m = buildManuscript(project, { includeTitles: false })
    m.chapters.push(...bibleChapters(project, { facts: 'start' }))
    const txt = toPlainText(m).data as string
    expect(txt).not.toContain('THE ROAD')
    expect(txt).toContain('\nCHARACTERS')
    expect(toMarkdown(m).data).toContain('## Locations')
  })

  it('has the notes on linked pairs only in the writer’s own bible', () => {
    const p = book()
    p.relationships[0].note = 'He let her go once.'
    const said = (options: BibleOptions) => texts(bibleChapters(p, options)[0].blocks)
    expect(said({ facts: 'all', pairNotes: true }).filter((t) => t.includes('let her go'))).toEqual(['- Mira: He let her go once.', '- Captain Voss: He let her go once.'])
    expect(said(all).join()).not.toContain('let her go')
  })

  it('starts an appendix safe for readers, and a bible on its own with everything', () => {
    expect(defaultBibleChoice('appendix')).toEqual({ kinds: null, leaveOut: ['Secret', 'Truth'], facts: 'start', onlyAppearing: true })
    expect(defaultBibleChoice('only')).toMatchObject({ leaveOut: [], facts: 'all', onlyAppearing: false })
    expect(bibleOptionsOf('appendix', defaultBibleChoice('appendix'), ['c1'])).toEqual({ leaveOut: ['Secret', 'Truth'], facts: 'start', chapterIds: ['c1'], endChapter: 'c1' })
    expect(bibleOptionsOf('only', { ...defaultBibleChoice('only'), kinds: ['lore'] }, ['c1'])).toEqual({ kinds: ['lore'], leaveOut: [], facts: 'all', pairNotes: true })
  })
})
