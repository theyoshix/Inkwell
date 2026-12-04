import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { emptyManifest, fileNameFor, hashText, markdownOf, planSync, readManifest, type Manifest } from './syncPlan'

const chapter = (id: string, title: string, text: string): Chapter => ({
  id,
  title,
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  wordCount: text.split(' ').length,
})

const book = (...chapters: Chapter[]): Pick<Project, 'chapters' | 'chapterOrder'> => ({
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
})

/** The folder after a plan is carried out. */
function apply(folder: Map<string, string | null>, plan: ReturnType<typeof planSync>) {
  for (const { name, text } of plan.writes) folder.set(name, text)
  for (const name of plan.removes) folder.delete(name)
}

describe('the files', () => {
  it('are named by place and title, safely', () => {
    expect(fileNameFor(2, 'The Glass Marsh', 12)).toBe('03 The Glass Marsh.md')
    expect(fileNameFor(0, 'What? A "storm" / Part: 1.', 3)).toBe('01 What A storm Part 1.md')
    expect(fileNameFor(4, '   ', 120)).toBe('005.md')
  })

  it('hash the same however the lines end', () => {
    expect(hashText('a\r\nb  \r\n')).toBe(hashText('a\nb'))
    expect(hashText('a\nb')).not.toBe(hashText('a\nc'))
  })

  it('read a missing or broken manifest as empty', () => {
    expect(readManifest(null)).toEqual(emptyManifest())
    expect(readManifest('{nope')).toEqual(emptyManifest())
    expect(readManifest('{"version":2,"files":{}}')).toEqual(emptyManifest())
  })
})

describe('planSync', () => {
  const one = chapter('c1', 'Hollowmere', 'Mira left.')
  const two = chapter('c2', 'Ashfall', 'Ash fell.')

  it('writes every chapter the first time, and nothing when nothing changed', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one, two), emptyManifest(), folder)
    expect(first.writes.map((w) => w.name)).toEqual(['01 Hollowmere.md', '02 Ashfall.md'])
    expect(first.writes[0].text).toBe(markdownOf(book(one), 'c1'))
    apply(folder, first)
    const again = planSync(book(one, two), first.manifest, folder)
    expect(again).toMatchObject({ writes: [], removes: [], changed: [] })
    expect(again.manifest).toEqual(first.manifest)
  })

  it('renames files when chapters move or are renamed, and removes a deleted chapter’s', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one, two), emptyManifest(), folder)
    apply(folder, first)
    const three = chapter('c3', 'Embers', 'Then.')
    const plan = planSync(book({ ...two, title: 'Ashes' }, three), first.manifest, folder)
    expect(plan.writes.map((w) => w.name)).toEqual(['01 Ashes.md', '02 Embers.md'])
    expect(plan.removes.sort()).toEqual(['01 Hollowmere.md', '02 Ashfall.md'])
    apply(folder, plan)
    expect([...folder.keys()].sort()).toEqual(['01 Ashes.md', '02 Embers.md'])
  })

  it('leaves a file changed elsewhere as it is, and says so', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one, two), emptyManifest(), folder)
    apply(folder, first)
    folder.set('01 Hollowmere.md', folder.get('01 Hollowmere.md')!.replace('Mira left.', 'Mira left at dawn.'))
    // Inkwell changed it too: still not written over.
    const plan = planSync(book({ ...one, title: 'Hollow Mere' }, two), first.manifest, folder)
    expect(plan.writes).toEqual([])
    expect(plan.removes).toEqual([])
    expect(plan.changed).toEqual([{ name: '01 Hollowmere.md', chapterId: 'c1', text: folder.get('01 Hollowmere.md') }])
    expect(plan.manifest.files['01 Hollowmere.md']).toEqual(first.manifest.files['01 Hollowmere.md'])
  })

  it('writes over a changed file when told to keep Inkwell’s', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one), emptyManifest(), folder)
    apply(folder, first)
    folder.set('01 Hollowmere.md', 'something else')
    const plan = planSync(book(one), first.manifest, folder, new Set(['c1']))
    expect(plan.changed).toEqual([])
    expect(plan.writes).toEqual([{ name: '01 Hollowmere.md', text: markdownOf(book(one), 'c1') }])
  })

  it('takes a re-save that changes only spacing and line endings as no change', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one), emptyManifest(), folder)
    apply(folder, first)
    folder.set('01 Hollowmere.md', `${folder.get('01 Hollowmere.md')!.replace(/\n/g, '\r\n').replace('Mira left.', 'Mira\nleft.')}\r\n\r\n`)
    const plan = planSync(book(one), first.manifest, folder)
    expect(plan.changed).toEqual([])
    expect(plan.writes).toHaveLength(1)
  })

  it('never touches files it didn’t write, and names around them', () => {
    const folder = new Map<string, string | null>([['01 Hollowmere.md', 'my own notes'], ['README.md', 'hi']])
    const plan = planSync(book(one), emptyManifest(), folder)
    expect(plan.writes.map((w) => w.name)).toEqual(['01 Hollowmere (2).md'])
    expect(plan.removes).toEqual([])
  })

  it('keeps the file of a deleted chapter that was changed elsewhere (it’s the writer’s now)', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one, two), emptyManifest(), folder)
    apply(folder, first)
    folder.set('02 Ashfall.md', 'edited')
    const manifest: Manifest = first.manifest
    const plan = planSync(book(one, chapter('c9', 'Ashfall', 'New.')), manifest, folder)
    expect(plan.removes).toEqual([])
    expect(plan.changed).toEqual([])
    expect(plan.writes.map((w) => w.name)).toEqual(['02 Ashfall (2).md'])
    expect(plan.manifest.files).not.toHaveProperty(['02 Ashfall.md'])
  })

  it('writes a file again if it was deleted', () => {
    const folder = new Map<string, string | null>()
    const first = planSync(book(one), emptyManifest(), folder)
    apply(folder, first)
    folder.clear()
    expect(planSync(book(one), first.manifest, folder).writes.map((w) => w.name)).toEqual(['01 Hollowmere.md'])
  })
})
