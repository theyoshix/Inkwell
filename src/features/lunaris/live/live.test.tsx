// @vitest-environment happy-dom
import type { VisAnimaElement } from '@vis-anima/player'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePrefsStore } from '@/ui'
import { LUNARIS } from '../companion'
import { CompanionPortrait } from '../LunarisAvatar'
import { failureReason, liveWanted, stageMood, useLiveAvatar } from './liveAvatar'
import { LivePortrait } from './LivePortrait'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('live Lunaris', () => {
  it('is used only when the test is on and the companion wears her look', () => {
    expect(liveWanted(true, 'lunaris')).toBe(true)
    expect(liveWanted(false, 'lunaris')).toBe(false)
    expect(liveWanted(true, 'initial')).toBe(false)
    expect(liveWanted(true, 'none')).toBe(false)
  })

  it('listens while the writer types to her, unless something else is going on', () => {
    expect(stageMood('idle', true)).toBe('listening')
    expect(stageMood('idle', false)).toBe('idle')
    expect(stageMood('thinking', true)).toBe('thinking')
  })

  it("says why the model couldn't load", () => {
    expect(failureReason(new CustomEvent('error', { detail: new Error('Not a .anima file') }))).toBe('Not a .anima file')
    expect(failureReason(new Error('404'))).toBe('404')
  })
})

describe('her portraits', () => {
  let host: HTMLDivElement
  let root: Root
  beforeEach(() => {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    useLiveAvatar.setState({ element: null, status: { kind: 'off' } })
  })
  afterEach(() => {
    act(() => root.unmount())
    host.remove()
    usePrefsStore.getState().set({ liveCompanion: false })
  })

  it('use her drawing until the live model is on screen, then its still at the mood', async () => {
    const portrait = vi.fn(async (mood: string) => `blob:still-${mood}`)
    const element = Object.assign(new EventTarget(), { portrait }) as unknown as VisAnimaElement
    act(() => root.render(<LivePortrait mood="happy" size={28} />))
    expect(host.querySelector('svg.lunaris-head')).not.toBeNull()

    await act(async () => useLiveAvatar.setState({ element, status: { kind: 'ready' } }))
    expect(portrait).toHaveBeenCalledWith('happy', { width: 56, framing: 'face' })
    expect(host.querySelector('img')?.getAttribute('src')).toBe('blob:still-happy')

    // Gone (the companion window closed): back to the drawing, never a stale still.
    await act(async () => useLiveAvatar.setState({ element: null, status: { kind: 'off' } }))
    expect(host.querySelector('img')).toBeNull()
    expect(host.querySelector('svg.lunaris-head')).not.toBeNull()
  })

  it('come from the live model only while the test is on', () => {
    act(() => root.render(<CompanionPortrait companion={LUNARIS} mood="thinking" size={40} live />))
    expect(host.querySelector('.lunaris-head--twitch')).not.toBeNull()
    act(() => usePrefsStore.getState().set({ liveCompanion: true }))
    // Live but not loaded yet: the drawing stands in, without the ear twitch the live model has its own of.
    expect(host.querySelector('svg.lunaris-head')).not.toBeNull()
    expect(host.querySelector('.lunaris-head--twitch')).toBeNull()
  })
})
