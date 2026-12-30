/**
 * TipTap extension holding Lunaris's proofreading issues as underlines.
 *
 * Issues are inline decorations, mapped through every edit so they follow the
 * text. The same marks carry edits the companion proposed in the chat
 * (`source: 'chat'`, see features/ai/edits.ts), drawn as the change itself:
 * words to go struck out, new ones in place, and buttons to accept it or not.
 * An issue disappears by itself as soon as its text no longer reads
 * exactly as quoted (the writer fixed it some other way). Hovering one shows
 * the explanation in the themed tooltip (`data-tip`).
 */
import { Extension } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { tokens, wordDiff } from '@/features/ai/edits'
import { draftParagraphs } from '@/features/sceneDraft/placeDraft'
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
  /** New prose to go in at `from` (which is `to`), between two paragraphs. */
  add?: true
}

type IssueSpec = Omit<ProofIssue, 'from' | 'to'>

/** The marks with their changes drawn, for each set of marks. */
const drawn = new WeakMap<DecorationSet, DecorationSet>()

/** Plugin key, for reading issues from outside the editor. */
export const proofreadKey = new PluginKey<DecorationSet>('proofread')

type ProofMeta = { add: ProofIssue[] } | { remove: string[] } | { clear: true }

const tipFor = (i: Pick<ProofIssue, 'message' | 'replacement'>) =>
  i.replacement !== null ? `${i.message} → “${i.replacement || '(delete)'}”` : i.message

/** Told when the writer decides on a change with its buttons in the text. */
export const onDecided = new Set<(id: string, outcome: 'accepted' | 'dismissed') => void>()

/** The two buttons beside a change. */
function drawTools(view: EditorView, id: string): HTMLElement {
  const el = document.createElement('span')
  el.className = 'proof-change-tools'
  el.contentEditable = 'false'
  const button = (label: string, tip: string, outcome: 'accepted' | 'dismissed') => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label })
    b.setAttribute('aria-label', tip)
    b.dataset.tip = tip
    // Keep the caret where it is until something happens.
    b.addEventListener('mousedown', (e) => e.preventDefault())
    b.addEventListener('click', () => {
      const issue = proofIssues(view.state).find((i) => i.id === id)
      if (!issue) return
      const { tr } = view.state
      if (outcome === 'accepted') accept(tr, [issue])
      view.dispatch(tr.setMeta(proofreadKey, { remove: [id] } satisfies ProofMeta))
      view.focus()
      for (const told of onDecided) told(id, outcome)
    })
    el.append(b)
  }
  button('✓', 'Accept (Ctrl+Z takes it back)', 'accepted')
  button('✕', 'Leave it as it was', 'dismissed')
  return el
}

/** Words that would go in, as a change draws them. */
function drawInsert(text: string): HTMLElement {
  const el = document.createElement('ins')
  el.className = 'proof-ins'
  el.contentEditable = 'false'
  text.split(/\n+/).forEach((line, i) => {
    if (i) el.append(document.createElement('br'))
    el.append(line)
  })
  return el
}

/** New prose, drawn as the paragraphs it would be. */
function drawAddition(view: EditorView, { id, replacement }: ProofIssue): HTMLElement {
  const el = document.createElement('div')
  el.className = 'proof-add'
  el.contentEditable = 'false'
  el.dataset.change = id
  for (const p of draftParagraphs(replacement ?? '')) {
    const line = document.createElement('p')
    for (const run of p.content ?? []) line.append(run.marks?.length ? Object.assign(document.createElement('em'), { textContent: run.text }) : (run.text ?? ''))
    el.append(line)
  }
  el.append(drawTools(view, id))
  return el
}

/** A change from the chat as it's shown: what goes, what comes in its place, and its buttons. */
function drawnChange(issue: ProofIssue): Decoration[] {
  const { id, from, to, quote, replacement } = issue
  const widget = (at: number, key: string, draw: (view: EditorView) => HTMLElement, side: number) => Decoration.widget(at, draw, { key: `${id}:${key}`, side, ignoreSelection: true, stopEvent: () => true })
  if (issue.add || replacement === null) return []
  const words = tokens(quote)
  const out: Decoration[] = []
  let at = from
  let n = 0
  for (const [i, part] of wordDiff(quote, replacement).entries()) {
    if (part.kind === 'add') {
      out.push(widget(at, `${i}:${part.text}`, () => drawInsert(part.text), 1))
      continue
    }
    // Measured in the words that are there: the new ones may be spaced differently.
    const length = words.slice(n, (n += tokens(part.text).length)).join('').length
    if (part.kind === 'del') out.push(Decoration.inline(at, at + length, { class: 'proof-del' }))
    at += length
  }
  out.push(widget(to, 'tools', (view) => drawTools(view, id), 2))
  return out
}

