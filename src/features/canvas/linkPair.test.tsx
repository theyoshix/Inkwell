// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})
import type { Project } from '@/domain/types'
import { emptyHistory } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { useStoryTimeStore } from '@/features/codex/storyTimeStore'
import { LinkPairList } from './LinkPairList'
import { LinkTimeBar } from './LinkTimeBar'
import { useLinkPairStore } from './linkPairStore'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
let root: Root
const labels = () => useProjectStore.getState().project.relationships.map((r) => r.label)
const rows = () => [...document.querySelectorAll('.link-pair-words > span:not(.link-pair-top, .link-pair-next)')].map((s) => s.textContent)
const press = (key: string) => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))
const show = (adding = false) => act(async () => useLinkPairStore.getState().show({ from: 'a', to: 'b', x: 50, y: 50, adding }))

beforeEach(async () => {
  const project = { formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: { a: entry('a', 'Mira'), b: entry('b', 'Voss') }, relationships: [{ id: 'r1', from: 'a', to: 'b', label: 'sisters' }, { id: 'r2', from: 'b', to: 'a', label: 'rivals' }], canvas: { positions: {} } }
  useProjectStore.setState({ project: project as unknown as Project, history: emptyHistory() })
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<><LinkPairList /><LinkTimeBar /></>))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ''
})

it('lists the links between two cards, and reorders them from the keyboard', async () => {
  await show()
  expect(rows()).toEqual(['sisters', 'rivals'])
  await act(async () => document.querySelectorAll<HTMLElement>('.link-pair-grip')[1].focus())
  await press('ArrowUp')
  expect(labels()).toEqual(['rivals', 'sisters'])
  await press('ArrowUp')
  expect(labels()).toEqual(['rivals', 'sisters'])
})

it('adds another from a line just drawn, and closes with Escape or a click elsewhere', async () => {
  await show(true)
  const field = document.activeElement as HTMLInputElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, 'classmates')
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press('Enter')
  expect(labels()).toEqual(['sisters', 'rivals', 'classmates'])
  await press('Escape')
  expect(document.querySelector('.link-pair')).toBeNull()
  await show()
  await act(async () => void document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })))
  expect(document.querySelector('.link-pair')).toBeNull()
})

it('goes away with the last link', async () => {
  await show()
  await act(async () => ['r1', 'r2'].forEach((id) => useProjectStore.getState().deleteRelationship(id)))
  expect(document.querySelector('.link-pair')).toBeNull()
})

it('offers the other lines at the same spot, and switches between them', async () => {
  await act(async () => {
    useProjectStore.getState().change((p) => ({ ...p, codex: { ...p.codex, c: entry('c', 'Tam') }, relationships: [...p.relationships, { id: 'r3', from: 'a', to: 'c', label: 'debts' }] }), { label: 'x' })
    useLinkPairStore.getState().show({ from: 'a', to: 'b', line: 'r1', x: 50, y: 50, also: [{ from: 'a', to: 'c', line: 'r3' }] })
  })
  const also = () => document.querySelector<HTMLElement>('.link-pair-also button')
  expect(also()!.textContent).toBe('Mira and Tamdebts')
  await act(async () => also()!.click())
  expect(document.querySelector('.link-pair')!.getAttribute('aria-label')).toBe('Links between Mira and Tam')
  expect(useLinkPairStore.getState().pair!.line).toBe('r3')
  expect(also()!.textContent).toBe('Mira and Vosssisters')
})

it('has a slider for the chapter links are shown at, once one changes', async () => {
  const slider = () => document.querySelector<HTMLElement>('.link-time-track')
  expect(slider()).toBeNull()
  const chapter = (id: string, title: string) => ({ id, title, synopsis: '', status: 'draft' as const, content: { type: 'doc', content: [] }, wordCount: 0 })
  await act(async () =>
    useProjectStore.getState().change((p) => ({ ...p, chapterOrder: ['c1', 'c2'], chapters: { c1: chapter('c1', 'One'), c2: chapter('c2', 'Two') }, relationships: p.relationships.map((r) => (r.id === 'r1' ? { ...r, steps: [{ id: 's', chapterId: 'c2', label: 'strangers' }] } : r)) }), { label: 'x' }),
  )
  await show()
  expect(rows()[0]).toBe('sisters')
  expect(document.querySelector('.link-pair-next')!.textContent).toBe('strangers from ch. 2')
  await act(async () => slider()!.focus())
  await press('End')
  expect(slider()!.getAttribute('aria-valuetext')).toBe('Ch 2: Two')
  expect(rows()[0]).toBe('strangers')
  await act(async () => document.querySelector<HTMLElement>('.link-time .icon-btn')!.click())
  expect(useStoryTimeStore.getState().picked).toBeUndefined()
  expect(rows()[0]).toBe('sisters')
})
