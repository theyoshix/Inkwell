// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MenuItem } from '@/ui'

vi.hoisted(() => {
  globalThis.fetch = (async () => new Response('', { status: 404 })) as typeof fetch
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

import { relationshipMenu } from '@/features/codex/relationshipActions'
import { useProjectStore } from '@/features/project/projectStore'
import { UiLayers } from '@/ui'
import { LinkColorDialog } from './LinkColorDialog'
import { useLinkKindsStore } from './linkKindsStore'

const links = () => useProjectStore.getState().project.relationships
const item = (id: string, label: string) => relationshipMenu(links().find((r) => r.id === id)!).find((m): m is MenuItem => 'label' in m && m.label === label && 'onSelect' in m)
const press = (label: string) => act(async () => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)?.startsWith(label))!.click())
const type = (el: HTMLInputElement, text: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })

let root: Root
beforeEach(async () => {
  useProjectStore.getState().change((p) => ({ ...p, codex: {}, relationships: [], linkKindColors: undefined }), { label: 'start' })
  const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
  useProjectStore.getState().upsertCodexEntry(entry('a', 'Mira'))
  useProjectStore.getState().upsertCodexEntry(entry('b', 'Voss'))
  const host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  await act(async () => root.render(<><LinkColorDialog /><UiLayers /></>))
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ''
  useLinkKindsStore.setState({ coloring: null, open: false })
})

describe('the order of links', () => {
  it('offers to make a lower one the top link, not the one that is', () => {
    const first = useProjectStore.getState().addRelationship('a', 'b', 'sisters')!
    const second = useProjectStore.getState().addRelationship('a', 'b', 'rivals')!
    expect(item(first, 'Make this the top link')).toBeUndefined()
    item(second, 'Make this the top link')!.onSelect!()
    expect(links().map((r) => r.id)).toEqual([second, first])
  })
})

describe('the link color picker', () => {
  it('colors one link from a tint or any color typed, and goes back to its kind’s', async () => {
    const id = useProjectStore.getState().addRelationship('a', 'b', 'rivals')!
    await act(async () => item(id, 'Color…')!.onSelect!())
    await press('Rose')
    expect(links()[0].color).toBe('rose')
    const field = document.querySelector<HTMLInputElement>('.color-field-text')!
    await type(field, 'rgb(255 0 128 / 0.5)')
    await act(async () => void field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
    expect(links()[0].color).toBe('#ff0080')
    await press('Its kind’s color')
    expect(links()[0]).not.toHaveProperty('color')
  })

  it('colors a built-in kind', async () => {
    await act(async () => useLinkKindsStore.getState().showColor({ kind: 'family' }))
    await press('Blue')
    expect(useProjectStore.getState().project.linkKindColors).toEqual({ family: 'blue' })
    await press('Its usual color')
    expect(useProjectStore.getState().project.linkKindColors).toBeUndefined()
  })
})
