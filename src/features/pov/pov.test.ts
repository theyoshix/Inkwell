import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, CodexKind, Project } from '@/domain/types'
import { buildContext } from '@/features/ai/context/buildContext'
import { buildGraph } from '@/features/canvas/buildGraph'
import { cardLabel } from '@/features/canvas/cardLabels'
import { findAppearances } from '@/features/canvas/storyMap'
import { buildTimeline } from '@/features/timeline/timeline'
import { chapterPovs, povChoices, povContext, povOf, sceneEyes, setPov } from './pov'

const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const chapter = (id: string, content: object[] = [p('I ran.')]): Chapter => ({ id, title: id, synopsis: '', status: 'draft', content: { type: 'doc', content }, wordCount: 2 })
const entry = (id: string, name: string, kind: CodexKind = 'character'): CodexEntry => ({ id, kind, name, aliases: [], summary: `About ${name}.`, fields: {} })
const br = { type: 'horizontalRule', attrs: { id: 'b1' } }

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'Test',
  author: '',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1'), c2: chapter('c2', [p('I hid.'), br, p('I waited.')]) },
  codex: { mira: entry('mira', 'Mira'), voss: entry('voss', 'Voss'), town: entry('town', 'Hollowmere', 'location'), blank: entry('blank', '') },
  relationships: [],
  canvas: { positions: {} },
} as unknown as Project

const told = setPov(setPov(setPov(project, 'c1', 'mira'), 'c2', 'mira'), 'c2', 'voss', 'b1')
const names = (es: CodexEntry[]) => es.map((e) => e.name)

describe('choosing a point of view', () => {
  it('sets a chapter and a scene, and a scene without its own follows the chapter', () => {
    const c2 = told.chapters.c2
    expect(povOf(c2, told.codex)?.name).toBe('Mira')
    expect(povOf(c2, told.codex, 'opening')).toBeUndefined()
    expect(sceneEyes(c2, told.codex, 'opening')?.name).toBe('Mira')
    expect(sceneEyes(c2, told.codex, 'b1')?.name).toBe('Voss')
  })

  it('leaves nothing behind when taken off', () => {
    const off = setPov(setPov(told, 'c2', null, 'b1'), 'c2', null)
    expect(off.chapters.c2).toEqual(project.chapters.c2)
    expect(setPov(project, 'gone', 'mira')).toBe(project)
  })

  it('lists everyone a chapter is seen through once, in scene order', () => {
    expect(names(chapterPovs(told.chapters.c1, told.codex))).toEqual(['Mira'])
    expect(names(chapterPovs(told.chapters.c2, told.codex))).toEqual(['Mira', 'Voss'])
    // Every scene is someone else's: the chapter's own isn't heard.
    const all = setPov(told, 'c2', 'voss', 'opening')
    expect(names(chapterPovs(all.chapters.c2, all.codex))).toEqual(['Voss'])
  })

  it('counts a deleted entry as nobody', () => {
    const { voss: _gone, ...codex } = told.codex
    expect(names(chapterPovs(told.chapters.c2, codex))).toEqual(['Mira'])
    expect(povContext(told.chapters.c1, {})).toBeUndefined()
  })

  it('offers whoever has one first, then characters, never places or the unnamed', () => {
    expect(names(povChoices(project))).toEqual(['Mira', 'Voss'])
    const more = { ...told, codex: { ...told.codex, anna: entry('anna', 'Anna'), ship: entry('ship', 'The Wren', 'custom:ship' as CodexKind) } }
    expect(names(povChoices(more))).toEqual(['Mira', 'Voss', 'Anna', 'The Wren'])
    expect(names(povChoices(setPov(project, 'c1', 'town')))[0]).toBe('Hollowmere')
  })
})

describe('where it shows', () => {
  it('puts whoever tells a chapter in it, though "I" never says a name', () => {
    const apps = findAppearances(told)
    expect(apps.byEntry.mira).toEqual(['c1', 'c2'])
    expect(apps.byChapter.c2).toEqual(['mira', 'voss'])
    expect(findAppearances(project).byEntry.mira).toEqual([])
    const lane = buildTimeline(told).lanes.find((l) => l.entryId === 'voss')
    expect(lane?.scenes.c2).toEqual({ of: 2, in: [2] })
  })

  it('names them on the card', () => {
    const node = buildGraph(told).nodes.find((n) => n.id === 'c2')!
    expect(node.data).toMatchObject({ povs: ['Mira', 'Voss'] })
    expect(cardLabel(node)).toContain('seen through Mira and Voss')
  })

  it('tells the companion, and sends their entry even if the prose never names them', () => {
    const c2 = told.chapters.c2
    const pov = povContext(c2, told.codex)
    expect(pov).toEqual({ ids: ['mira', 'voss'], text: 'Mira; Scene 2, Voss' })
    const ctx = buildContext({ codex: Object.values(told.codex), chapter: c2, pov, chapterText: 'I hid. I waited.', selection: '' })
    expect(ctx.text).toContain('Point of view: Mira; Scene 2, Voss.')
    expect(names(ctx.included)).toEqual(['Mira', 'Voss'])
    expect(buildContext({ codex: [], chapter: c2, chapterText: '', selection: '' }).text).not.toContain('Point of view')
  })
})
