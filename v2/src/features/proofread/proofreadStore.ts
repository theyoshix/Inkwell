import type { Editor } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { create } from 'zustand'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider } from '@/features/ai/providers'
import { editorBridge } from '@/features/editor/editorBridge'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { batchParagraphs, locateQuote, parseIssues, proofreadMessages, type RawIssue } from './proofread'
import { proofIssues, type ProofIssue } from './proofreadExtension'

/** What to proofread. */
export type ProofScope = 'chapter' | 'selection'

/** An issue the model reported whose quote couldn't be found in the text. */
export type UnplacedIssue = Pick<RawIssue, 'quote' | 'replacement' | 'message'>

interface ProofreadState {
  status: 'idle' | 'running' | 'done' | 'error'
  /** Requests finished / planned in the current run. */
  progress: { done: number; total: number }
  /** Issues underlined by the last run. */
  found: number
  /** Issues the model reported that we couldn't place in the text. */
  unplaced: UnplacedIssue[]
  /** Paragraphs edited while Lunaris was reading them; their issues were dropped. */
  skipped: number
  /** Requests whose reply couldn't be read. */
  unreadable: number
  error?: string

  /** Proofread the open chapter, or the paragraphs touched by the selection. */
  run: (scope: ProofScope) => Promise<void>
  /** Stop after the current request; issues found so far stay. */
  stop: () => void
  /** Forget the last run's summary (the underlines stay in the editor). */
  reset: () => void
}

/** A paragraph as sent: its text and where it was. */
interface SentParagraph {
  text: string
  pos: number
}

const LEAF = '￼'
const MAX_KNOWN_WORDS = 200

let abort: AbortController | null = null
let runningEditor: Editor | null = null

const blockText = (node: PMNode) => node.textBetween(0, node.content.size, undefined, LEAF)

/** Non-empty paragraphs (textblocks), optionally only those overlapping [from, to). */
function paragraphsOf(doc: PMNode, range?: { from: number; to: number }): SentParagraph[] {
  const out: SentParagraph[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    const inRange = !range || (pos < range.to && pos + node.nodeSize > range.from)
    const text = blockText(node)
    if (inRange && text.trim()) out.push({ text, pos })
    return false
  })
  return out
}

/** The paragraph's current position: the unchanged block nearest to where it was. */
function findParagraph(doc: PMNode, para: SentParagraph): number | null {
  let best: number | null = null
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    if (blockText(node) === para.text && (best === null || Math.abs(pos - para.pos) < Math.abs(best - para.pos))) best = pos
    return false
  })
  return best
}

/** Codex names, aliases and the project dictionary: never "corrected". */
function knownWords(): string[] {
  const { codex, dictionary = [] } = useProjectStore.getState().project
  const names = Object.values(codex).flatMap((e) => [e.name, ...e.aliases])
  return [...new Set([...names, ...dictionary].filter(Boolean))].slice(0, MAX_KNOWN_WORDS)
}

async function complete(messages: ReturnType<typeof proofreadMessages>, signal: AbortSignal): Promise<string> {
  const provider = createProvider(useAiStore.getState().provider)
  let text = ''
  for await (const chunk of provider.streamChat({ messages, signal, temperature: 0.2, maxTokens: 2048 })) text += chunk
  return text
}

/**
 * Lunaris proofreading runs. Sends paragraphs in batches, then underlines each
 * reported issue where its quote is found. Issues live in the editor (see
 * proofreadExtension); this store holds progress and the run's summary.
 */
