// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { usePrefsStore } from '@/ui'
import { CrashBoundary } from './CrashBoundary'
import { deleteCrashReports, installCrashHandlers, recordCrash, useCrashStore } from './crashStore'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const reports = () => useCrashStore.getState().reports
let broken = true
function Fragile() {
  if (broken) throw new Error('The card has no position')
  return <p>The canvas</p>
}

describe('crash reports', () => {
  let host: HTMLDivElement
  let root: Root
  beforeEach(() => {
    deleteCrashReports()
    usePrefsStore.getState().set({ crashReports: true })
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    broken = true
    // React logs caught render errors; keep the test output quiet.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    act(() => root.unmount())
    host.remove()
    vi.restoreAllMocks()
  })

  it('are kept for errors nothing caught, counted when repeated, and not when turned off', () => {
    const stop = installCrashHandlers(window)
    // The same error thrown from the same place twice.
    const fail = () => new TypeError('x is undefined')
    window.dispatchEvent(new ErrorEvent('error', { error: fail(), message: 'x is undefined' }))
    window.dispatchEvent(new ErrorEvent('error', { error: fail(), message: 'x is undefined' }))
    const rejection = new Event('unhandledrejection') as PromiseRejectionEvent
    Object.assign(rejection, { reason: new Error('The save timed out') })
    window.dispatchEvent(rejection)
    window.dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.' }))
    expect(reports().map((r) => [r.kind, r.message, r.count])).toEqual([
      ['promise', 'The save timed out', 1],
      ['error', 'x is undefined', 2],
    ])
    expect(JSON.parse(localStorage.getItem('inkwell:crashes')!)).toHaveLength(2)
    expect(reports()[0].context).toMatchObject({ shell: 'browser', view: 'canvas' })

    usePrefsStore.getState().set({ crashReports: false })
    window.dispatchEvent(new ErrorEvent('error', { error: new Error('not kept') }))
    expect(reports()).toHaveLength(2)
    stop()

    deleteCrashReports(reports()[0].id)
    expect(reports()).toHaveLength(1)
    deleteCrashReports()
    expect(localStorage.getItem('inkwell:crashes')).toBeNull()
  })

  it('show a message in place of a part that failed, which can be tried again or comes back with another view', () => {
    function Shell() {
      const [view, setView] = useState('canvas')
      return (
        <>
          <button id="switch" onClick={() => setView('outline')}>Outline</button>
          <CrashBoundary area="the canvas" scope="part" resetKey={view}>
            <Fragile />
          </CrashBoundary>
        </>
      )
    }
    act(() => root.render(<Shell />))
    expect(host.textContent).toContain('Something went wrong in the canvas.')
    expect(reports()[0]).toMatchObject({ kind: 'render', area: 'the canvas', message: 'The card has no position' })
    expect(reports()[0].componentStack).toContain('Fragile')

    // Try again while it still fails: the message stays, and the repeat is counted.
    const tryAgain = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Try again')!
    act(() => tryAgain.click())
    expect(host.textContent).toContain('Something went wrong')
    expect(reports()[0].count).toBe(2)

    broken = false
    act(() => host.querySelector<HTMLButtonElement>('#switch')!.click())
    expect(host.textContent).toContain('The canvas')
    expect(host.textContent).not.toContain('Something went wrong')
  })

  it('save the work when the whole window fails', async () => {
    await useProjectStore.getState().createProject(createProjectFromTemplate('blank', 'The Ember Lantern', ''), 'localStorage')
    useProjectStore.getState().change((p) => ({ ...p, title: 'The Ember Lantern, revised' }), { label: 'rename' })
    expect(useProjectStore.getState().saveState).toBe('dirty')
    await act(async () => {
      root.render(
        <CrashBoundary area="Inkwell" scope="app">
          <Fragile />
        </CrashBoundary>,
      )
    })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20))
    })
    expect(useProjectStore.getState().saveState).toBe('saved')
    expect(host.textContent).toContain('Inkwell hit a problem')
    expect(host.textContent).toContain('Your work is saved.')
    expect(host.textContent).toContain('A crash report was kept on this computer')
  })

  it('never throw while recording', () => {
    const bad = { get message(): string { throw new Error('nope') } }
    expect(() => recordCrash({ kind: 'error', error: bad })).not.toThrow()
  })
})
