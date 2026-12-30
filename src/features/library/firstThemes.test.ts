// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { THEMES } from '@/ui'
import { themeColumns, wheelStep } from './firstThemes'

describe('the first run’s themes', () => {
  it('puts each showpiece beside its plain one, then high contrast, and leaves none out', () => {
    const order = themeColumns(THEMES).map((t) => t.id)
    expect(order.slice(0, 5)).toEqual(['selene', 'solaris', 'midnight', 'parchment', 'contrast'])
    expect([...order].sort()).toEqual(THEMES.map((t) => t.id).sort())
  })

  it('turns the wheel sideways until the end it’s heading for', () => {
    const turn = (deltaY: number, more = {}) => ({ deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, shiftKey: false, ...more })
    const at = (scrollLeft: number) => ({ scrollLeft, scrollWidth: 1500, clientWidth: 900 })
    expect(wheelStep(turn(100), at(0))).toBe(100)
    expect(wheelStep(turn(3, { deltaMode: 1 }), at(0))).toBe(120)
    expect(wheelStep(turn(-100), at(0))).toBe(0)
    expect(wheelStep(turn(100), at(600))).toBe(0)
    expect(wheelStep(turn(-100), at(600))).toBe(-100)
    expect(wheelStep(turn(100, { ctrlKey: true }), at(0))).toBe(0)
    expect(wheelStep(turn(5, { deltaX: 40 }), at(0))).toBe(0)
  })
})
