import { describe, expect, it } from 'vitest'
import { linksOfKind, pickedLinkColors, removeLinkKind } from './linkKinds'
import { addStep, linkAt, linksAt, patchLink, removeStep, stagesAround, stagesOf, stepAt } from './linkSteps'
import type { Project } from './types'

const base = (): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: ['c1', 'c2', 'c3', 'c4'], chapters: {}, codex: {},
  relationships: [{ id: 'r', from: 'a', to: 'b', label: 'rivals', kind: 'rival', color: 'rose' }, { id: 'q', from: 'a', to: 'c', label: 'kin' }],
  canvas: { positions: {} },
})
/** Added out of order: allies from chapter 2, lovers from chapter 4. */
const changing = () => addStep(addStep(base(), 'r', { chapterId: 'c4', label: 'lovers', kind: 'romance' }), 'r', { chapterId: 'c2', label: ' allies ', kind: 'ally' })
const link = (p: Project) => p.relationships[0]

describe('links that change over the story', () => {
  it('stand as the latest step up to a chapter, with only that step’s kind and color', () => {
    const p = changing()
    const at = (c: string | null) => linkAt(link(p), p, c).label
    expect([null, 'c1', 'c2', 'c3', 'c4'].map(at)).toEqual(['rivals', 'rivals', 'allies', 'allies', 'lovers'])
    expect(linkAt(link(p), p, 'c3')).toMatchObject({ kind: 'ally', id: 'r' })
    expect(linkAt(link(p), p, 'c3')).not.toHaveProperty('color')
  })
  it('follow their chapters when those move, and wait when one is gone', () => {
    const p = { ...changing(), chapterOrder: ['c4', 'c1', 'c2'] }
    expect(linkAt(link(p), p, 'c1').label).toBe('lovers')
    expect(linkAt(link(p), p, 'c2').label).toBe('allies')
    const cut = { ...p, chapterOrder: ['c1', 'c4'] }
    expect(stagesOf(link(cut), cut).map((s) => s.rel.label)).toEqual(['rivals', 'lovers'])
    expect(link(cut).steps).toHaveLength(2)
  })
  it('carry on into the next book of a series', () => {
    const p: Project = { ...changing(), id: 'two', chapterOrder: ['d1'], series: { id: 's', title: 'S', books: [{ id: 'one', title: 'One', chapters: ['c1', 'c2'].map((id) => ({ id, title: '' })) }, { id: 'two', title: 'Two', chapters: [] }] } }
    expect(linkAt(link(p), p, null).label).toBe('allies')
  })
  it('know what came before and what comes next', () => {
    const p = changing()
    const around = stagesAround(link(p), p, 'c3')
    expect([around.before?.rel.label, around.next?.rel.label, around.next?.step?.chapterId]).toEqual(['rivals', 'lovers', 'c4'])
    expect(stagesAround(link(p), p, null).before).toBeUndefined()
  })
  it('leave links that never change alone', () => {
    const p = base()
    expect(linksAt(p, 'c4')).toBe(p.relationships)
    expect(linksAt(changing(), 'c4')[1]).toEqual(p.relationships[1])
  })
  it('are edited a step at a time, and lose one without a trace', () => {
    let p = changing()
    const step = stepAt(link(p), p, 'c3')!
    p = patchLink(p, { link: 'r', step: step.id }, { label: 'friends ', kind: undefined, color: 'blue' })
    expect(link(p).label).toBe('rivals')
    expect(stepAt(link(p), p, 'c3')).toEqual({ id: step.id, chapterId: 'c2', label: 'friends', color: 'blue' })
    expect(addStep(p, 'r', { chapterId: 'c2', label: 'even' }).relationships[0].steps).toHaveLength(2)
    for (const s of link(p).steps!) p = removeStep(p, { link: 'r', step: s.id })
    expect(p.relationships).toEqual(base().relationships)
    expect(patchLink(p, { link: 'r' }, { color: undefined }).relationships[0]).not.toHaveProperty('color')
  })
  it('count for their kinds and colors', () => {
    let p = changing()
    expect(linksOfKind(p, 'ally')).toBe(1)
    p = patchLink(p, { link: 'r', step: stepAt(link(p), p, 'c2')!.id }, { kind: 'link_debt', color: '#aa3300' })
    expect(pickedLinkColors(p)).toContain('#aa3300')
    expect(stepAt(link(removeLinkKind(p, 'link_debt')), p, 'c2')).not.toHaveProperty('kind')
  })
})
