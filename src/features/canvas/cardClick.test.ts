import { describe, expect, it } from 'vitest'
import { cardClick } from './cardClick'

const mira = { id: 'mira', isEntry: true }
const nothing = { focus: null, inspected: null }

describe('a click on a card', () => {
  it('lights it up without opening its details, and puts the light out again', () => {
    expect(cardClick(mira, nothing)).toEqual({ focus: 'mira' })
    expect(cardClick(mira, { focus: 'mira', inspected: null })).toEqual({ focus: null })
  })
  it('turns a details panel that is already open to the entry clicked', () => {
    expect(cardClick(mira, { focus: 'voss', inspected: 'voss' })).toEqual({ focus: 'mira', inspect: 'mira' })
    expect(cardClick(mira, { focus: 'mira', inspected: 'voss' })).toEqual({ focus: 'mira', inspect: 'mira' })
  })
  it('leaves the panel alone for a chapter, and while several are being selected', () => {
    expect(cardClick({ id: 'c1', isEntry: false }, { focus: 'voss', inspected: 'voss' })).toEqual({ focus: 'c1' })
    expect(cardClick(mira, { focus: 'voss', inspected: 'voss' }, { adding: true })).toEqual({ focus: 'mira' })
  })
  it('does nothing more on the second click of a double-click', () => {
    expect(cardClick(mira, { focus: 'mira', inspected: null }, { clicks: 2 })).toEqual({ focus: 'mira' })
  })
})
