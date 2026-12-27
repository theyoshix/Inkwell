// @vitest-environment happy-dom
import { expect, it } from 'vitest'
import { nearestBox } from './useTieDrag'

it('finds the place something is dragged to, in a list or a grid, past its ends too', () => {
  const rows = [30, 200, 30].map((h, i) => ({ x: 0, y: [0, 31, 232][i], w: 300, h }))
  expect([-50, 10, 40, 220, 240, 900].map((y) => nearestBox(rows, 150, y))).toEqual([0, 0, 1, 1, 2, 2])
  const tiles = [0, 1, 2, 3, 4].map((i) => ({ x: (i % 2) * 110, y: Math.floor(i / 2) * 70, w: 100, h: 60 }))
  expect([[50, 30], [150, 30], [150, 100], [50, 500], [210, 160]].map(([x, y]) => nearestBox(tiles, x, y))).toEqual([0, 1, 3, 4, 3])
})
