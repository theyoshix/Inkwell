import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import {
  addItem,
  addPasses,
  deleteItem,
  deletePass,
  editItem,
  movePass,
  newPass,
  passList,
  passProgress,
  passState,
  renamePass,
  setPassDone,
  STARTER_PASSES,
  toggleItem,
} from './passes'
import { parsePassSuggestions, passMessages } from './suggestPasses'

const chapter = (id: string, extra: Partial<Chapter> = {}): Chapter => ({
  id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount: 1,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'SECRET PROSE' }] }] }, ...extra,
})
const project = (chapters: Chapter[], extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'The Ember Lantern', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: {}, relationships: [], canvas: { positions: {} }, ...extra,
})
/** A book of two chapters with one pass of two items, and one pass with none. */
const setUp = () => {
  const lines = newPass(' Line edit ', ['Cut filler', ' ', 'Vary openings'])
  const whole = newPass('Read aloud')
  return { lines, whole, p: addPasses(project([chapter('a'), chapter('b')]), [lines, whole]) }
}

describe('revision passes', () => {
  it('make passes with trimmed names and items, blank ones dropped', () => {
    const { lines } = setUp()
    expect(lines.name).toBe('Line edit')
    expect(lines.items.map((i) => i.text)).toEqual(['Cut filler', 'Vary openings'])
    expect(STARTER_PASSES.length).toBeGreaterThan(2)
  })

  it('tick items per chapter, and know when a chapter is done', () => {
    const { lines, p } = setUp()
    const [one, two] = lines.items
    let q = toggleItem(p, 'a', lines.id, one.id)
    expect(passState(passList(q)[0], q.chapters.a)).toEqual({ checked: 1, total: 2, done: false })
    q = toggleItem(q, 'a', lines.id, two.id)
    expect(passState(passList(q)[0], q.chapters.a).done).toBe(true)
    expect(passProgress(q, passList(q)[0])).toEqual({ done: 1, of: 2 })
    q = toggleItem(toggleItem(q, 'a', lines.id, one.id), 'a', lines.id, two.id)
    expect(q.chapters.a.passes).toBeUndefined()
  })

  it('mark a whole pass done: every item, or the pass itself when it has none', () => {
    const { lines, whole, p } = setUp()
    let q = setPassDone(p, 'b', lines.id, true)
    expect(q.chapters.b.passes?.[lines.id]?.checked).toEqual(lines.items.map((i) => i.id))
    q = setPassDone(q, 'b', whole.id, true)
    expect(passState(whole, q.chapters.b).done).toBe(true)
    q = setPassDone(setPassDone(q, 'b', lines.id, false), 'b', whole.id, false)
    expect(q.chapters.b.passes).toBeUndefined()
  })

  it('rename, reorder and edit, ignoring moves past either end', () => {
    const { lines, whole, p } = setUp()
    expect(passList(movePass(p, whole.id, -1)).map((x) => x.id)).toEqual([whole.id, lines.id])
    expect(movePass(p, lines.id, -1)).toBe(p)
    expect(passList(renamePass(p, lines.id, 'Lines'))[0].name).toBe('Lines')
    const added = addItem(p, whole.id, 'Out loud')
    expect(passList(added.project)[1].items).toEqual([{ id: added.id, text: 'Out loud' }])
    expect(passList(editItem(added.project, whole.id, added.id, 'Aloud'))[1].items[0].text).toBe('Aloud')
  })

  it('delete items and passes with their ticks', () => {
    const { lines, whole, p } = setUp()
    let q = setPassDone(setPassDone(p, 'a', lines.id, true), 'a', whole.id, true)
    q = deleteItem(q, lines.id, lines.items[0].id)
    expect(q.chapters.a.passes?.[lines.id]?.checked).toEqual([lines.items[1].id])
    q = deletePass(q, lines.id)
    expect(passList(q).map((x) => x.id)).toEqual([whole.id])
    expect(Object.keys(q.chapters.a.passes ?? {})).toEqual([whole.id])
  })
})

describe('pass suggestions', () => {
  it('send the title, synopses and existing passes, never the prose', () => {
    const { p } = setUp()
    const q = { ...p, chapters: { ...p.chapters, a: { ...p.chapters.a, synopsis: 'Mira steals the lantern.' } } }
    const text = passMessages(q).map((m) => m.content).join('\n')
    expect(text).toContain('The Ember Lantern')
    expect(text).toContain('1. Ch a: Mira steals the lantern.')
    expect(text).toContain('Line edit, Read aloud')
    expect(text).not.toContain('SECRET PROSE')
  })

  it('read the reply, skipping passes the book already has and repeats', () => {
    const { p } = setUp()
    const reply = '[{"name":"Tension","items":["Raise stakes"," ","Raise stakes",3]},{"name":"line edit","items":[]},{"name":"Tension","items":[]},{"name":"Voice"},{"items":["x"]}]'
    expect(parsePassSuggestions(reply, p)).toEqual([
      { name: 'Tension', items: ['Raise stakes'] },
      { name: 'Voice', items: [] },
    ])
    expect(() => parsePassSuggestions('sorry', p)).toThrow()
  })
})
