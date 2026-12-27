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
import { LinkPairList } from './LinkPairList'
import { useLinkPairStore } from './linkPairStore'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
let root: Root
const labels = () => useProjectStore.getState().project.relationships.map((r) => r.label)
const rows = () => [...document.querySelectorAll('.link-pair-words > span:not(.link-pair-top)')].map((s) => s.textContent)
const press = (key: string) => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))
const show = (adding = false) => act(async () => useLinkPairStore.getState().show({ from: 'a', to: 'b', x: 50, y: 50, adding }))

beforeEach(async () => {
  const project = { formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: [], chapters: {}, codex: { a: entry('a', 'Mira'), b: entry('b', 'Voss') }, relationships: [{ id: 'r1', from: 'a', to: 'b', label: 'sisters' }, { id: 'r2', from: 'b', to: 'a', label: 'rivals' }], canvas: { positions: {} } }
  useProjectStore.setState({ project: project as unknown as Project, history: emptyHistory() })
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root.render(<LinkPairList />))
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
