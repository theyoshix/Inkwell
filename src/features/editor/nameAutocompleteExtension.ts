/**
 * TipTap extension: codex names completed as you type. While a word you're
 * typing could be the start of a name ("Vo" for "Voss"), the rest shows as
 * faint text after the cursor; Tab accepts it, Escape dismisses it, and any
 * other key just keeps writing. Tab does nothing special without a
 * suggestion. Off with the preference `nameAutocomplete`.
 *
 * Nothing is suggested while text is still being composed (an input method,
 * or Windows voice typing with Win+H): a widget at the cursor would split
 * the text that isn't committed yet.
 */
import { Extension } from '@tiptap/react'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { CodexEntry, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { usePrefsStore } from '@/ui'
import { completableNames, completionFor, type Completion } from './nameCompletion'

/** The suggestion showing, and where: the cursor position it continues from. */
interface Suggestion extends Completion {
  pos: number
}

/** Plugin key; a transaction with this meta set to null dismisses the suggestion. */
export const nameAutocompleteKey = new PluginKey<Suggestion | null>('nameAutocomplete')

/** How far back from the cursor to look (enough for "Captain Hollowmere-Ash"). */
const LOOK_BACK = 40

// The names worth completing, per version of the codex.
let cached: { codex: Record<Id, CodexEntry>; names: string[] } | null = null
function names(): string[] {
  const codex = useProjectStore.getState().project.codex
  if (cached?.codex !== codex) cached = { codex, names: completableNames(Object.values(codex).flatMap((e) => [e.name, ...e.aliases])) }
  return cached.names
}

/** What to suggest after this transaction: only right after typing, at the end of a word. */
function suggest(tr: Transaction, state: EditorState): Suggestion | null {
  if (!usePrefsStore.getState().nameAutocomplete) return null
  const { selection } = state
  if (!selection.empty || !tr.docChanged) return null
  // ProseMirror marks changes made while composing.
  if (tr.getMeta('composition') !== undefined) return null
  const $pos = selection.$from
  if (!$pos.parent.isTextblock) return null
  // Not in the middle of a word: the next character must not be a letter.
  const after = $pos.parent.textBetween($pos.parentOffset, Math.min($pos.parent.content.size, $pos.parentOffset + 1), undefined, '￼')
  if (/[\p{L}\p{N}]/u.test(after)) return null
  const before = $pos.parent.textBetween(Math.max(0, $pos.parentOffset - LOOK_BACK), $pos.parentOffset, undefined, '￼')
  const found = completionFor(before, names())
  return found ? { ...found, pos: selection.from } : null
}

/** Codex names completed as you type (see the file comment). */
export const NameAutocomplete = Extension.create({
  name: 'nameAutocomplete',
  addProseMirrorPlugins() {
    return [
      new Plugin<Suggestion | null>({
        key: nameAutocompleteKey,
        state: {
          init: () => null,
          apply(tr, old, _prev, state) {
            const meta = tr.getMeta(nameAutocompleteKey)
            if (meta !== undefined) return meta
            if (tr.docChanged) return suggest(tr, state)
            // The cursor moved without typing: let it go.
            return old && state.selection.empty && state.selection.from === old.pos ? old : null
          },
        },
        props: {
          decorations(state) {
            const s = nameAutocompleteKey.getState(state)
            if (!s) return null
            const ghost = () => {
              const span = document.createElement('span')
              span.className = 'name-ghost'
              span.textContent = s.rest
              span.setAttribute('aria-hidden', 'true')
              return span
            }
            return DecorationSet.create(state.doc, [Decoration.widget(s.pos, ghost, { side: 1, key: `ghost-${s.name}` })])
          },
          handleKeyDown(view, event) {
            const s = nameAutocompleteKey.getState(view.state)
            if (!s) return false
            if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
              event.preventDefault()
              view.dispatch(view.state.tr.insertText(s.rest, s.pos).setMeta(nameAutocompleteKey, null))
              return true
            }
            if (event.key === 'Escape') {
              view.dispatch(view.state.tr.setMeta(nameAutocompleteKey, null))
              return true
            }
            return false
          },
        },
      }),
    ]
  },
})
