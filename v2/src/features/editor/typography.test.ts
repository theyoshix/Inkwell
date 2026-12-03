// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { usePrefsStore } from '@/ui'
import type { TypographyPrefs } from '@/ui/prefs/prefsStore'
import { manuscriptSchema } from './schema'
import { ProseTypography } from './typography'

let editor: Editor | undefined
const saved = usePrefsStore.getState().typography
afterEach(() => {
  editor?.destroy()
  usePrefsStore.setState({ typography: saved })
})

/** Type `text` one character at a time into an empty paragraph, as the keyboard would. */
function typed(text: string, typography: Partial<TypographyPrefs> = {}): string {
  usePrefsStore.setState({ typography: { quotes: true, dashes: true, ellipses: true, symbols: false, ...typography } })
  editor = new Editor({ extensions: [...manuscriptSchema, ProseTypography], content: '<p></p>' })
  const { view } = editor
  for (const ch of text) {
    const { from, to } = view.state.selection
    const handled = view.someProp('handleTextInput', (f) => f(view, from, to, ch, () => view.state.tr.insertText(ch, from, to)))
    if (!handled) view.dispatch(view.state.tr.insertText(ch, from, to))
  }
  return editor.getText()
}

describe('typography as you type', () => {
  it('makes quotes, dashes and ellipses by default, but leaves other symbols alone', () => {
    expect(typed('"Wait--it\'s late..." (c) 1/2 ')).toBe('“Wait—it’s late…” (c) 1/2 ')
  })

  it('follows each switch', () => {
    expect(typed('"Hi" -- ...', { quotes: false })).toBe('"Hi" — …')
    expect(typed('"Hi" -- ...', { dashes: false, ellipses: false })).toBe('“Hi” -- ...')
    expect(typed('(c) a -> b', { symbols: true })).toBe('© a → b')
  })

  it('takes a switch at once, without a new editor', () => {
    typed('', { dashes: false })
    const insert = (ch: string) => {
      const { view } = editor!
      const { from, to } = view.state.selection
      if (!view.someProp('handleTextInput', (f) => f(view, from, to, ch, () => view.state.tr.insertText(ch, from, to)))) view.dispatch(view.state.tr.insertText(ch, from, to))
    }
    insert('-')
    insert('-')
    expect(editor!.getText()).toBe('--')
    usePrefsStore.setState({ typography: { quotes: true, dashes: true, ellipses: true, symbols: false } })
    insert(' ')
    insert('-')
    insert('-')
    expect(editor!.getText()).toBe('-- —')
  })
})
