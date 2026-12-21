import { describe, expect, it } from 'vitest'
import { grantInUse } from './grants'

describe('folders Inkwell can open', () => {
  it('keeps the open project reachable', () => {
    expect(grantInUse({ path: 'D:\\Books\\Lantern', folder: true }, 'D:/Books/Lantern')).toBe(true)
    expect(grantInUse({ path: 'D:\\Books', folder: true }, 'D:/books/Lantern')).toBe(true)
    expect(grantInUse({ path: 'D:\\Books\\Lantern Two', folder: true }, 'D:/Books/Lantern')).toBe(false)
    expect(grantInUse({ path: 'D:\\Books\\dict.dic', folder: false }, 'D:/Books/Lantern')).toBe(false)
    expect(grantInUse({ path: 'D:\\Books', folder: true }, null)).toBe(false)
  })
})