export const useProofreadStore = create<ProofreadState>()((set, get) => ({
  status: 'idle',
  progress: { done: 0, total: 0 },
  found: 0,
  unplaced: [],
  skipped: 0,
  unreadable: 0,

  async run(scope) {
    const editor = editorBridge.get()
    if (!editor || get().status === 'running') return
    const { from, to } = editor.state.selection
    const paragraphs = paragraphsOf(editor.state.doc, scope === 'selection' && from !== to ? { from, to } : undefined)
    if (!paragraphs.length) {
      set({ status: 'done', progress: { done: 0, total: 0 }, found: 0, unplaced: [], skipped: 0, unreadable: 0, error: undefined })
      return
    }
    if (scope === 'chapter' || from === to) editor.commands.clearProofIssues()

    const batches = batchParagraphs(paragraphs)
    abort = new AbortController()
    runningEditor = editor
    const setMood = useAvatarStore.getState().setMood
    set({ status: 'running', progress: { done: 0, total: batches.length }, found: 0, unplaced: [], skipped: 0, unreadable: 0, error: undefined })
    setMood('thinking')
    const words = knownWords()

    try {
      for (const batch of batches) {
        const sent = batch.map((i) => paragraphs[i])
        let issues: RawIssue[]
        try {
          const reply = await complete(proofreadMessages(sent.map((p) => p.text), words), abort.signal)
          issues = parseIssues(reply, sent.length)
        } catch (err) {
          if (abort.signal.aborted) break
          if (err instanceof Error && err.message.startsWith("The model's reply")) {
            set((s) => ({ unreadable: s.unreadable + 1, progress: { ...s.progress, done: s.progress.done + 1 } }))
            continue
          }
          throw err
        }
        if (abort.signal.aborted || editor.isDestroyed) break
        place(editor, sent, issues)
        set((s) => ({ progress: { ...s.progress, done: s.progress.done + 1 } }))
      }
      if (editor.isDestroyed || editorBridge.get() !== editor) {
        // The chapter was closed mid-run: its summary no longer applies.
        set({ status: 'idle', found: 0, unplaced: [], skipped: 0, unreadable: 0 })
        return
      }
      set({ status: 'done' })
      setMood(get().found ? 'talking' : 'happy')
    } catch (err) {
      set({ status: 'error', error: `Couldn't reach the model: ${err instanceof Error ? err.message : String(err)}` })
      setMood('concerned')
    } finally {
      abort = null
      runningEditor = null
      setTimeout(() => setMood('idle'), 2500)
    }

    /** Find each issue in the current document and underline it. */
    function place(ed: Editor, sent: SentParagraph[], issues: RawIssue[]) {
      const placed: ProofIssue[] = []
      const unplaced: UnplacedIssue[] = []
      let skipped = 0
      const doc = ed.state.doc
      const existing = proofIssues(ed.state)
      for (const [n, para] of sent.entries()) {
        const mine = issues.filter((i) => i.p === n + 1)
        if (!mine.length) continue
        const pos = findParagraph(doc, para)
        if (pos === null) {
          skipped++
          continue
        }
        const start = pos + 1
        const taken = existing
          .filter((i) => i.from >= start && i.to <= start + para.text.length)
          .map((i) => ({ from: i.from - start, to: i.to - start }))
        for (const issue of mine) {
          const at = locateQuote(para.text, issue.quote, taken)
          if (!at) {
            unplaced.push({ quote: issue.quote, replacement: issue.replacement, message: issue.message })
            continue
          }
          taken.push(at)
          placed.push({
            id: crypto.randomUUID(),
            from: start + at.from,
            to: start + at.to,
            quote: para.text.slice(at.from, at.to),
            replacement: issue.replacement,
            message: issue.message,
            kind: issue.kind,
          })
        }
      }
      if (placed.length) ed.commands.addProofIssues(placed)
      set((s) => ({ found: s.found + placed.length, unplaced: [...s.unplaced, ...unplaced], skipped: s.skipped + skipped }))
    }
  },

  stop() {
    abort?.abort()
  },

  reset() {
    if (get().status !== 'running') set({ status: 'idle', found: 0, unplaced: [], skipped: 0, unreadable: 0, error: undefined })
  },
}))

// The chapter closed or changed: stop reading it and drop the old summary.
editorBridge.subscribe((editor) => {
  if (runningEditor && editor !== runningEditor) abort?.abort()
  if (useProofreadStore.getState().status !== 'running') useProofreadStore.getState().reset()
})
