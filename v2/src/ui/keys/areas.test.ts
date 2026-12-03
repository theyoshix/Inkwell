// @vitest-environment happy-dom
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { moveToArea, stepArea, trackAreaFocus } from './areas'

describe('stepArea', () => {
  it('wraps round both ways', () => {
    expect(stepArea(3, 0, 1)).toBe(1)
    expect(stepArea(3, 2, 1)).toBe(0)
    expect(stepArea(3, 0, -1)).toBe(2)
  })
  it('starts at the first (or, going back, the last) from outside every area', () => {
    expect(stepArea(3, -1, 1)).toBe(0)
    expect(stepArea(3, -1, -1)).toBe(2)
    expect(stepArea(0, -1, 1)).toBe(-1)
  })
})

describe('moveToArea', () => {
  // happy-dom lays nothing out: give every element a size so it counts as shown.
  const realRect = HTMLElement.prototype.getBoundingClientRect
  HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 0, y: 0, top: 0, left: 0, right: 10, bottom: 10, width: 10, height: 10, toJSON: () => ({}) } as DOMRect
  }
  afterEach(() => {
    document.body.innerHTML = ''
  })
  afterAll(() => {
    HTMLElement.prototype.getBoundingClientRect = realRect
  })

  const build = () => {
    document.body.innerHTML = `
      <nav data-area="rail"><button id="a1">Canvas</button><button id="a2">Outline</button></nav>
      <main data-area="workspace">
        <button id="tool">Add</button>
        <div id="card" class="react-flow__node" tabindex="0">Card</div>
        <aside data-area="inspector"><button id="close">Close</button></aside>
      </main>
      <aside data-area="companion"><button id="hide">Hide</button><textarea id="msg" data-area-start></textarea></aside>`
  }
  const at = () => document.activeElement?.id

  it('lands on each area\u2019s starting point, nested areas being stops of their own', () => {
    build()
    expect(moveToArea(1)).toBe(true)
    expect(at()).toBe('a1')
    moveToArea(1)
    expect(at()).toBe('card')
    moveToArea(1)
    expect(at()).toBe('close')
    moveToArea(1)
    expect(at()).toBe('msg')
    moveToArea(1)
    expect(at()).toBe('a1')
    moveToArea(-1)
    expect(at()).toBe('msg')
  })

  it('goes back to where the keyboard last was in an area', () => {
    build()
    const stop = trackAreaFocus()
    document.getElementById('a2')!.focus()
    moveToArea(1)
    expect(at()).toBe('card')
    moveToArea(-1)
    expect(at()).toBe('a2')
    stop()
  })

  it('does nothing with no areas', () => {
    expect(moveToArea(1)).toBe(false)
  })
})
