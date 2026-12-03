// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { afterEach, describe, expect, it } from 'vitest'
import type { CodexEntry } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { manuscriptSchema } from './schema'
import { NameAutocomplete, nameAutocompleteKey } from './nameAutocompleteExtension'

let editor: Editor | null = null
afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('text still being composed (input methods, Windows voice typing)', () => {
  it('gets no name suggestion until it is committed', () => {
    useProjectStore.setState((s) => ({ project: { ...s.project, codex: { e1: { id: 'e1', kind: 'character', name: 'Voss', aliases: [] } as unknown as CodexEntry } } }))
    const type = (composing: boolean) => {
      editor?.destroy()
      editor = new Editor({ extensions: [...manuscriptSchema, NameAutocomplete], content: '<p>Then</p>' })
      const end = editor.state.doc.content.size - 1
      const tr = editor.state.tr.insertText(' Vo', end)
      tr.setSelection(TextSelection.create(tr.doc, end + 3))
      // ProseMirror marks the changes it reads while composing with a `composition` meta.
      editor.view.dispatch(composing ? tr.setMeta('composition', 1) : tr)
      return nameAutocompleteKey.getState(editor.state)
    }
    expect(type(true)).toBeNull()
    // The same text typed (or once committed) gets one.
    expect(type(false)).toMatchObject({ name: 'Voss', rest: 'ss' })
  })
})
