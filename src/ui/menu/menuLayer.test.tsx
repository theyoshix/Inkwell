// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MenuLayer } from './MenuLayer'
import { openMenuAt, useMenuStore } from './menuStore'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('a menu with a submenu', () => {
  let root: Root
  let host: HTMLElement
  const calendar = vi.fn()
  const menus = () => [...host.querySelectorAll<HTMLElement>('[role="menu"]')]
  const lines = (menu: HTMLElement) => [...menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')].map((l) => l.textContent)
  const active = () => [...host.querySelectorAll('.menu-item--active')].map((l) => l.textContent)
  const press = (key: string) => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))

  beforeEach(async () => {
    host = document.body.appendChild(document.createElement('div'))
    root = createRoot(host)
    await act(async () => root.render(<MenuLayer />))
    await act(async () =>
      openMenuAt(10, 10, [
        { label: 'New chapter', onSelect: () => {} },
        { kind: 'submenu', label: 'World', entries: [{ label: 'Names', disabled: true, onSelect: () => {} }, { label: 'Calendar', onSelect: calendar }] },
      ]),
    )
  })
  afterEach(async () => {
    await act(async () => {
      useMenuStore.getState().close()
      root.unmount()
    })
    host.remove()
    calendar.mockClear()
  })

  it('opens beside its line with the right arrow, on the first line that works', async () => {
    expect(menus()).toHaveLength(1)
    await press('ArrowDown')
    await press('ArrowDown')
    await press('ArrowRight')
    expect(menus()).toHaveLength(2)
    expect(lines(menus()[1])).toEqual(['Names', 'Calendar'])
    expect(document.activeElement).toBe(menus()[1])
    expect(active()).toEqual(['World', 'Calendar'])
  })

  it('goes back to its line with the left arrow or Escape, and Escape then closes the menu', async () => {
    await press('ArrowUp')
    await press('Enter')
    await press('Escape')
    expect(menus()).toHaveLength(1)
    expect(active()).toEqual(['World'])
    expect(document.activeElement).toBe(menus()[0])
    await press('Escape')
    expect(menus()).toHaveLength(0)
  })

  it('runs what is chosen in it and closes everything', async () => {
    await act(async () => host.querySelector<HTMLElement>('[aria-haspopup="menu"]')!.click())
    await act(async () => {
      menus()[1].querySelectorAll<HTMLElement>('[role="menuitem"]')[1].click()
      await new Promise((r) => setTimeout(r, 5))
    })
    expect(calendar).toHaveBeenCalledOnce()
    expect(menus()).toHaveLength(0)
  })
})
