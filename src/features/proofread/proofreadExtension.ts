/**
 * TipTap extension holding Lunaris's proofreading issues as underlines.
 *
 * Issues are inline decorations, mapped through every edit so they follow the
 * text. The same marks carry edits the companion proposed in the chat
 * (`source: 'chat'`, see features/ai/edits.ts), shown in their own style. An issue disappears by itself as soon as its text no longer reads
 * exactly as quoted (the writer fixed it some other way). Hovering one shows
 * the explanation in the themed tooltip (`data-tip`).
 */
import { Extension } from '@tiptap/react'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { ProofKind } from './proofread'

/** An issue placed in the document. */
export interface ProofIssue {
  id: string
  from: number
  to: number
  /** The text the issue covers, as it was when placed. */
  quote: string
  replacement: string | null
  message: string
  kind: ProofKind
  /** Where it came from: a proofreading run (the default) or an edit proposed in the chat. */
  source?: 'proofread' | 'chat'
}

type IssueSpec = Omit<ProofIssue, 'from' | 'to'>

/** Plugin key, for reading issues from outside the editor. */
export const proofreadKey = new PluginKey<DecorationSet>('proofread')

type ProofMeta = { add: ProofIssue[] } | { remove: string } | { clear: true }

const tipFor = (i: Pick<ProofIssue, 'message' | 'replacement'>) =>
  i.replacement !== null ? `${i.message} → “${i.replacement || '(delete)'}”` : i.message

function decoration(issue: ProofIssue) {
  const { from, to, ...spec } = issue
  return Decoration.inline(
    from,
    to,
    { class: issue.source === 'chat' ? 'proof-issue proof-issue--chat' : `proof-issue proof-issue--${issue.kind}`, 'data-tip': tipFor(issue) },
    spec satisfies IssueSpec,
  )
}

/** All issues in the editor, in document order. */
export function proofIssues(state: EditorState): ProofIssue[] {
  const set = proofreadKey.getState(state)
  if (!set) return []
  return set
    .find()
    .map((d) => ({ ...(d.spec as IssueSpec), from: d.from, to: d.to }))
    .sort((a, b) => a.from - b.from)
}

/** The issue under document position `pos`, if any. */
export function proofIssueAt(state: EditorState, pos: number): ProofIssue | null {
  return proofIssues(state).find((i) => pos >= i.from && pos <= i.to) ?? null
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    proofread: {
      /** Underline these issues (on top of any already shown, minus overlaps). */
      addProofIssues: (issues: ProofIssue[]) => ReturnType
      /** Apply an issue's replacement as one undoable step and remove it. */
      acceptProofIssue: (id: string) => ReturnType
      /** Apply several issues' replacements together, as one undoable step. */
      acceptProofIssues: (ids: string[]) => ReturnType
      /** Remove an issue without changing the text. */
      dismissProofIssue: (id: string) => ReturnType
      /** Remove every issue. */
      clearProofIssues: () => ReturnType
    }
  }
}

/** The extension. Add it to the editor's `extensions`. */
export const Proofread = Extension.create({
  name: 'proofread',

  addCommands() {
    return {
      addProofIssues:
        (issues) =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(proofreadKey, { add: issues } satisfies ProofMeta))
          return true
        },
      acceptProofIssue:
        (id) =>
        ({ state, tr, dispatch }) => {
          const issue = proofIssues(state).find((i) => i.id === id)
          if (!issue || issue.replacement === null) return false
          if (dispatch) {
            tr.insertText(issue.replacement, issue.from, issue.to)
            tr.setMeta(proofreadKey, { remove: id } satisfies ProofMeta)
            dispatch(tr)
          }
          return true
        },
      acceptProofIssues:
        (ids) =>
        ({ state, tr, dispatch }) => {
          const wanted = new Set(ids)
          // Last first, so earlier positions stay valid as later text changes length.
          const issues = proofIssues(state).filter((i) => wanted.has(i.id) && i.replacement !== null).reverse()
          if (!issues.length) return false
          if (dispatch) {
            // Each mark drops itself once its text no longer reads as quoted (see apply below).
            for (const i of issues) tr.insertText(i.replacement ?? '', i.from, i.to)
            dispatch(tr)
          }
          return true
        },
      dismissProofIssue:
        (id) =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(proofreadKey, { remove: id } satisfies ProofMeta))
          return true
        },
      clearProofIssues:
        () =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(proofreadKey, { clear: true } satisfies ProofMeta))
          return true
        },
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: proofreadKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            let set = old
            if (tr.docChanged) {
              set = set.map(tr.mapping, tr.doc)
              // Drop issues whose text was edited: they no longer describe what's there.
              const stale = set.find().filter((d) => d.from === d.to || tr.doc.textBetween(d.from, d.to, undefined, '￼') !== (d.spec as IssueSpec).quote)
              if (stale.length) set = set.remove(stale)
            }
            const meta = tr.getMeta(proofreadKey) as ProofMeta | undefined
            if (!meta) return set
            if ('clear' in meta) return DecorationSet.empty
            if ('remove' in meta) return set.remove(set.find(undefined, undefined, (spec) => (spec as IssueSpec).id === meta.remove))
            const fresh = meta.add.filter((i) => !set.find(i.from, i.to).some((d) => i.from < d.to && i.to > d.from))
            return set.add(tr.doc, fresh.map(decoration))
          },
        },
        props: {
          decorations: (state) => proofreadKey.getState(state),
        },
      }),
    ]
  },
})
