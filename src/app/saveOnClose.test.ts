// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { useAskStore } from '@/ui/dialog/ask'
import { CLOSE_WAIT_MS, readyToClose } from './saveOnClose'

describe('closing the window', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    useAskStore.setState({ request: null, hosted: false })
    useProjectStore.setState({ saveState: 'saved' })
  })

  it('closes once everything is saved', async () => {
    expect(await readyToClose()).toBe(true)
  })

  it('asks when saving failed, and stays if you say so', async () => {
    useAskStore.setState({ hosted: true })
    useProjectStore.setState({ saveState: 'error' })
    const ready = readyToClose()
    await vi.waitFor(() => expect(useAskStore.getState().request?.kind).toBe('confirm'))
    const req = useAskStore.getState().request as { resolve: (v: boolean) => void }
    req.resolve(false)
    expect(await ready).toBe(false)
  })

  it('asks instead of waiting forever on a save that never finishes', async () => {
    vi.useFakeTimers()
    useAskStore.setState({ hosted: true })
    const real = useProjectStore.getState().saveIfDirty
    useProjectStore.setState({ saveIfDirty: () => new Promise<void>(() => {}) })
    const ready = readyToClose()
    useProjectStore.setState({ saveIfDirty: real })
    await vi.advanceTimersByTimeAsync(CLOSE_WAIT_MS)
    const req = useAskStore.getState().request as { message: string; resolve: (v: boolean) => void }
    expect(req.message).toMatch(/taking a long time/)
    req.resolve(true)
    expect(await ready).toBe(true)
  })

  it('never leaves the window unclosable when there is no way to ask (after a crash)', async () => {
    useProjectStore.setState({ saveState: 'error' })
    expect(await readyToClose()).toBe(true)
  })
})
