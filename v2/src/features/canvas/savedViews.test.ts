import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { addView, newView, removeView, renameView, showsAsView, updateView, viewNameProblem, type ViewState } from './savedViews'

const state: ViewState = { center: { x: 10, y: 20, zoom: 0.8 }, hidden: ['note'], hiddenLinks: ['rival'], storyline: false }
const base: Project = { formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: {}, relationships: [], canvas: { positions: {} } }

describe('saved views', () => {
  it('saves what’s showing under a trimmed name, copied so later changes never reach it', () => {
    const live = { ...state, center: { ...state.center }, hidden: [...state.hidden] }
    const view = newView('  The court ', live)
    live.hidden.push('lore')
    live.center.x = 999
    expect(view).toMatchObject({ name: 'The court', center: { x: 10 }, hidden: ['note'], hiddenLinks: ['rival'], storyline: false })
    expect(view.id).toMatch(/^view_/)
  })
  it('adds, renames, updates and removes', () => {
    const view = newView('Court', state)
    let p = addView(base, view)
    expect(p.views).toHaveLength(1)
    p = renameView(p, view.id, ' Throne room ')
    expect(p.views?.[0].name).toBe('Throne room')
    p = updateView(p, view.id, { ...state, center: { x: 1, y: 2, zoom: 2 }, storyline: true })
    expect(p.views?.[0]).toMatchObject({ name: 'Throne room', center: { x: 1, y: 2, zoom: 2 }, storyline: true })
    p = removeView(p, view.id)
    expect(p.views).toBeUndefined()
  })
  it('needs a name new among the book’s views, ignoring case', () => {
    const p = addView(base, { ...newView('Court', state), id: 'v1' })
    expect(viewNameProblem(p, ' ')).toBe('Give the view a name.')
    expect(viewNameProblem(p, 'court')).toMatch(/already/)
    expect(viewNameProblem(p, 'COURT', 'v1')).toBeNull()
    expect(viewNameProblem(p, 'Harbour')).toBeNull()
  })
  it('still shows as a view while its filter and layout match, in any order', () => {
    const view = newView('v', { ...state, hidden: ['note', 'lore'] })
    expect(showsAsView(view, { hidden: ['lore', 'note'], hiddenLinks: ['rival'], storyline: false })).toBe(true)
    expect(showsAsView(view, { hidden: ['lore'], hiddenLinks: ['rival'], storyline: false })).toBe(false)
    expect(showsAsView(view, { hidden: ['lore', 'note'], hiddenLinks: [], storyline: false })).toBe(false)
    expect(showsAsView(view, { hidden: ['lore', 'note'], hiddenLinks: ['rival'], storyline: true })).toBe(false)
  })
})
