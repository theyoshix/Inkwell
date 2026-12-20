// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLibraryStore } from '@/features/library/libraryStore'
import { useProjectStore } from '@/features/project/projectStore'
import type { AvailableUpdate } from '@/lib/platform/updater'
import { showMessage, usePrefsStore } from '@/ui'
import { UpdateNotice } from './UpdateNotice'
import { checkForUpdates, installUpdate, LAUNCH_CHECK_DELAY, scheduleLaunchCheck, setUpdateSource, updateLater, useUpdateStore } from './updateStore'

vi.mock('@/ui', async (original) => ({ ...(await original<typeof import('@/ui')>()), showMessage: vi.fn(async () => {}) }))
const restart = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/platform/updater', async (original) => ({ ...(await original<typeof import('@/lib/platform/updater')>()), restartApp: restart }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const said = () => vi.mocked(showMessage).mock.calls.map(([m]) => m.title)

function fakeUpdate(install: AvailableUpdate['install'] = async () => {}): AvailableUpdate {
  return { version: '2.1.0', currentVersion: '2.0.0', date: '2026-12-01T00:00:00Z', notes: 'Neon Rain, and updates.', install }
}

describe('updates', () => {
  beforeEach(() => {
    useUpdateStore.setState({ status: { kind: 'idle' }, laterFor: null, detailsOpen: false })
    vi.mocked(showMessage).mockClear()
    restart.mockClear()
  })
  afterEach(() => {
    setUpdateSource()
    vi.useRealTimers()
  })

  it('come with the desktop app only: asking in the browser says so', async () => {
    await checkForUpdates({ quiet: true })
    expect(said()).toEqual([])
    await checkForUpdates({ quiet: false })
    expect(said()).toEqual(['Updates'])
    expect(useUpdateStore.getState().status.kind).toBe('idle')
  })

  it('offer a newer version without a word on the quiet check, and say nothing when there is none or it fails', async () => {
    setUpdateSource(async () => null)
    await checkForUpdates({ quiet: true })
    setUpdateSource(async () => {
      throw new Error('offline')
    })
    await checkForUpdates({ quiet: true })
    expect(said()).toEqual([])
    setUpdateSource(async () => fakeUpdate())
    await checkForUpdates({ quiet: true })
    const status = useUpdateStore.getState().status
    expect(status.kind === 'available' && status.update.version).toBe('2.1.0')
    expect(said()).toEqual([])
  })

  it('answer when asked: up to date, or why the check failed', async () => {
    setUpdateSource(async () => null)
    await checkForUpdates({ quiet: false })
    setUpdateSource(async () => {
      throw new Error('The server is down.')
    })
    await checkForUpdates({ quiet: false })
    expect(said()).toEqual(['Up to date', "Couldn't check for updates"])
    expect(vi.mocked(showMessage).mock.calls[1][0].message).toContain('The server is down.')
  })

  it('wait for later until checked for again', async () => {
    setUpdateSource(async () => fakeUpdate())
    await checkForUpdates({ quiet: true })
    updateLater()
    expect(useUpdateStore.getState().laterFor).toBe('2.1.0')
    // The quiet check doesn't bring it back; asking does.
    await checkForUpdates({ quiet: true })
    expect(useUpdateStore.getState().laterFor).toBe('2.1.0')
    await checkForUpdates({ quiet: false })
    expect(useUpdateStore.getState().laterFor).toBeNull()
  })

  it('save the work, then download, install and restart', async () => {
    const order: string[] = []
    const progress: (number | null)[] = []
    const saveNow = vi.fn(async () => void order.push('save'))
    useProjectStore.setState({ location: 'C:/Books/Ember', saveState: 'saved', saveNow })
    setUpdateSource(async () =>
      fakeUpdate(async (onProgress) => {
        order.push('install')
        for (const p of [0, 0.5, 1]) {
          onProgress(p)
          const s = useUpdateStore.getState().status
          progress.push(s.kind === 'installing' ? s.progress : -1)
        }
      }),
    )
    restart.mockImplementation(async () => void order.push('restart'))
    await checkForUpdates({ quiet: true })
    await installUpdate()
    expect(order).toEqual(['save', 'install', 'restart'])
    expect(progress).toEqual([0, 0.5, 1])
  })

  it("wait when the work can't be saved, and keep the offer when installing fails", async () => {
    const install = vi.fn(async () => {})
    useProjectStore.setState({ location: 'C:/Books/Ember', saveNow: async () => useProjectStore.setState({ saveState: 'error' }) })
    setUpdateSource(async () => fakeUpdate(install))
    await checkForUpdates({ quiet: true })
    await installUpdate()
    expect(install).not.toHaveBeenCalled()
    expect(said()).toEqual(['Update waiting'])
    expect(useUpdateStore.getState().status.kind).toBe('available')

    useProjectStore.setState({ saveState: 'saved', saveNow: async () => {} })
    setUpdateSource(async () =>
      fakeUpdate(async () => {
        throw new Error('Signature mismatch.')
      }),
    )
    await checkForUpdates({ quiet: true })
    await installUpdate()
    expect(restart).not.toHaveBeenCalled()
    expect(said()).toEqual(['Update waiting', "Couldn't install the update"])
    expect(useUpdateStore.getState().status.kind).toBe('available')
  })

  it('check quietly at startup, only when allowed', async () => {
    vi.useFakeTimers()
    const source = vi.fn(async () => null)
    setUpdateSource(source)
    usePrefsStore.getState().set({ checkForUpdates: false })
    scheduleLaunchCheck(1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(source).not.toHaveBeenCalled()
    usePrefsStore.getState().set({ checkForUpdates: true })
    const cancel = scheduleLaunchCheck(1000)
    await vi.advanceTimersByTimeAsync(999)
    expect(source).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(source).toHaveBeenCalledTimes(1)
    cancel()
    // By default, at once: before the writer is into their work.
    expect(LAUNCH_CHECK_DELAY).toBe(0)
    scheduleLaunchCheck()
    await vi.advanceTimersByTimeAsync(0)
    expect(source).toHaveBeenCalledTimes(2)
  })
})

describe('the update notice', () => {
  let host: HTMLDivElement
  let root: Root
  beforeEach(() => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    useUpdateStore.setState({ status: { kind: 'available', update: fakeUpdate() }, laterFor: null, detailsOpen: false })
    useLibraryStore.setState({ showing: false })
  })
  afterEach(() => {
    act(() => root.unmount())
    host.remove()
  })

  it('offers the version, shows its notes, and goes away for later', () => {
    act(() => root.render(<UpdateNotice />))
    expect(host.textContent).toContain("Inkwell 2.1.0 just arrived! I'll save everything before it installs.")
    expect(host.querySelector('.update-notice-news')?.textContent).toBe('Neon Rain, and updates.')
    const button = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent === label)!
    act(() => button('What’s new').click())
    expect(document.body.textContent).toContain('Neon Rain, and updates.')
    expect(document.body.textContent).toContain('You have 2.0.0.')
    act(() => button('Later').click())
    expect(host.textContent).toBe('')
  })

  it("stays out of the way on the welcome screen, where the companion offers it, but still shows the dialog and progress", () => {
    useLibraryStore.setState({ showing: true })
    act(() => root.render(<UpdateNotice />))
    expect(host.textContent).toBe('')
    act(() => useUpdateStore.setState({ detailsOpen: true }))
    expect(document.body.textContent).toContain('Neon Rain, and updates.')
    act(() => useUpdateStore.setState({ detailsOpen: false, status: { kind: 'installing', update: fakeUpdate(), progress: 0.5 } }))
    expect(host.textContent).toContain('Fetching the new version… 50%')
  })

  it('shows its progress while installing', () => {
    useUpdateStore.setState({ status: { kind: 'installing', update: fakeUpdate(), progress: 0.42 } })
    act(() => root.render(<UpdateNotice />))
    expect(host.textContent).toContain('Fetching the new version… 42%')
    expect(host.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('42')
  })
})
