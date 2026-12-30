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
import { usePrefsStore } from '@/ui'
import { artMenu, useArtStore } from './artActions'
import { useStoryTimeStore } from './storyTimeStore'
import { useLitPairStore } from '@/features/canvas/litPairStore'
import { useAskStore } from '@/ui/dialog/ask'
import { removeRelationship } from './relationshipActions'
import { CardTabs } from './CardTabs'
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
  /** The row or tile for somebody she's linked with. */
  const row = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('.tie-row, .tie-face')].find((b) => b.querySelector('.tie-name')!.textContent === name)!
  const labels = () => store().project.relationships.map((r) => r.label)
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
    usePrefsStore.setState({ linksAs: 'list', linksSort: 'order', cardDetails: true, cardResearch: false })
    useArtStore.setState({ moving: null })
    useStoryTimeStore.setState({ picked: undefined })
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root.render(<ReactFlowProvider><CodexInspector /><FloatingCards /><CardTabs /></ReactFlowProvider>))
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

  it('leaves the other changes alone after typing at another chapter', async () => {
    const strip = host.querySelector<HTMLElement>('[role="slider"]')!
    await act(async () => useProjectStore.setState((s) => ({ project: { ...s.project, codex: { ...s.project.codex, mira: { ...mira(), changes: [{ id: 'f1', field: 'Status', chapterId: 'c2', value: 'Free' }] } } } })))
    await focus(field('Status'))
    await type('Wanted')
    await focus(strip)
    await press('End')
    await click(field('Status').closest('.detail')!.querySelector<HTMLElement>('.detail-turn')!)
    expect(mira().fields.Status).toBe('Wanted')
    expect(mira().changes?.map((c) => [c.chapterId, c.value])).toEqual([['c2', 'Free'], ['c3', 'Free']])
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

  it('folds everything that links her with someone into one row, and opens into the two of them', async () => {
    await act(async () => void store().addRelationship('voss', 'mira', 'sisters'))
    expect(row('Voss').textContent).toBe('VVossruns from +1')
    await click(row('Voss'))
    expect([...host.querySelectorAll('.pair-link')].map((b) => b.textContent)).toEqual(['runs from', 'sisters'])
    expect(host.querySelector('.pair')!.textContent).toContain('Not in a chapter together yet.')
    await click(row('Voss'))
    expect(host.querySelector('.pair')).toBeNull()
  })

  it('has a link change from a chapter on, and shows it as of the chapter looked at', async () => {
    await click(row('Voss'))
    await click(button('+ It changes later'))
    await type('partners')
    await press('Enter')
    const { steps } = store().project.relationships[0]
    expect(steps).toMatchObject([{ label: 'partners' }])
    const at = steps![0].chapterId
    // It looks at the chapter it changes in, the canvas too.
    expect(useStoryTimeStore.getState().picked).toBe(at)
    expect(host.querySelector('.pair-link')!.textContent).toBe('partners')
    const stages = () => [...host.querySelectorAll<HTMLButtonElement>('.link-step')]
    expect(stages().map((s) => s.getAttribute('aria-pressed'))).toEqual(['false', 'true'])
    await click(stages()[0])
    expect(host.querySelector('.pair-link')!.textContent).toBe('runs from')
    // Opening a chapter goes back to following it.
    await act(async () => useWorkspaceStore.setState({ activeChapterId: at }))
    expect(useStoryTimeStore.getState().picked).toBeUndefined()
    expect(host.querySelector('.pair-link')!.textContent).toBe('partners')
  })

  it('puts her links in the order they are moved to, for her alone', async () => {
    await act(async () => {
      store().addRelationship('mira', 'c2', 'hides in')
      store().addRelationship('mira', 'c3', 'back in')
      store().addRelationship('voss', 'c2', 'hunts in')
    })
    const names = () => [...host.querySelectorAll('.tie-name')].map((n) => n.textContent)
    expect(names()).toEqual(['Voss', 'Salt', 'Dawn'])
    await focus(row('Voss'))
    await press('ArrowDown', { shiftKey: true })
    expect(names()).toEqual(['Salt', 'Voss', 'Dawn'])
    expect(document.activeElement).toBe(row('Voss'))
    await press('ArrowDown', { shiftKey: true })
    await press('ArrowDown', { shiftKey: true })
    expect(names()).toEqual(['Salt', 'Dawn', 'Voss'])
    expect(store().project.codex.voss).not.toHaveProperty('linkOrder')
    await act(async () => store().undo())
    expect(names()).toEqual(['Salt', 'Voss', 'Dawn'])
    // Sorted another way, there's no order of yours to change.
    await act(async () => usePrefsStore.setState({ linksSort: 'kind' }))
    await focus(row('Voss'))
    await press('ArrowDown', { shiftKey: true })
    expect(mira().linkOrder).toEqual(['c2', 'voss', 'c3'])
  })

  it('takes a drag for a drag, not a click that opens the row, and Escape puts it back', async () => {
    await act(async () => void store().addRelationship('mira', 'c2', 'hides in'))
    const send = (el: EventTarget, type: string, y: number) => act(async () => void el.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, clientX: 5, clientY: y })))
    await send(row('Salt'), 'pointerdown', 5)
    await send(window, 'pointermove', 40)
    expect(host.querySelector('.tie--held')).not.toBeNull()
    await press('Escape')
    expect(host.querySelector('.tie--held')).toBeNull()
    expect(mira()).not.toHaveProperty('linkOrder')
    await send(row('Salt'), 'pointerdown', 5)
    await send(window, 'pointermove', 40)
    await send(window, 'pointerup', 40)
    // Everything has the same (empty) box here, so it lands first.
    expect(mira().linkOrder).toEqual(['c2', 'voss'])
    await click(row('Salt'))
    expect(host.querySelector('.pair')).not.toBeNull()
  })

  it('lights the line on the canvas while a row is pointed at', async () => {
    const li = row('Voss').closest('li')!
    await act(async () => void li.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })))
    expect(useLitPairStore.getState().pair).toEqual(['mira', 'voss'])
    await act(async () => void li.dispatchEvent(new PointerEvent('pointerout', { bubbles: true })))
    expect(useLitPairStore.getState().pair).toBeNull()
  })

  it('keeps a note on the two of them, seen from either side, and asks before the last link takes it', async () => {
    await click(row('Voss'))
    await focus(field('Note on Mira and Voss'))
    await type('She never told him.')
    await click(button('Go to Voss →'))
    await click(row('Mira'))
    expect(field('Note on Voss and Mira').value).toBe('She never told him.')
    await act(async () => void removeRelationship(store().project.relationships[0]))
    expect(store().project.relationships).toHaveLength(1)
    await act(async () => useAskStore.getState().request!.resolve(true as never))
    expect(store().project.relationships).toHaveLength(0)
    await act(async () => store().undo())
    expect(store().project.relationships[0].note).toBe('She never told him.')
  })

  it('says what links them right there, one after another, and refuses a twin', async () => {
    await click(row('Voss'))
    await click(button('+ Another link'))
    await type('rivals')
    await press('Enter')
    await type('Runs from ')
    await press('Enter')
    expect(host.querySelector('.link-add')!.textContent).toContain('They have that link already.')
    await type('classmates')
    await press('Enter')
    expect(labels()).toEqual(['runs from', 'rivals', 'classmates'])
    await press('Escape')
    expect(host.querySelector('.link-add')).toBeNull()
    expect(host.querySelector('.pair')).not.toBeNull()
  })

  it('asks what links them after picking somebody, and puts it on the link just made', async () => {
    await click(button('+ Link to…'))
    await type('Salt')
    await press('Enter')
    expect(labels()).toEqual(['runs from', ''])
    await type('hides in')
    await press('Enter')
    expect(labels()).toEqual(['runs from', 'hides in'])
  })

  it('shows tiles instead, one open at a time, and remembers the choice', async () => {
    await act(async () => void store().addRelationship('mira', 'c2', 'hides in'))
    await click(button('Tiles'))
    expect(usePrefsStore.getState().linksAs).toBe('tiles')
    await click(row('Voss'))
    await click(row('Salt'))
    expect(host.querySelectorAll('.tie-tile--open')).toHaveLength(1)
    expect(host.querySelector('.tie-tile--open')!.textContent).toContain('Salt')
  })

  it('shows her art, moves its slice with the arrow keys, and lets go of the picture with it', async () => {
    await act(async () => store().change((p) => ({ ...p, codex: { ...p.codex, mira: { ...p.codex.mira, art: 'img_a' } }, images: { img_a: 'data:image/png;base64,AA==' } }), { label: 'art' }))
    expect(host.querySelector('.entry-art-hint')).toBeNull()
    await act(async () => useArtStore.getState().move('mira'))
    await press('ArrowDown')
    await press('ArrowDown')
    expect(mira().artAt).toBe(60)
    await press('Escape')
    expect(host.querySelector('.entry-art-hint')).toBeNull()
    const remove = artMenu('mira').find((m) => 'label' in m && m.label === 'Remove art') as { onSelect: () => void }
    await act(async () => remove.onSelect())
    expect(mira()).not.toHaveProperty('art')
    expect(store().project.images).toEqual({})
  })

  it('shows a few facts while the details are folded, and remembers opening them', async () => {
    await act(async () => usePrefsStore.setState({ cardDetails: false }))
    expect(field('Role')).toBeNull()
    expect(host.querySelector('.dossier-glance')?.textContent).toBe('RoleThiefStatusHunted')
    await click(host.querySelector<HTMLElement>('.dossier-fold-head')!)
    expect(field('Role').value).toBe('Thief')
    expect(host.querySelector('.dossier-glance')).toBeNull()
    await act(async () => useWorkspaceStore.getState().inspectEntry('voss'))
    expect(host.querySelector('.dossier-fold-head')?.getAttribute('aria-expanded')).toBe('true')
  })

  it('has a top for each kind, a place stamped with the chapter it first comes into', async () => {
    expect(host.querySelector('.dossier-portrait')?.textContent).toBe('M')
    const become = (kind: CodexEntry['kind']) => act(async () => store().change((p) => ({ ...p, codex: { ...p.codex, mira: { ...p.codex.mira, kind } } }), { label: 'kind' }))
    await become('location')
    expect(host.querySelector('.dossier-view')).not.toBeNull()
    expect(host.querySelector('.dossier-stamp')?.textContent).toBe('Ch. 1')
    await become('item')
    expect(host.querySelector('.dossier-object .card-face')).not.toBeNull()
    await become('lore')
    expect(host.querySelector('.dossier-view')).not.toBeNull()
    expect(host.querySelector('.dossier-stamp')).toBeNull()
  })

  it('resizes from its bottom and corner, and goes back to fitting what is in it', async () => {
    const send = (el: Element, type: string, x: number, y: number) => act(async () => void el.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y })))
    // Nothing has a size here: give the panel and the canvas one.
    const box = (el: Element, height: number) => (el.getBoundingClientRect = () => ({ top: 0, bottom: height, height, x: 0, y: 0, width: 320 }) as DOMRect)
    const panel = host.querySelector('.inspector')!
    box(panel, 400)
    box(panel.parentElement!, 800)
    const corner = host.querySelector('.inspector-edge--corner')!
    await send(corner, 'pointerdown', 100, 400)
    await send(corner, 'pointermove', 60, 450)
    await send(corner, 'pointerup', 60, 450)
    expect(usePrefsStore.getState()).toMatchObject({ entryPanelWidth: 360, entryPanelHeight: 450 })
    // Never past the canvas.
    const bottom = host.querySelector('.inspector-edge--bottom')!
    await send(bottom, 'pointerdown', 0, 0)
    await send(bottom, 'pointermove', 50, 5000)
    await send(bottom, 'pointerup', 50, 5000)
    expect(usePrefsStore.getState()).toMatchObject({ entryPanelWidth: 360, entryPanelHeight: 788 })
    await act(async () => void bottom.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
    expect(usePrefsStore.getState().entryPanelHeight).toBeNull()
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

  it('remembers cards, their places and the order of the tabs for next time', async () => {
    const cards = () => useFloatingCards.getState()
    const names = () => [...host.querySelectorAll('.card-tab > span:last-child')].map((s) => s.textContent)
    await act(async () => {
      cards().pin('mira')
      cards().pin('voss')
      cards().setCollapsed('mira', true)
      cards().setCollapsed('voss', true)
    })
    expect(names()).toEqual(['Mira', 'Voss'])
    await focus(host.querySelectorAll<HTMLElement>('.card-tab')[1])
    await press('ArrowLeft', { shiftKey: true })
    expect(names()).toEqual(['Voss', 'Mira'])
    // Opened and folded again: back in its place.
    await click(host.querySelector<HTMLElement>('.card-tab')!)
    await act(async () => cards().setCollapsed('voss', true))
    expect(names()).toEqual(['Voss', 'Mira'])
    // Left at the far right of a big window, then opened in this smaller one.
    const saved = JSON.parse(localStorage.getItem('inkwell:pinned:panel-test')!)
    localStorage.setItem('inkwell:pinned:panel-test', JSON.stringify(saved.map((c: object) => ({ ...c, x: 5000 }))))
    await act(async () => cards().load('panel-test'))
    expect(names()).toEqual(['Voss', 'Mira'])
    await click(host.querySelector<HTMLElement>('.card-tab')!)
    expect(parseFloat(host.querySelector<HTMLElement>('.floating-card')!.style.left)).toBeLessThan(window.innerWidth)
    expect(JSON.parse(localStorage.getItem('inkwell:pinned:panel-test')!).every((c: { x: number }) => c.x === 5000)).toBe(true)
  })

  it('has a way back after following a link', async () => {
    await click(row('Voss'))
    await click(button('Go to Voss →'))
    expect(field('Name').value).toBe('Voss')
    await click(button('Back to Mira'))
    expect(field('Name').value).toBe('Mira')
    expect(host.querySelector('.dossier-trail')).toBeNull()
  })
})
