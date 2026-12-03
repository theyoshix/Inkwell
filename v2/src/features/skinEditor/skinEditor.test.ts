// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { THEMES, usePrefsStore, useThemeStore } from '@/ui'
import { useAskStore } from '@/ui/dialog/ask'
import { chooseSkin, closeSkinEditor, deleteSkin, duplicateSkin, editDraft, openSkinEditor, saveDraft, setDraftFont, setDraftToken, useSkinEditorStore } from './skinEditorStore'

const root = () => document.documentElement
const token = (name: string) => root().style.getPropertyValue(`--${name}`)
const selene = THEMES.find((t) => t.id === 'selene')!

/** Answer the next themed confirm. */
function answer(yes: boolean) {
  const stop = useAskStore.subscribe((s) => {
    const req = s.request
    if (req?.kind !== 'confirm') return
    stop()
    useAskStore.setState({ request: null })
    req.resolve(yes)
  })
}

describe('the skin editor', () => {
  beforeEach(async () => {
    useSkinEditorStore.setState({ draft: null, isNew: false, dirty: false })
    usePrefsStore.getState().set({ customSkins: [], fonts: {} })
    useThemeStore.getState().setTheme('selene')
  })

  it('shows changes across the app as they are made, and drops them on close', async () => {
    openSkinEditor()
    const { draft, isNew } = useSkinEditorStore.getState()
    expect(isNew).toBe(true)
    expect(draft).toMatchObject({ name: 'My Selene', base: 'selene', tokens: {}, fonts: {} })
    setDraftToken('accent', '#e8b86d')
    expect(token('accent')).toBe('#e8b86d')
    expect(root().dataset.skin).toBe('selene')
    expect(useThemeStore.getState().previewing).toBe(true)
    // Unsafe values are refused; the base's value clears the change.
    setDraftToken('bg', 'url(https://example.com/a.png)')
    expect(useSkinEditorStore.getState().draft!.tokens.bg).toBeUndefined()
    setDraftToken('text', selene.tokens.text)
    expect(useSkinEditorStore.getState().draft!.tokens).toEqual({ accent: '#e8b86d' })

    // Unsaved changes: asks, and "keep editing" keeps them.
    answer(false)
    expect(await closeSkinEditor()).toBe(false)
    expect(token('accent')).toBe('#e8b86d')
    answer(true)
    expect(await closeSkinEditor()).toBe(true)
    expect(token('accent')).toBe(selene.tokens.accent)
    expect(useThemeStore.getState()).toMatchObject({ previewing: false, theme: { id: 'selene' } })
    expect(usePrefsStore.getState().customSkins).toEqual([])
  })

  it('saves your skin, chooses it, and edits it in place', async () => {
    openSkinEditor()
    editDraft((d) => ({ ...d, name: 'Ember' }))
    setDraftToken('bubble-radius', '4px')
    setDraftFont('display', 'orbitron')
    setDraftFont('ui', selene.fonts.ui)
    saveDraft()
    const [saved] = usePrefsStore.getState().customSkins
    expect(saved).toMatchObject({ name: 'Ember', base: 'selene', tokens: { 'bubble-radius': '4px' }, fonts: { display: 'orbitron' } })
    expect(usePrefsStore.getState().skin).toBe(saved.id)
    expect(useSkinEditorStore.getState()).toMatchObject({ isNew: false, dirty: false })
    expect(await closeSkinEditor()).toBe(true)
    expect(token('bubble-radius')).toBe('4px')
    expect(root().dataset).toMatchObject({ theme: saved.id, skin: 'selene' })

    // Opening on it edits it (no new skin).
    openSkinEditor()
    setDraftToken('bubble-radius', null)
    saveDraft()
    expect(usePrefsStore.getState().customSkins).toEqual([{ ...saved, tokens: {} }])
    await closeSkinEditor()
  })

  it('copies and deletes skins, going back to the base when the one in use is deleted', async () => {
    await duplicateSkin('parchment')
    const [copy] = usePrefsStore.getState().customSkins
    expect(copy).toMatchObject({ name: 'My Parchment', base: 'parchment' })
    expect(usePrefsStore.getState().skin).toBe(copy.id)
    await duplicateSkin(copy.id)
    expect(usePrefsStore.getState().customSkins.map((s) => s.name)).toEqual(['My Parchment', 'My Parchment copy'])
    await chooseSkin(copy.id)

    answer(false)
    await deleteSkin(copy.id)
    expect(usePrefsStore.getState().customSkins).toHaveLength(2)
    answer(true)
    await deleteSkin(copy.id)
    expect(usePrefsStore.getState().customSkins.map((s) => s.name)).toEqual(['My Parchment copy'])
    expect(usePrefsStore.getState().skin).toBe('parchment')
    expect(useThemeStore.getState().theme.id).toBe('parchment')
  })

  it('closes itself (asking first) before another skin is chosen', async () => {
    openSkinEditor()
    setDraftToken('accent', '#ff00aa')
    openSkinEditor('parchment') // already open: the draft stays
    expect(useSkinEditorStore.getState().draft!.tokens.accent).toBe('#ff00aa')
    answer(true)
    await chooseSkin('midnight')
    expect(useSkinEditorStore.getState().draft).toBeNull()
    expect(useThemeStore.getState().theme.id).toBe('midnight')
  })
})
