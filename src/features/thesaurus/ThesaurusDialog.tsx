import { useEffect, useMemo, useRef, useState } from 'react'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { openUrl } from '@/lib/platform/openUrl'
import { Dialog, Icon } from '@/ui'
import { askWordMessages, parseWordPicks, type WordPick } from './askWord'
import { loadWordData, type WordData } from './data'
import { fitWord } from './spot'
import { bookIsEnglish } from './thesaurusActions'
import { lookUp, POS_NAME, type Sense, type Synonym } from './thesaurus'
import { useThesaurusStore, type ThesaurusTarget } from './thesaurusStore'
import './thesaurus.css'

/** Where the words come from. */
const SOURCE = 'https://github.com/globalwordnet/english-wordnet'

/** Meanings shown before "More meanings". */
const FIRST_SENSES = 6

/** The thesaurus, when open. */
export function ThesaurusDialog() {
  const open = useThesaurusStore((s) => s.open)
  const target = useThesaurusStore((s) => s.target)
  return open ? <Thesaurus target={target} /> : null
}

const GROUPS: { key: 'same' | 'close' | 'exact' | 'related' | 'broader' | 'opposites'; label: string }[] = [
  { key: 'same', label: 'Same' },
  { key: 'close', label: 'Close' },
  { key: 'exact', label: 'More exact' },
  { key: 'related', label: 'Related' },
  { key: 'broader', label: 'Broader' },
  { key: 'opposites', label: 'Opposite' },
]

/**
 * Other words for the one on the page, or for any word typed in. Picking one
 * shows the sentence with it; nothing changes until "Use".
 */
