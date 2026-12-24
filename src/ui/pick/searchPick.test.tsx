// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SearchPick } from './SearchPick'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** Names to pick from; Mira is taken. */
const NAMES = ['Mira', 'Voss', 'Wren']

describe('SearchPick', () => {
  let root: Root
  let host: HTMLElement
  let picked: string[]

  function Pick() {
    const [open, setOpen] = useState(false)
    return (
      <SearchPick
        label="+ Link"
        ariaLabel="Link to"
        placeholder="A name"
        open={open}
        onOpenChange={setOpen}
        find={(query) => [
          { options: NAMES.filter((n) => n.toLowerCase().startsWith(query.toLowerCase())).map((n) => ({ id: n, label: n, disabled: n === 'Mira', onPick: () => picked.push(n) })) },
          { heading: 'New', options: query.length > 3 ? [{ id: 'new', label: `Add ${query}`, onPick: () => picked.push(`new ${query}`) }] : [] },
        ]}
      />
    )
  }

  const button = () => host.querySelector('button')
  const field = () => host.querySelector('input')!
  const options = () => [...document.querySelectorAll('[role="option"]')]
  const current = () => document.querySelector('[role="option"][aria-selected="true"]')?.textContent ?? null
  const press = (...keys: string[]) => act(async () => keys.forEach((key) => field().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))))
  const type = (text: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(), text)
      field().dispatchEvent(new Event('input', { bubbles: true }))
    })

  beforeEach(async () => {
    picked = []
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => root.render(<Pick />))
    await act(async () => button()!.click())
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    host.remove()
  })

  it('opens on a field ready to type in, with nothing picked yet', () => {
    expect(document.activeElement).toBe(field())
    expect(options().map((o) => o.textContent)).toEqual(NAMES)
    expect(current()).toBeNull()
  })

  it('has the best match ready once something is typed, and Enter picks it', async () => {
    await type('w')
    expect(current()).toBe('Wren')
    await press('Enter')
    expect(picked).toEqual(['Wren'])
    // Done: the button's back, and has the keyboard.
    expect(document.activeElement).toBe(button())
  })

  it('has nothing ready when the best match is taken, so Enter picks nobody else', async () => {
    await type('mira')
    expect(options().map((o) => o.textContent)).toEqual(['Mira', 'Add mira'])
    expect(current()).toBeNull()
    await press('Enter')
    expect(picked).toEqual([])
    await press('ArrowDown')
    await press('Enter')
    expect(picked).toEqual(['new mira'])
  })

  it('moves past what is taken, round from the end to the start', async () => {
    await press('ArrowDown')
    expect(current()).toBe('Voss')
    await press('ArrowDown')
    expect(current()).toBe('Wren')
    await press('ArrowDown')
    expect(current()).toBe('Voss')
    await press('ArrowUp')
    expect(current()).toBe('Wren')
  })

  it("starts from the end when going up, and never picks what's taken", async () => {
    await press('ArrowUp')
    expect(current()).toBe('Wren')
    await type('mira')
    await act(async () => (options()[0] as HTMLElement).click())
    expect(picked).toEqual([])
  })

  it('says so when nothing fits, and Enter does nothing then', async () => {
    await type('zzz')
    expect(document.querySelector('.pick-empty')?.textContent).toBe('Nothing by that name.')
    await press('Enter')
    expect(picked).toEqual([])
    expect(field()).not.toBeNull()
  })

  it('closes on Escape, on Enter with nothing typed, and when the keyboard goes elsewhere', async () => {
    await press('Escape')
    expect(document.activeElement).toBe(button())
    await act(async () => button()!.click())
    await press('Enter')
    expect(button()).not.toBeNull()
    await act(async () => button()!.click())
    await act(async () => field().blur())
    expect(button()).not.toBeNull()
    // Left on purpose: the button doesn't pull the keyboard back.
    expect(document.activeElement).toBe(document.body)
    expect(picked).toEqual([])
  })
})
