// @vitest-environment happy-dom
import { ReactFlowProvider } from '@xyflow/react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The chat store asks the model server for its window when loaded: no server here.
vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { emptyHistory } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { CodexInspector } from './CodexInspector'
import { FloatingCards } from './FloatingCards'
import { useFloatingCards } from './pinnedCards'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const chapter = (id: string, title: string, text: string): Chapter => ({
  id, title, synopsis: '', status: 'draft', wordCount: 0,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
})
const entry = (id: string, name: string, more: Partial<CodexEntry> = {}): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {}, ...more })
/** Mira is in chapters 1 and 3; her status changes in 3. */
const book: Project = {
  formatVersion: 2, id: 'panel-test', title: 'T', author: '', chapterOrder: ['c1', 'c2', 'c3'],
  chapters: { c1: chapter('c1', 'Ashfall', 'Mira ran. Mira hid.'), c2: chapter('c2', 'Salt', 'Rain.'), c3: chapter('c3', 'Dawn', 'Then Mira came back.') },
  codex: {
    mira: entry('mira', 'Mira', { aliases: ['the thief'], fields: { Role: 'Thief', Status: 'Hunted' }, changes: [{ id: 'f1', field: 'Status', chapterId: 'c3', value: 'Free' }] }),
    voss: entry('voss', 'Voss'),
  },
  relationships: [{ id: 'r1', from: 'mira', to: 'voss', label: 'runs from' }],
  canvas: { positions: { mira: { x: 0, y: 0 } } },
}

