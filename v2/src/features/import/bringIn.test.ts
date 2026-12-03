import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { createProjectFromTemplate } from '@/features/project/templates'
import { bringIn, type ImportPlan } from './bringIn'
import type { ImportedChapter } from './parseManuscript'

const chapter = (title: string, more: Partial<ImportedChapter> = {}): ImportedChapter => ({
  title,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `${title} text.` }] }] },
  wordCount: 2,
  ...more,
})

const project = (): Project => {
  const p = createProjectFromTemplate('blank', 'Book', '')
  return {
    ...p,
    codex: { mira: { id: 'mira', kind: 'character', name: 'Mira', aliases: ['Mir'], summary: '', fields: {} } },
    threads: { th_feud: { id: 'th_feud', name: 'The feud', color: 'rose' } },
  }
}

const plan: ImportPlan = {
  chapters: [
    chapter('Hollowmere', {
      synopsis: 'Home.',
      status: 'revising',
      keywords: ['The Feud', 'Storm'],
      sceneSummaries: { opening: 'Arrival', sc_1: 'At the gate' },
      sceneKeywords: { sc_1: ['Mira', 'Storm'], opening: ['Ignored'] },
      notes: ['Mira at the gate\nCheck the name.'],
    }),
    chapter('Ashfall', { keywords: ['Voss'] }),
  ],
  entries: [
    { kind: 'location', name: 'Hollowmere', summary: 'A marsh town.', fields: { Climate: 'Wet' } },
    { kind: 'character', name: 'mira' },
  ],
  keywords: [
    { name: 'The Feud', count: 1, role: 'thread' },
    { name: 'Storm', count: 2, role: 'thread' },
    { name: 'Mira', count: 1, role: 'character' },
    { name: 'Voss', count: 1, role: 'character' },
    { name: 'Ignored', count: 1, role: 'skip' },
  ],
  research: [
    { kind: 'quote', title: 'On salt', text: 'Salt keeps.' },
    { kind: 'image', title: 'Map', text: '', image: 'img_map' },
  ],
  images: { img_map: 'data:image/webp;base64,AAAA' },
  notes: ['Ending\nMake it bitter.'],
}

describe('bringIn', () => {
  it('adds the chapters after the ones there, with synopsis, status and scene summaries', () => {
    const before = project()
    const { project: after, firstChapter } = bringIn(before, plan)
    expect(after.chapterOrder.slice(0, before.chapterOrder.length)).toEqual(before.chapterOrder)
    const added = after.chapterOrder.slice(before.chapterOrder.length).map((id) => after.chapters[id])
    expect(added.map((c) => c.title)).toEqual(['Hollowmere', 'Ashfall'])
    expect(firstChapter).toBe(added[0].id)
    expect(added[0]).toMatchObject({ synopsis: 'Home.', status: 'revising', sceneSummaries: { opening: 'Arrival', sc_1: 'At the gate' } })
    expect(added[1]).toMatchObject({ synopsis: '', status: 'draft' })
  })

  it('makes keywords threads, reusing one of the same name, and tags chapters and scenes', () => {
    const { project: after } = bringIn(project(), plan)
    const threads = Object.values(after.threads!)
    expect(threads.map((t) => t.name)).toEqual(['The feud', 'Storm'])
    const storm = threads[1].id
    const hollow = Object.values(after.chapters).find((c) => c.title === 'Hollowmere')!
    expect(hollow.threads).toEqual(['th_feud', storm])
    expect(hollow.sceneThreads).toEqual({ sc_1: [storm] })
  })

  it('adds entries, using one already there by name, and links keyword entries to their chapters', () => {
    const { project: after } = bringIn(project(), plan)
    const entries = Object.values(after.codex)
    expect(entries.map((e) => e.name)).toEqual(['Mira', 'Hollowmere', 'Voss'])
    expect(entries[1]).toMatchObject({ kind: 'location', summary: 'A marsh town.', fields: { Climate: 'Wet' } })
    const hollow = Object.values(after.chapters).find((c) => c.title === 'Hollowmere')!
    const ash = Object.values(after.chapters).find((c) => c.title === 'Ashfall')!
    const voss = entries[2].id
    expect(after.relationships.filter((r) => r.from === hollow.id && r.to === 'mira')).toHaveLength(1)
    expect(after.relationships.some((r) => r.from === ash.id && r.to === voss)).toBe(true)
  })

  it('puts notes on the canvas, a document’s linked to its chapter', () => {
    const { project: after } = bringIn(project(), plan)
    const notes = Object.values(after.notes!)
    expect(notes.map((n) => n.text)).toEqual(['Mira at the gate\nCheck the name.', 'Ending\nMake it bitter.'])
    const hollow = Object.values(after.chapters).find((c) => c.title === 'Hollowmere')!
    expect(after.relationships.some((r) => r.from === hollow.id && r.to === notes[0].id)).toBe(true)
    expect(after.relationships.some((r) => r.to === notes[1].id)).toBe(false)
  })

  it('puts research on the shelf, its images with the project’s', () => {
    const { project: after } = bringIn(project(), plan)
    expect(after.research).toMatchObject([
      { kind: 'quote', text: 'Salt keeps.', source: 'On salt' },
      { kind: 'image', text: 'Map', image: 'img_map' },
    ])
    expect(after.images?.img_map).toBe('data:image/webp;base64,AAAA')
  })

  it('brings in plain chapters alone, adding nothing else', () => {
    const before = project()
    const { project: after } = bringIn(before, { chapters: [chapter('One')], entries: [] })
    expect(after.chapterOrder).toHaveLength(before.chapterOrder.length + 1)
    expect(after.relationships).toEqual(before.relationships)
    expect(after.threads).toEqual(before.threads)
    expect(after).not.toHaveProperty('notes')
    expect(after.research).toBeUndefined()
  })
})