const isBlank = (node: PMNode) => node.isTextblock && !node.childCount

/** Put changes into the text; the marks go, as their words no longer read as quoted. */
function accept(tr: Transaction, issues: ProofIssue[]) {
  const { schema } = tr.doc.type
  // Last first, so earlier positions stay valid as later text changes length.
  for (const { from, to, replacement, add } of [...issues].sort((a, b) => b.from - a.from)) {
    const text = replacement ?? ''
    if (add) {
      // In place of the blank lines a chapter ends with, if that's where it goes.
      let end = from
      for (let node = tr.doc.resolve(end).nodeAfter; node && isBlank(node); node = tr.doc.resolve(end).nodeAfter) end += node.nodeSize
      const nodes = draftParagraphs(text).map((p) => schema.nodeFromJSON(p))
      if (!nodes.length) continue
      tr.replaceWith(from, end === tr.doc.content.size ? end : from, nodes)
      const size = nodes.reduce((n, node) => n + node.nodeSize, 0)
      tr.setSelection(TextSelection.near(tr.doc.resolve(from + size), -1))
      continue
    }
    const $from = tr.doc.resolve(from)
    if (!text && $from.parentOffset === 0 && to === $from.end() && $from.depth === 1 && tr.doc.childCount > 1) {
      // The whole paragraph goes, rather than leaving an empty one.
      tr.delete($from.before(), $from.after())
      continue
    }
    const [first, ...more] = text.split(/\n+/)
    if (first) tr.insertText(first, from, to)
    else tr.delete(from, to)
    let at = from + first.length
    for (const line of more) {
      tr.split(at)
      at += 2
      tr.insertText(line, at)
      at += line.length
    }
  }
  tr.setMeta(proofreadKey, { remove: issues.map((i) => i.id) } satisfies ProofMeta)
}

function decoration(issue: ProofIssue) {
  const { from, to, ...spec } = issue
  if (issue.add) return Decoration.widget(from, (view) => drawAddition(view, issue), { ...spec, key: issue.id, side: 1, ignoreSelection: true, stopEvent: () => true })
  return Decoration.inline(
    from,
    to,
    { class: issue.source === 'chat' ? 'proof-issue proof-issue--chat' : `proof-issue proof-issue--${issue.kind}`, 'data-tip': issue.source === 'chat' ? issue.message : tipFor(issue) },
    spec satisfies IssueSpec,
  )
}

/** All issues in the editor, in document order. */
export function proofIssues(state: EditorState): ProofIssue[] {
  return issuesIn(proofreadKey.getState(state) ?? DecorationSet.empty)
}

function issuesIn(set: DecorationSet): ProofIssue[] {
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
        ({ commands }) =>
          commands.acceptProofIssues([id]),
      acceptProofIssues:
        (ids) =>
        ({ state, tr, dispatch }) => {
          const wanted = new Set(ids)
          const issues = proofIssues(state).filter((i) => wanted.has(i.id) && i.replacement !== null)
          if (!issues.length) return false
          if (dispatch) {
            accept(tr, issues)
            dispatch(tr)
          }
          return true
        },
      dismissProofIssue:
        (id) =>
        ({ tr, dispatch }) => {
          dispatch?.(tr.setMeta(proofreadKey, { remove: [id] } satisfies ProofMeta))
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
              const stale = set.find().filter((d) => !(d.spec as IssueSpec).add && (d.from === d.to || tr.doc.textBetween(d.from, d.to, undefined, '￼') !== (d.spec as IssueSpec).quote))
              if (stale.length) set = set.remove(stale)
            }
            const meta = tr.getMeta(proofreadKey) as ProofMeta | undefined
            if (!meta) return set
            if ('clear' in meta) return DecorationSet.empty
            if ('remove' in meta) return set.remove(set.find(undefined, undefined, (spec) => meta.remove.includes((spec as IssueSpec).id)))
            const fresh = meta.add.filter((i) => !set.find(i.from, i.to).some((d) => i.from < d.to && i.to > d.from))
            return set.add(tr.doc, fresh.map(decoration))
          },
        },
        props: {
          decorations(state) {
            const set = proofreadKey.getState(state) ?? DecorationSet.empty
            const known = drawn.get(set)
            if (known) return known
            const all = set.add(state.doc, issuesIn(set).filter((i) => i.source === 'chat').flatMap(drawnChange))
            drawn.set(set, all)
            return all
          },
        },
      }),
    ]
  },
})
