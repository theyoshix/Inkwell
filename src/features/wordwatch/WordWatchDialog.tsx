import { useEffect, useMemo, useRef, useState } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Dialog, Switch, usePrefsStore } from '@/ui'
import { parseWatchSuggestions, watchMessages, type WatchSuggestion } from './suggestWatch'
import { addWatchWords, changeWatchList, removeWatchWord } from './watchList'
import { blocksOf, bookWords, codexWords, tallyHits, WATCH_KINDS, watchBlocks, type BookWord, type WatchKind } from './wordWatch'
import { useWordWatchStore } from './wordWatchStore'
import './wordwatch.css'

/** Word watch: turn it on, choose what it marks, and build the book's watch list. */
export function WordWatchDialog() {
  const open = useWordWatchStore((s) => s.open)
  return open ? <WordWatch /> : null
}

const KIND_SHORT: Record<WatchKind, string> = { style: 'House style', list: 'On your list', adverb: 'Adverb', overused: 'Used a lot', opening: 'Opening' }

function WordWatch() {
  const close = useWordWatchStore((s) => s.close)
  const project = useProjectStore((s) => s.project)
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  const on = usePrefsStore((s) => s.wordWatch)
  const off = usePrefsStore((s) => s.wordWatchOff)
  const rhythm = usePrefsStore((s) => s.sentenceRhythm)
  const companion = useCompanionStore((s) => s.active())
  const list = project.watchWords ?? []
  const [entry, setEntry] = useState('')
  const [suggestions, setSuggestions] = useState<WatchSuggestion[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const chapter = chapterId ? project.chapters[chapterId] : undefined
  const inChapter = useMemo(
    () => (chapter ? tallyHits(watchBlocks(blocksOf(chapter.content), { list: project.watchWords ?? [], prefer: project.houseStyle?.prefer, off: off as WatchKind[], names: codexWords(project.codex) })).slice(0, 12) : []),
    [chapter, project.watchWords, project.houseStyle, project.codex, off],
  )
  const book = useMemo(() => bookWords(project, 40), [project])
  const unlisted = (words: BookWord[]) => words.filter((w) => !list.includes(w.word)).slice(0, 8)

  const add = (entries: string[]) => changeWatchList((p) => addWatchWords(p, entries), entries.length === 1 ? 'watch a word' : 'watch words')
  const addTyped = () => {
    if (!entry.trim()) return
    add([entry])
    setEntry('')
  }
  const toggleKind = (kind: WatchKind) => {
    const now = usePrefsStore.getState().wordWatchOff
    usePrefsStore.getState().set({ wordWatchOff: now.includes(kind) ? now.filter((k) => k !== kind) : [...now, kind] })
  }

  const suggest = async () => {
    if (busy) return
    setBusy(true)
    setStatus('')
    abort.current = new AbortController()
    const setMood = useAvatarStore.getState().setMood
    setMood('thinking')
    try {
      const now = useProjectStore.getState().project
      const provider = createProvider(useAiStore.getState().provider)
      let reply = ''
      for await (const chunk of provider.streamChat({ messages: watchMessages(now), signal: abort.current.signal, temperature: 0.4, maxTokens: 1200 })) reply += chunk
      const found = parseWatchSuggestions(reply, now)
      setSuggestions(found)
      setStatus(found.length ? '' : 'Nothing new came back. Try again once there’s more written.')
      setMood(found.length ? 'happy' : 'idle')
    } catch (err) {
      if (!abort.current?.signal.aborted) {
        setStatus(err instanceof Error && err.message.startsWith("The model's reply") ? "The model's reply couldn't be read. Try again." : modelErrorText(err))
        setMood('concerned')
      }
    } finally {
      abort.current = null
      setBusy(false)
      setTimeout(() => useAvatarStore.getState().setMood('idle'), 2000)
    }
  }
  const take = (picked: WatchSuggestion[]) => {
    add(picked.map((s) => s.word))
    setSuggestions((all) => all.filter((s) => !picked.includes(s)))
  }

  return (
    <Dialog title="Word watch" onClose={close} width={680} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      <Switch label="Mark them in the chapter you're writing" checked={on} onChange={(wordWatch) => usePrefsStore.getState().set({ wordWatch })} />
      <div className="watch-kinds" role="group" aria-label="What to mark">
        {WATCH_KINDS.map((k) => (
          <label key={k.kind} className="watch-kind">
            <input type="checkbox" checked={!off.includes(k.kind)} onChange={() => toggleKind(k.kind)} />
            <span className={`watch-swatch watch-swatch--${k.kind}`} aria-hidden />
            {k.label}
          </label>
        ))}
      </div>
      <Switch label="Show sentence lengths beside the page" checked={rhythm} onChange={(sentenceRhythm) => usePrefsStore.getState().set({ sentenceRhythm })} />

      <section className="watch-section">
        <h3>Your watch list</h3>
        {list.length === 0 && <p className="watch-note">Words and phrases you know you lean on, like “just” or “began to”. They're marked wherever they come up.</p>}
        {list.length > 0 && (
          <div className="watch-chips">
            {list.map((w) => (
              <span key={w} className="watch-chip">
                {w}
                <button className="icon-btn" onClick={() => changeWatchList((p) => removeWatchWord(p, w), 'stop watching a word')} aria-label={`Stop watching ${w}`} data-tip="Remove">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="watch-add">
          <input
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTyped()
              }
            }}
            placeholder="A word or a short phrase"
            aria-label="A word or phrase to watch"
          />
          <button onClick={addTyped} disabled={!entry.trim()}>
            Add
          </button>
        </div>
      </section>

      {suggestions.length > 0 && (
        <section className="watch-section">
          <h3>{companion.name} suggests</h3>
          <table className="watch-table">
            <tbody>
              {suggestions.map((s) => (
                <tr key={s.word}>
                  <td>{s.word}</td>
                  <td className="watch-why">{s.why}</td>
                  <td>
                    <button onClick={() => take([s])}>Add</button>
                    <button className="icon-btn" onClick={() => setSuggestions((all) => all.filter((x) => x !== s))} aria-label={`Dismiss ${s.word}`} data-tip="Dismiss">
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {suggestions.length > 1 && (
            <div className="watch-foot">
              <button onClick={() => take(suggestions)}>Add all {suggestions.length}</button>
            </div>
          )}
        </section>
      )}

      {chapter && inChapter.length > 0 && (
        <section className="watch-section">
          <h3>In “{chapter.title}”</h3>
          <table className="watch-table">
            <tbody>
              {inChapter.map((t) => (
                <tr key={`${t.kind}:${t.word}`}>
                  <td>
                    <span className={`watch-swatch watch-swatch--${t.kind}`} aria-hidden /> {t.word}
                  </td>
                  <td className="watch-why">{KIND_SHORT[t.kind]}</td>
                  <td className="watch-num">×{t.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {book.total > 0 && (
        <section className="watch-section">
          <h3>Most used in the book</h3>
          <div className="watch-columns">
            <Frequent title="Words" words={unlisted(book.words)} onAdd={(w) => add([w])} />
            <Frequent title="Phrases" words={unlisted(book.phrases)} onAdd={(w) => add([w])} />
            <Frequent title="Adverbs" words={unlisted(book.adverbs)} onAdd={(w) => add([w])} />
          </div>
        </section>
      )}

      <div className="watch-foot">
        <button onClick={() => void suggest()} disabled={busy || book.total === 0} data-tip="Sends how often your most used words come up, never your text">
          {busy ? 'Asking…' : `Ask ${companion.name} what to watch`}
        </button>
        {busy && <button onClick={() => abort.current?.abort()}>Stop</button>}
        {status && (
          <p className="watch-status" role="status">
            {status}
          </p>
        )}
      </div>
    </Dialog>
  )
}

/** One column of the book's most used words, each with a button to watch it. */
function Frequent({ title, words, onAdd }: { title: string; words: BookWord[]; onAdd: (word: string) => void }) {
  if (!words.length) return null
  return (
    <table className="watch-table">
      <thead>
        <tr>
          <td className="watch-why" colSpan={3}>
            {title}
          </td>
        </tr>
      </thead>
      <tbody>
        {words.map((w) => (
          <tr key={w.word}>
            <td>{w.word}</td>
            <td className="watch-num" data-tip={`${w.per1000} per 1,000 words`}>
              ×{w.count}
            </td>
            <td>
              <button className="icon-btn" onClick={() => onAdd(w.word)} aria-label={`Watch ${w.word}`} data-tip="Watch">
                +
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
