import { useRef, useState } from 'react'
import { newId, type Language } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { putIdeas } from '@/features/ideas/ideasActions'
import { isEnglishWord } from '@/features/languages/english'
import { languageNames } from '@/features/languages/languageNames'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { loadWordData } from '@/features/thesaurus/data'
import { Dialog, Select } from '@/ui'
import { ideaText, KIND_FOR, NAME_FOR, nameMessages, parseNames, type NameFor, type NameIdea } from './nameHelper'
import { useNameHelperStore } from './nameHelperStore'
import './names.css'

/** How many names each request asks for. */
const PER_REQUEST = 8

/** The name helper (Story → World → Name helper), when open. */
export function NameHelperDialog() {
  const open = useNameHelperStore((s) => s.open)
  return open ? <NameHelper /> : null
}

/**
 * Ask for names that fit a culture or place; tick the ones you like and put
 * them on the ideas board (or straight into the codex). "More" asks again,
 * never repeating a name already shown or in the story. With languages in the
 * book, one of them can make the names instead of the model.
 */
function NameHelper() {
  const close = useNameHelperStore((s) => s.close)
  const companion = useCompanionStore((s) => s.active())
  const languages = useProjectStore((s) => s.project.languages) ?? []
  // Who makes them: the companion, or one of the story's own languages (offline).
  const [from, setFrom] = useState('')
  const language = languages.find((l) => l.id === from)
  const [forWhat, setFor] = useState<NameFor>('person')
  const [fits, setFits] = useState(() => useNameHelperStore.getState().fits)
  const [feel, setFeel] = useState('')
  const [names, setNames] = useState<NameIdea[]>([])
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  // Something went to the ideas board this time: offer to go and see it.
  const [onBoard, setOnBoard] = useState(false)
  const abort = useRef<AbortController | null>(null)

  const ask = async (more: boolean) => {
    if (busy) return
    setStatus('')
    if (language) return fromLanguage(language, more)
    setBusy(true)
    const project = useProjectStore.getState().project
    const shown = more ? names : []
    const avoid = [...shown.map((n) => n.name), ...Object.values(project.codex).flatMap((e) => [e.name, ...e.aliases])]
    abort.current = new AbortController()
    const setMood = useAvatarStore.getState().setMood
    setMood('thinking')
    try {
      const provider = createProvider(useAiStore.getState().provider)
      let reply = ''
      const messages = nameMessages(project, { for: forWhat, fits, feel, count: PER_REQUEST }, shown.map((n) => n.name))
      for await (const chunk of provider.streamChat({ messages, signal: abort.current.signal, temperature: 0.9, maxTokens: 1024 })) reply += chunk
      const found = parseNames(reply, avoid)
      setNames(more ? [...shown, ...found] : found)
      if (!more) setPicked(new Set())
      if (!found.length) setStatus('No new names came back. Try again, or change the description.')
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

  const fromLanguage = async (l: Language, more: boolean) => {
    const data = await loadWordData().catch(() => null)
    const { codex } = useProjectStore.getState().project
    const shown = more ? names : []
    const taken = new Set([...shown.map((n) => n.name), ...Object.values(codex).flatMap((e) => [e.name, ...e.aliases])].map((n) => n.toLowerCase()))
    const found = languageNames(l, forWhat, PER_REQUEST, { refuse: (n) => taken.has(n.toLowerCase()) || isEnglishWord(n, data) })
    setNames([...shown, ...found])
    if (!more) setPicked(new Set())
    if (!found.length) setStatus('No names came of its sounds. Give it more under Story → World → Languages.')
  }

  const toggle = (name: string) =>
    setPicked((s) => {
      const next = new Set(s)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  const chosen = names.filter((n) => picked.has(n.name))

  const toBoard = () => {
    putIdeas(chosen.map(ideaText), companion.id)
    setNames((list) => list.filter((n) => !picked.has(n.name)))
    setPicked(new Set())
    setOnBoard(true)
    setStatus(`${chosen.length === 1 ? 'It’s' : `${chosen.length} names are`} on the ideas board.`)
  }

  const toCodex = (idea: NameIdea) => {
    const id = newId('cx')
    useProjectStore.getState().upsertCodexEntry({ id, kind: KIND_FOR[forWhat], name: idea.name, aliases: [], summary: idea.note, fields: {} })
    useFloatingCards.getState().pin(id)
    setNames((list) => list.filter((n) => n.name !== idea.name))
    setStatus(`“${idea.name}” is in the codex; its card is pinned.`)
  }

  const onClose = () => {
    abort.current?.abort()
    close()
  }

  return (
    <Dialog
      title="Name helper"
      onClose={onClose}
      width={520}
      actions={
        <>
          {onBoard && (
            <button onClick={() => { useWorkspaceStore.getState().showIdeas(); onClose() }}>Open the board</button>
          )}
          <button onClick={onClose}>Close</button>
          {chosen.length > 0 && (
            <button className="primary" onClick={toBoard}>
              Put {chosen.length === 1 ? 'it' : chosen.length} on the ideas board
            </button>
          )}
        </>
      }
    >
      {languages.length > 0 && (
        <label>
          Made by
          <Select value={from} options={[{ value: '', label: companion.name }, ...languages.map((l) => ({ value: l.id, label: l.name }))]} onChange={setFrom} ariaLabel="Who makes the names" />
        </label>
      )}
      <div className="names-form">
        <label>
          A name for
          <Select<NameFor> value={forWhat} options={[...NAME_FOR]} onChange={setFor} ariaLabel="What the name is for" />
        </label>
        {!language && <label className="names-fits">
          That fits
          <input value={fits} placeholder="A culture or place: Hollowmere, the salt monks…" onChange={(e) => setFits(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void ask(false)} />
        </label>}
      </div>
      {!language && <label>
        Sounding (optional)
        <input value={feel} placeholder="Short and harsh, old-fashioned, soft…" onChange={(e) => setFeel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void ask(false)} />
      </label>}
      <div className="names-ask">
        <button className="primary" disabled={busy} onClick={() => void ask(false)}>
          {busy && !names.length ? `${companion.name} is thinking…` : names.length ? 'New names' : 'Suggest names'}
        </button>
        {names.length > 0 && (
          <button disabled={busy} onClick={() => void ask(true)}>
            {busy ? 'Thinking…' : 'More'}
          </button>
        )}
      </div>

      {names.length > 0 && (
        <ul className="names-list" aria-label="Suggested names">
          {names.map((n) => (
            <li key={n.name} className={picked.has(n.name) ? 'names-item names-item--picked' : 'names-item'}>
              <button className="names-pick" aria-pressed={picked.has(n.name)} onClick={() => toggle(n.name)}>
                <span className="names-check" aria-hidden>{picked.has(n.name) ? '✓' : ''}</span>
                <span className="names-name">{n.name}</span>
                {n.note && <span className="names-note">{n.note}</span>}
              </button>
              <button className="icon-btn names-codex" onClick={() => toCodex(n)} data-tip={`Add “${n.name}” to the codex now`}>
                + Codex
              </button>
            </li>
          ))}
        </ul>
      )}
      {status && <p className="muted names-status">{status}</p>}
    </Dialog>
  )
}
