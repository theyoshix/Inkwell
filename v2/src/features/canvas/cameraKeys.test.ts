import { describe, expect, it } from 'vitest'
import { cameraStep, FAST, isArrowKey, isCameraKey, PAN_SPEED, RAMP, ZOOM_RATE } from './cameraKeys'

const step = (keys: string[], fast = false, heldFor = RAMP) => cameraStep(new Set(keys), 1, fast, heldFor)

describe('cameraStep', () => {
  it('moves the content opposite to the camera', () => {
    // W: the camera goes up, so the content comes down.
    expect(step(['KeyW'])).toEqual({ dx: 0, dy: PAN_SPEED, zoomBy: 1 })
    expect(step(['KeyD'])).toEqual({ dx: -PAN_SPEED, dy: 0, zoomBy: 1 })
    expect(step(['ArrowLeft']).dx).toBe(PAN_SPEED)
  })

  it('goes no faster on a diagonal', () => {
    const { dx, dy } = step(['KeyW', 'KeyA'])
    expect(Math.hypot(dx, dy)).toBeCloseTo(PAN_SPEED)
  })

  it('cancels opposite keys, and W with the up arrow is still one speed', () => {
    expect(step(['KeyA', 'KeyD'])).toEqual({ dx: 0, dy: 0, zoomBy: 1 })
    expect(step(['KeyW', 'ArrowUp']).dy).toBe(PAN_SPEED)
  })

  it('goes faster with Shift, and starts gently', () => {
    expect(step(['KeyS'], true).dy).toBe(-PAN_SPEED * FAST)
    expect(step(['KeyS'], false, 0).dy).toBeCloseTo(-PAN_SPEED * 0.35)
  })

  it('zooms with Q and E', () => {
    expect(step(['KeyE']).zoomBy).toBeCloseTo(ZOOM_RATE)
    expect(step(['KeyQ']).zoomBy).toBeCloseTo(1 / ZOOM_RATE)
    expect(step(['KeyE'], true).zoomBy).toBeCloseTo(ZOOM_RATE ** FAST)
  })

  it('knows its keys', () => {
    expect(isCameraKey('KeyW') && isCameraKey('ArrowDown') && isCameraKey('KeyE')).toBe(true)
    expect(isCameraKey('KeyF')).toBe(false)
    expect(isArrowKey('ArrowUp') && !isArrowKey('KeyW')).toBe(true)
  })
})