function Thesaurus({ target }: { target: ThesaurusTarget | null }) {
  const close = useThesaurusStore((s) => s.close)
  const companion = useCompanionStore((s) => s.active())
  const style = useProjectStore((s) => s.project.houseStyle)
  const [data, setData] = useState<WordData | null>(null)
  const [failed, setFailed] = useState(false)
  // The words looked up on the way here; the last is the one shown.
  const [trail, setTrail] = useState<string[]>([target?.word ?? ''])
  const [picked, setPicked] = useState<Synonym | null>(null)
  const [all, setAll] = useState(false)
  const [picks, setPicks] = useState<WordPick[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    let live = true
    loadWordData().then(
      (d) => live && setData(d),
      () => live && setFailed(true),
    )
    return () => {
      live = false
      abort.current?.abort()
    }
  }, [])

  const word = trail.at(-1)!
  /** Still on the page's own word, so its sentence says which form and meaning. */
  const onPage = !!target && trail.length === 1 && word === target.word
  const spelling = style?.spelling ?? 'us'
  const senses = useMemo(
    () => (data && word.trim() ? lookUp(data, word.trim(), onPage && target ? target : {}, spelling) : []),
    [data, word, onPage, target, spelling],
  )
  const shown = all ? senses : senses.slice(0, FIRST_SENSES)

  const goTo = (next: string[]) => {
    setTrail(next)
    setPicked(null)
    setAll(false)
  }

  const ask = async () => {
    if (busy || !target) return
    setBusy(true)
    setStatus('')
    setPicks([])
    const request = new AbortController()
    abort.current = request
    const setMood = useAvatarStore.getState().setMood
    setMood('thinking')
    try {
      const provider = createProvider(useAiStore.getState().provider)
      let reply = ''
      for await (const chunk of provider.streamChat({ messages: askWordMessages(target, senses), signal: request.signal, temperature: 0.4, maxTokens: 1024 })) reply += chunk
      const found = parseWordPicks(reply, target.word, senses)
      setPicks(found)
      if (!found.length) setStatus('None of the words that came back were from the list. Try again.')
      setMood(found.length ? 'happy' : 'idle')
    } catch (err) {
      if (!request.signal.aborted) {
        setStatus(err instanceof Error && err.message.startsWith("The model's reply") ? "The model's reply couldn't be read. Try again." : modelErrorText(err))
        setMood('concerned')
      } else setMood('idle')
    } finally {
      abort.current = null
      setBusy(false)
      setTimeout(() => useAvatarStore.getState().setMood('idle'), 2000)
    }
  }

  const use = (text: string) => {
    if (!target) return
    if (target.replace(text)) close()
    else setStatus('That word isn’t on the page any more, so nothing was changed.')
  }

  const fit = target && picked ? fitWord(target, picked.text) : null
  const chip = (s: Synonym) => (
    <button key={s.text} className="thesaurus-word" aria-pressed={picked?.text === s.text} onClick={() => setPicked(s)} onDoubleClick={() => use(s.text)}>
      {s.text}
    </button>
  )

  return (
    <Dialog
      title="Thesaurus"
      onClose={close}
      width={620}
      actions={
        <>
          {picked && (
            <button onClick={() => goTo([...trail, picked.text])}>Look up “{picked.text}”</button>
          )}
          <button onClick={close}>Close</button>
          {target && picked && (
            <button className="primary" onClick={() => use(picked.text)}>
              Use “{fit?.word}”
            </button>
          )}
        </>
      }
    >
      <div className="thesaurus-search">
        {trail.length > 1 && (
          <button className="icon-btn" aria-label="Back" data-tip={`Back to “${trail.at(-2)}”`} onClick={() => goTo(trail.slice(0, -1))}>
            <Icon name="chevronLeft" />
          </button>
        )}
        <input value={word} aria-label="Word to look up" placeholder="A word to look up" spellCheck={false} onChange={(e) => goTo([...trail.slice(0, -1), e.target.value])} />
        {onPage && senses.length > 0 && (
          <button disabled={busy} onClick={() => void ask()}>
            {busy ? `${companion.name} is thinking…` : `Ask ${companion.name}`}
          </button>
        )}
      </div>

      {target && (
        <p className="thesaurus-sentence">
          {fit?.before ?? target.before}
          <mark>{fit?.word ?? target.word}</mark>
          {target.after}
        </p>
      )}

      {picks.length > 0 && (
        <ul className="thesaurus-picks" aria-label={`${companion.name}’s choice`}>
          {picks.map((p) => (
            <li key={p.text}>
              <button aria-pressed={p.keep ? !picked : picked?.text === p.text} onClick={() => setPicked(p.keep ? null : (senses.flatMap((s) => [...s.same, ...s.close, ...s.exact, ...s.related, ...s.broader]).find((s) => s.text === p.text) ?? null))}>
                <span className="thesaurus-pick-word">{p.keep ? `Keep “${p.text}”` : p.text}</span>
                {p.why && <span className="thesaurus-pick-why">{p.why}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {status && <p className="muted thesaurus-note" role="status">{status}</p>}

      <div className="thesaurus-senses">
        {shown.map((s) => (
          <SenseBlock key={s.key} sense={s} chip={chip} />
        ))}
        {senses.length > shown.length && (
          <button className="thesaurus-more" onClick={() => setAll(true)}>
            {senses.length - shown.length} more {senses.length - shown.length === 1 ? 'meaning' : 'meanings'}
          </button>
        )}
        {!data && !failed && <p className="muted thesaurus-note">Opening the thesaurus…</p>}
        {failed && <p className="muted thesaurus-note">The thesaurus couldn’t be opened. Close this and try again.</p>}
        {data && word.trim() && !senses.length && <p className="muted thesaurus-note">{bookIsEnglish() ? `Nothing for “${word.trim()}”.` : `Nothing for “${word.trim()}”. The thesaurus only knows English.`}</p>}
      </div>
      <p className="muted thesaurus-credit">
        Words from <button className="thesaurus-source" onClick={() => void openUrl(SOURCE)}>Open English WordNet</button> (CC BY 4.0), built on Princeton WordNet, trimmed for Inkwell.
      </p>
    </Dialog>
  )
}

function SenseBlock({ sense, chip }: { sense: Sense; chip: (s: Synonym) => React.ReactNode }) {
  return (
    <section className="thesaurus-sense">
      <h3>
        <span className="thesaurus-pos">{POS_NAME[sense.pos]}</span> {sense.definition}
      </h3>
      {GROUPS.map(({ key, label }) =>
        sense[key].length ? (
          <div key={key} className="thesaurus-group">
            <span className="thesaurus-label">{label}</span>
            <div className="thesaurus-words">{sense[key].map(chip)}</div>
          </div>
        ) : null,
      )}
    </section>
  )
}