describe('the entry panel', () => {
  let root: Root
  let host: HTMLElement
  const store = () => useProjectStore.getState()
  const mira = () => store().project.codex.mira
  const field = (label: string) => host.querySelector<HTMLTextAreaElement>(`textarea[aria-label^="${label}"], input[aria-label^="${label}"]`)!
  const button = (label: string) => [...host.querySelectorAll('button')].find((b) => b.textContent === label || b.getAttribute('aria-label') === label)!
  const value = () => (document.activeElement as HTMLTextAreaElement).value
  const click = (el: HTMLElement) => act(async () => el.click())
  const press = (key: string, more: KeyboardEventInit = {}) =>
    act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more })))
  const type = (text: string) =>
    act(async () => {
      const el = document.activeElement as HTMLTextAreaElement | HTMLInputElement
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
  const focus = (el: HTMLElement) => act(async () => el.focus())

  beforeEach(async () => {
    useProjectStore.setState({ project: structuredClone(book), history: emptyHistory() })
    useWorkspaceStore.setState({ activeChapterId: null, inspectedEntryId: 'mira', view: 'canvas', focusCardId: null })
    useFloatingCards.setState({ projectId: book.id, cards: [] })
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root.render(<ReactFlowProvider><CodexInspector /><FloatingCards /></ReactFlowProvider>))
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
  })

  it('takes details from the keyboard alone: Enter goes on to the next value, then to a new detail', async () => {
    await focus(field('Role'))
    await press('Enter')
    expect(document.activeElement).toBe(field('Status'))
    // The last one: on to a new detail, whose value has the cursor as soon as it's named.
    await press('Enter')
    await type('Scar')
    await press('Enter')
    expect(document.activeElement).toBe(field('Scar'))
    await type('Left palm')
    expect(mira().fields).toEqual({ Role: 'Thief', Status: 'Hunted', Scar: 'Left palm' })
    // A new line, not the next value.
    await press('Enter', { shiftKey: true })
    expect(document.activeElement).toBe(field('Scar'))
  })

  it("goes to a detail that's there already instead of adding it twice", async () => {
    await click(button('+ Add a detail'))
    await type('role')
    await press('Enter')
    expect(document.activeElement).toBe(field('Role'))
    expect(Object.keys(mira().fields)).toEqual(['Role', 'Status'])
  })

  it('reads the details as of the chapter looked at on the strip', async () => {
    const strip = host.querySelector<HTMLElement>('[role="slider"]')!
    // Nobody has picked one: the first chapter with her in it.
    expect(strip.getAttribute('aria-valuetext')).toBe('Ch 1: Ashfall · twice')
    expect(field('Status').value).toBe('Hunted')
    await focus(strip)
    await press('ArrowRight')
    expect(host.querySelector('.strip-note')?.textContent).toBe('Not in this one. Last seen in 1, back in 3.')
    await press('ArrowRight')
    expect(field('Status').value).toBe('Free')
    expect(host.querySelector('.detail-asof')?.textContent).toBe('as of ch 3')
    await press('Home')
    expect(strip.getAttribute('aria-valuetext')).toBe('At the start')
    expect(field('Status').value).toBe('Hunted')
  })

  it('can say something is so only from the chapter looked at, even once it has been typed', async () => {
    await focus(host.querySelector<HTMLElement>('[role="slider"]')!)
    await press('ArrowRight')
    await focus(field('Role'))
    await type('Keeper')
    expect(mira().fields.Role).toBe('Keeper')
    await click(button('only from ch 2 on'))
    expect(mira().fields.Role).toBe('Thief')
    expect(mira().changes?.filter((c) => c.field === 'Role')).toMatchObject([{ chapterId: 'c2', value: 'Keeper' }])
    // Still in it, so typing goes on from there.
    expect(value()).toBe('Keeper')
  })

  it('keeps other names once they are left, and puts them back on Escape', async () => {
    await focus(field('Other names'))
    await type('the thief, Mi')
    // Not looked for in the story while half typed.
    expect(mira().aliases).toEqual(['the thief'])
    await press('Enter')
    expect(mira().aliases).toEqual(['the thief', 'Mi'])
    await focus(field('Other names'))
    await type('')
    await press('Escape')
    expect(mira().aliases).toEqual(['the thief', 'Mi'])
    // Another entry opened meanwhile: what was typed still counts.
    await focus(field('Other names'))
    await type('Mi')
    await act(async () => useWorkspaceStore.getState().inspectEntry('voss'))
    expect(field('Name').value).toBe('Voss')
    expect(mira().aliases).toEqual(['Mi'])
  })

  it('links to someone new in one step of undo, with their card beside hers', async () => {
    await click(button('+ Link to…'))
    await type('Old Tam')
    await press('Enter')
    const { project } = store()
    const tam = Object.values(project.codex).find((e) => e.name === 'Old Tam')!
    expect(tam.kind).toBe('character')
    expect(project.relationships.at(-1)).toMatchObject({ from: 'mira', to: tam.id })
    expect(project.canvas.positions[tam.id]).toBeDefined()
    await act(async () => store().undo())
    expect(store().project.codex[tam.id]).toBeUndefined()
    expect(store().project.relationships).toHaveLength(1)
  })

  it('pops out to a floating card and back in', async () => {
    await click(button('Pop out as a floating card'))
    expect(host.querySelector('.inspector')).toBeNull()
    expect(host.querySelector('.floating-card')).not.toBeNull()
    await click(button('Pop back into the side panel'))
    expect(host.querySelector('.floating-card')).toBeNull()
    expect(host.querySelector<HTMLTextAreaElement>('.inspector .dossier-name')?.value).toBe('Mira')
  })

  it('pops back in from a chapter by going to its card on the canvas', async () => {
    await click(button('Pop out as a floating card'))
    await act(async () => useWorkspaceStore.getState().openChapter('c2'))
    await click(button('Pop back into the side panel'))
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'canvas', inspectedEntryId: 'mira', focusCardId: 'mira' })
    expect(useFloatingCards.getState().cards).toEqual([])
  })

  it('has a way back after following a link', async () => {
    await click(button('Voss'))
    expect(field('Name').value).toBe('Voss')
    await click(button('Back to Mira'))
    expect(field('Name').value).toBe('Mira')
    expect(host.querySelector('.dossier-trail')).toBeNull()
  })
})
