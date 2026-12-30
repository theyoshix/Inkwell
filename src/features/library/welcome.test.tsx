// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useUpdateStore } from '@/features/updates/updateStore'
import { THEMES, usePrefsStore } from '@/ui'
import { hideLibrary, replayFirstRun, useLibraryStore } from './libraryStore'
import { WelcomeScreen } from './WelcomeScreen'

vi.mock('@/features/ai/setup/ModelSetup', () => ({ SetupHelp: () => <div>Model servers on this computer</div> }))
vi.mock('./libraryStore', async (original) => ({ ...(await original<typeof import('./libraryStore')>()), refreshLibrary: async () => {} }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const recent = { location: 'C:/Books/Ember', kind: 'project' as const, encrypted: false, title: 'Ember', words: 1200, chapters: 3, lastOpened: new Date().toISOString(), chapterTitle: 'Ashfall' }
const button = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(label))

describe('the welcome screen', () => {
  let host: HTMLDivElement
  let root: Root
  beforeEach(() => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    useCompanionStore.setState({ activeId: 'lunaris' })
    useUpdateStore.setState({ status: { kind: 'idle' }, laterFor: null, detailsOpen: false })
    useLibraryStore.setState({ showing: true, recents: [], missing: [], found: [], welcomed: false, touring: false })
  })
  afterEach(() => {
    act(() => root.unmount())
    host.remove()
  })

  it('walks a first-time writer through a look, a model and a first story, and can be skipped', () => {
    act(() => root.render(<WelcomeScreen />))
    expect(host.querySelector('.welcome-host')).not.toBeNull()
    expect(host.textContent).toContain("Hi! I'm Lunaris.")
    const names = () => [...host.querySelectorAll('.skin-name')].map((n) => n.textContent)
    expect(names()).toEqual(['Selene', 'Solaris', 'Midnight', 'Parchment'])
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="8 more themes"]')!.click())
    expect(names()).toHaveLength(THEMES.length)
    expect(names()[4]).toBe('High contrast')
    expect(host.querySelector('.welcome--wide')).not.toBeNull()
    act(() => host.querySelector<HTMLButtonElement>('[aria-label="Fewer themes"]')!.click())
    expect(names()).toHaveLength(4)
    act(() => button('Show names beside the icons')!.click())
    expect(usePrefsStore.getState().railLabels).toBe(false)
    act(() => button('Next')!.click())
    expect(host.textContent).toContain('Model servers on this computer')
    act(() => button('Next')!.click())
    expect(button('A new story')).toBeTruthy()
    expect(button('Skip setup')).toBeUndefined()
    act(() => button('Back')!.click())
    act(() => button('Skip setup')!.click())
    expect(useLibraryStore.getState().welcomed).toBe(true)
    expect(host.querySelector('.first-run')).toBeNull()
  })

  it('walks through the steps again from Help → Welcome tour, even with projects', () => {
    useLibraryStore.setState({ welcomed: true, recents: [recent] })
    act(() => root.render(<WelcomeScreen />))
    expect(host.querySelector('.first-run')).toBeNull()
    act(() => replayFirstRun())
    expect(host.textContent).toContain("Hi! I'm Lunaris.")
    act(() => button('Skip setup')!.click())
    expect(host.querySelector('.welcome-continue')).not.toBeNull()
    act(() => replayFirstRun())
    act(() => hideLibrary())
    expect(useLibraryStore.getState().touring).toBe(false)
  })

  it("shows Inkwell's title art, her socks on or off by chance, and a click changes it", () => {
    const chance = vi.spyOn(Math, 'random').mockReturnValue(0.2)
    act(() => root.render(<WelcomeScreen key="off" />))
    expect(host.querySelector('.title-art')!.classList.contains('title-art--bare')).toBe(true)
    expect(host.querySelectorAll('.title-art img')).toHaveLength(1)
    chance.mockReturnValue(0.8)
    act(() => root.render(<WelcomeScreen key="on" />))
    chance.mockRestore()
    const art = host.querySelector<HTMLElement>('.title-art')!
    expect(art.querySelectorAll('img')).toHaveLength(1)
    act(() => art.click())
    expect(art.querySelectorAll('img')).toHaveLength(2)
    expect(art.classList.contains('title-art--bare')).toBe(true)
    act(() => art.click())
    expect(art.classList.contains('title-art--bare')).toBe(false)
  })

  it('greets a returning writer with where they left off, and the project to continue', () => {
    useLibraryStore.setState({ welcomed: true, recents: [recent] })
    act(() => root.render(<WelcomeScreen />))
    expect(host.querySelector('.welcome-bubble')?.textContent).toContain('“Ember” is right where you left it, in “Ashfall”.')
    expect(host.querySelector('.welcome-continue')?.textContent).toContain('Continue')
    expect(host.querySelector('.welcome-continue')?.textContent).toContain('in “Ashfall”')
  })

  it('offers a new version in her bubble', () => {
    useLibraryStore.setState({ welcomed: true, recents: [recent] })
    const update = { version: '2.1.0', currentVersion: '2.0.0', notes: '', install: async () => {} }
    useUpdateStore.setState({ status: { kind: 'available', update } })
    act(() => root.render(<WelcomeScreen />))
    expect(host.querySelector('.welcome-bubble')?.textContent).toContain('Inkwell 2.1.0 is ready!')
    expect(button('Install and restart')).toBeTruthy()
    act(() => button('Later')!.click())
    expect(host.querySelector('.welcome-bubble')?.textContent).toContain('right where you left it')
  })

  it('has no figure for a companion without a character, and speaks plainly', () => {
    useCompanionStore.setState({ activeId: 'minimal' })
    useLibraryStore.setState({ welcomed: true, recents: [recent] })
    act(() => root.render(<WelcomeScreen />))
    expect(host.querySelector('.welcome-host')).toBeNull()
    expect(host.querySelector('.welcome-bubble')?.textContent).toBe('Welcome back. “Ember” is right where you left it, in “Ashfall”.')
  })
})
