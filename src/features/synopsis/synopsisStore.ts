import { create } from 'zustand'
import type { Id, Project, SynopsisKind } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { replyReserve } from '@/features/ai/context/window'
import { createProvider, modelErrorText, type ChatMessage } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { cleanReply, draftMessages, gapPieces, pieceGoal, tightenMessages, tightenPieces } from './askSynopsis'
import { fillGaps, gatherSynopsis, setSynopsis, type Gap } from './synopsis'

/** A new version of one length, waiting for the writer to keep it. */
export interface Proposal {
  from: 'gathered' | 'companion'
  text: string
}

interface SynopsisState {
  open: boolean
  /** The length being looked at. */
  kind: SynopsisKind
  /** The book the drafts and proposals below are for. */
  bookId: Id | null
  /** Texts for gaps, typed or drafted, not kept yet; by the gap's key. */
  drafts: Record<string, string>
  proposals: Partial<Record<SynopsisKind, Proposal>>
  /** What the companion is doing, in words; null when nothing. */
  busy: string | null
  error: string

  show: () => void
  close: () => void
  setKind: (kind: SynopsisKind) => void
  /** Gather a length from the chapters: straight in when it's empty, else offered beside what's there. */
  gather: (kind: SynopsisKind) => void
  setDraft: (key: string, text: string) => void
  /** Write drafts into the book, as one undo step. */
  keepDrafts: (gaps: Gap[]) => void
  setProposal: (kind: SynopsisKind, proposal: Proposal | null) => void
  /** Put a proposal in place of the text. */
  keepProposal: (kind: SynopsisKind) => void
  /** Have the companion read each gap's prose and draft its text. Ones with a draft, or nothing written, are skipped. */
  draftGaps: (gaps: Gap[]) => Promise<void>
  /** Have the companion bring a length's text to its length. */
  tighten: (kind: SynopsisKind) => Promise<void>
  stop: () => void
}

let abort: AbortController | null = null

const project = () => useProjectStore.getState().project
const change = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().change(fn, { label })
const without = <T>(from: Record<string, T>, keys: string[]) => Object.fromEntries(Object.entries(from).filter(([k]) => !keys.includes(k)))

async function complete(messages: ChatMessage[], signal: AbortSignal, maxTokens: number): Promise<string> {
  let text = ''
  for await (const chunk of createProvider(useAiStore.getState().provider).streamChat({ messages, signal, temperature: 0.4, maxTokens })) text += chunk
  const clean = cleanReply(text)
  if (!clean && !signal.aborted) throw new EmptyReply()
  return clean
}

/** The model answered with nothing usable. */
class EmptyReply extends Error {}

/** The synopsis window: its drafts and proposals, and the companion's work on them. Closing it stops that work but keeps what's there until another book is opened. */
export const useSynopsisStore = create<SynopsisState>()((set, get) => {
  /** Run the companion's work, with its progress, errors and mood. */
  const run = async (work: (signal: AbortSignal) => Promise<void>) => {
    if (get().busy !== null) return
    const mine = new AbortController()
    abort = mine
    const setMood = useAvatarStore.getState().setMood
    set({ busy: '', error: '' })
    setMood('thinking')
    try {
      await work(mine.signal)
      setMood(mine.signal.aborted ? 'idle' : 'happy')
    } catch (err) {
      if (mine.signal.aborted) setMood('idle')
      else {
        set({ error: err instanceof EmptyReply ? "The model's reply came back empty. Try again." : modelErrorText(err) })
        setMood('concerned')
      }
    } finally {
      if (abort === mine) abort = null
      set({ busy: null })
      setTimeout(() => setMood('idle'), 2000)
    }
  }
  const window = () => useAiStore.getState().contextWindow.tokens

  return {
    open: false,
    kind: 'page',
    bookId: null,
    drafts: {},
    proposals: {},
    busy: null,
    error: '',

    show() {
      const id = project().id
      set({ open: true, error: '', ...(get().bookId === id ? {} : { bookId: id, drafts: {}, proposals: {} }) })
    },
    close() {
      abort?.abort()
      set({ open: false })
    },
    setKind: (kind) => set({ kind, error: '' }),
    gather(kind) {
      const text = gatherSynopsis(project(), kind)
      if (!text) return
      if (project().synopses?.[kind]?.trim()) get().setProposal(kind, { from: 'gathered', text })
      else change((p) => setSynopsis(p, kind, text), 'gather a synopsis')
    },
    setDraft: (key, text) => set((s) => ({ drafts: { ...s.drafts, [key]: text } })),
    keepDrafts(gaps) {
      const { drafts } = get()
      const filled = gaps.flatMap((gap) => (drafts[gap.key]?.trim() ? [{ gap, text: drafts[gap.key] }] : []))
      if (!filled.length) return
      change((p) => fillGaps(p, filled), filled.length === 1 ? 'keep a summary' : 'keep summaries')
      set({ drafts: without(drafts, filled.map((f) => f.gap.key)) })
    },
    setProposal: (kind, proposal) => set((s) => ({ proposals: { ...s.proposals, [kind]: proposal ?? undefined } })),
    keepProposal(kind) {
      const text = get().proposals[kind]?.text
      if (text === undefined) return
      change((p) => setSynopsis(p, kind, text), 'replace a synopsis')
      get().setProposal(kind, null)
    },

    draftGaps: (gaps) =>
      run(async (signal) => {
        const todo = gaps.filter((g) => g.text && !get().drafts[g.key]?.trim())
        for (const [i, gap] of todo.entries()) {
          set({ busy: todo.length > 1 ? `Reading ${gap.label} (${i + 1} of ${todo.length})…` : `Reading ${gap.label}…` })
          const pieces = gapPieces(gap, window())
          let soFar = ''
          for (const [n, piece] of pieces.entries()) {
            soFar = await complete(draftMessages(gap, piece, { n: n + 1, of: pieces.length, soFar }, project().houseStyle), signal, 1024)
            if (signal.aborted) return
          }
          // Something typed there meanwhile wins.
          if (!get().drafts[gap.key]?.trim()) get().setDraft(gap.key, soFar)
        }
      }),

    tighten: (kind) =>
      run(async (signal) => {
        const book = project()
        const text = book.synopses?.[kind]?.trim()
        if (!text) return
        const pieces = tightenPieces(text, window())
        const out: string[] = []
        for (const [n, piece] of pieces.entries()) {
          set({ busy: pieces.length > 1 ? `Tightening part ${n + 1} of ${pieces.length}…` : 'Tightening…' })
          out.push(await complete(tightenMessages(kind, book.title, piece, pieceGoal(kind, piece, text), { n: n + 1, of: pieces.length }, book.houseStyle), signal, Math.max(1024, replyReserve(window()))))
          if (signal.aborted) return
        }
        get().setProposal(kind, { from: 'companion', text: out.join('\n\n') })
      }),

    stop: () => abort?.abort(),
  }
})
