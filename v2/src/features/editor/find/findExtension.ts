/**
 * Find & replace inside the open chapter, as a TipTap extension.
 *
 * The plugin keeps the search options, every match (recomputed after each
 * edit, which is cheap) and which match is current. Matches are drawn as
 * decorations (`find-match`, `find-match--current`); the FindBar drives it
 * through the commands below. Matches never span paragraphs.
 */
import { Extension } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

/** What to look for. */
export interface FindOptions {
  query: string
  caseSensitive: boolean
  /** Only match whole words ("lantern" won't match "lanterns"). */
  wholeWord: boolean
}

/** One match, as document positions. */
export interface FindMatch {
  from: number
  to: number
}

/** The plugin's state, readable with `findKey.getState(editor.state)`. */
export interface FindState {
  options: FindOptions
  matches: FindMatch[]
  /** Index into `matches` of the highlighted match, or -1. */
  current: number
  decorations: DecorationSet
}

/** Plugin key, for reading find state from components. */
export const findKey = new PluginKey<FindState>('find')

const EMPTY: FindOptions = { query: '', caseSensitive: false, wholeWord: false }

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The global regular expression for a search, or null for an empty query.
 * Shared with project-wide search so both agree on what matches.
 */
export function findPattern(options: FindOptions): RegExp | null {
  if (!options.query) return null
  const body = escapeRegExp(options.query)
  const pattern = options.wholeWord ? `(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])` : body
  return new RegExp(pattern, options.caseSensitive ? 'gu' : 'giu')
}

/**
 * Every match of `options` in `doc`, in document order. Also used by
 * project-wide search, so match numbers agree with the editor's.
 */
export function findMatches(doc: PMNode, options: FindOptions): FindMatch[] {
  const re = findPattern(options)
  if (!re) return []
  const out: FindMatch[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    // Leaf inline nodes count as one character, keeping offsets aligned with positions.
    const text = node.textBetween(0, node.content.size, undefined, '￼')
    for (const m of text.matchAll(re)) {
      if (m[0].length) out.push({ from: pos + 1 + m.index, to: pos + 1 + m.index + m[0].length })
    }
    return false
  })
  return out
}

function decorate(doc: PMNode, matches: FindMatch[], current: number): DecorationSet {
  return DecorationSet.create(
    doc,
    matches.map((m, i) => Decoration.inline(m.from, m.to, { class: i === current ? 'find-match find-match--current' : 'find-match' })),
  )
}

/** First match at or after `pos` (wrapping to the start), or -1 if none. */
function matchAtOrAfter(matches: FindMatch[], pos: number): number {
  if (!matches.length) return -1
  const i = matches.findIndex((m) => m.from >= pos)
  return i === -1 ? 0 : i
}

function build(doc: PMNode, options: FindOptions, current: number | 'near', near = 0): FindState {
  const matches = findMatches(doc, options)
  const idx = current === 'near' ? matchAtOrAfter(matches, near) : Math.min(current, matches.length - 1)
  return { options, matches, current: idx, decorations: decorate(doc, matches, idx) }
}

/** Plugin messages: new options, a new current index, or "first match at/after this position". */
type FindMeta = { options: FindOptions } | { current: number } | { near: number }

/** Select a match and scroll it into view, without stealing focus from the find bar. */
function selectMatch(tr: Transaction, m: FindMatch | undefined) {
  if (m) tr.setSelection(TextSelection.create(tr.doc, m.from, m.to)).scrollIntoView()
  return tr
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    find: {
      /** Set the search; highlights matches and makes the one nearest the cursor current. */
      setFindOptions: (options: FindOptions) => ReturnType
      /** Move to the next (1) or previous (-1) match, wrapping around, and select it. */
      findStep: (direction: 1 | -1) => ReturnType
      /** Make match number `index` (0-based, document order) current and select it. */
      findSelect: (index: number) => ReturnType
      /** Replace the current match and move to the next one. */
      replaceCurrent: (replacement: string) => ReturnType
      /** Replace every match in one undoable step. */
      replaceAll: (replacement: string) => ReturnType
      /** Remove all highlights. */
      clearFind: () => ReturnType
    }
  }
}

/** The extension. Add it to the editor's `extensions`. */
export const Find = Extension.create({
  name: 'find',

  addCommands() {
    const state = (s: EditorState) => findKey.getState(s)!
    return {
      setFindOptions:
        (options) =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(findKey, { options } satisfies FindMeta))
          return true
        },
      findStep:
        (direction) =>
        ({ state: s, tr, dispatch }) => {
          const { matches, current } = state(s)
          if (!matches.length) return false
          const next = (current + direction + matches.length) % matches.length
          dispatch?.(selectMatch(tr.setMeta(findKey, { current: next } satisfies FindMeta), matches[next]))
          return true
        },
      findSelect:
        (index) =>
        ({ state: s, tr, dispatch }) => {
          const { matches } = state(s)
          if (!matches[index]) return false
          dispatch?.(selectMatch(tr.setMeta(findKey, { current: index } satisfies FindMeta), matches[index]))
          return true
        },
      replaceCurrent:
        (replacement) =>
        ({ state: s, tr, dispatch }) => {
          const { matches, current } = state(s)
          const m = matches[current]
          if (!m) return false
          if (dispatch) {
            tr.insertText(replacement, m.from, m.to)
            // Continue after the inserted text, so a replacement that contains the
            // query ("cat" -> "cats") isn't matched again.
            tr.setMeta(findKey, { near: m.from + replacement.length } satisfies FindMeta)
            dispatch(tr)
          }
          return true
        },
      replaceAll:
        (replacement) =>
        ({ state: s, tr, dispatch }) => {
          const { matches } = state(s)
          if (!matches.length) return false
          if (dispatch) {
            // Back to front so earlier positions stay valid.
            for (const m of [...matches].reverse()) tr.insertText(replacement, m.from, m.to)
            dispatch(tr)
          }
          return true
        },
      clearFind:
        () =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(findKey, { options: EMPTY } satisfies FindMeta))
          return true
        },
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<FindState>({
        key: findKey,
        state: {
          init: () => ({ options: EMPTY, matches: [], current: -1, decorations: DecorationSet.empty }),
          apply(tr, old, _oldState, newState) {
            const meta = tr.getMeta(findKey) as FindMeta | undefined
            if (meta && 'options' in meta) return build(newState.doc, meta.options, 'near', newState.selection.from)
            if (!old.options.query) return old
            if (meta && 'near' in meta) return build(newState.doc, old.options, 'near', meta.near)
            if (meta && 'current' in meta) {
              if (!tr.docChanged) return { ...old, current: meta.current, decorations: decorate(newState.doc, old.matches, meta.current) }
              return build(newState.doc, old.options, meta.current)
            }
            if (tr.docChanged) return build(newState.doc, old.options, 'near', newState.selection.from)
            return old
          },
        },
        props: {
          decorations: (s) => findKey.getState(s)?.decorations,
        },
      }),
    ]
  },
})
