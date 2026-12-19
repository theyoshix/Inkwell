// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('checking for WebGL2', () => {
  afterEach(() => vi.restoreAllMocks())

  // A page gets only so many live WebGL contexts; past that the browser drops the oldest,
  // which took the player's portrait renderer (and so her stills) with it.
  it('asks once per session and lets the test context go', async () => {
    vi.resetModules()
    const loseContext = vi.fn()
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ getExtension: () => ({ loseContext }) }) as never)
    const { canDrawLive } = await import('./liveAvatar')
    expect([canDrawLive(), canDrawLive(), canDrawLive()]).toEqual([true, true, true])
    expect(getContext).toHaveBeenCalledTimes(1)
    expect(loseContext).toHaveBeenCalledTimes(1)
  })

  it('says no when there is no WebGL2', async () => {
    vi.resetModules()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const { canDrawLive } = await import('./liveAvatar')
    expect(canDrawLive()).toBe(false)
  })
})
