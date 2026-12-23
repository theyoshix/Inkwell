import { describe, expect, it } from 'vitest'
import { placeList } from './placeList'

const window = { w: 1200, h: 900 }

describe('placeList', () => {
  it('hangs below its field, as wide as it', () => {
    expect(placeList({ left: 860, top: 400, bottom: 428, width: 290 }, window)).toEqual({ left: 860, width: 290, top: 432, maxHeight: 300 })
  })

  it('stands above the field near the bottom of the window', () => {
    const spot = placeList({ left: 860, top: 820, bottom: 848, width: 290 }, window)
    expect(spot.top).toBeUndefined()
    expect(spot).toMatchObject({ bottom: 84, maxHeight: 300 })
  })

  it('stays below in a short window with no more room above', () => {
    expect(placeList({ left: 10, top: 40, bottom: 68, width: 290 }, { w: 400, h: 200 })).toMatchObject({ top: 72, maxHeight: 122 })
  })

  it('is never too narrow to read, nor off the side', () => {
    expect(placeList({ left: 1100, top: 100, bottom: 128, width: 80 }, window)).toMatchObject({ width: 220, left: 974 })
  })
})
