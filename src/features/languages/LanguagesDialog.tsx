import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Id, Language, LanguageSounds, LanguageWord, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { loadWordData, type WordData } from '@/features/thesaurus/data'
import { docToText } from '@/lib/text/words'
import { askDelete, Dialog, Icon, Select } from '@/ui'
import { COMMON_MEANINGS } from './commonMeanings'
import { isEnglishWord, sameMeaning } from './english'
import { addLanguage, changeLanguage, languageNameProblem, lookUpWord, makeWords, missingMeanings, newLanguage, parseShapes, parseSounds, SOUND_SETS, SYLLABLES_MAX, withWords, wordsFor, wordUses } from './languages'
import { useLanguagesStore, type LanguageAsk } from './languagesStore'
import './languages.css'

/** The languages window (Story → World → Languages): each one's dictionary, sounds and notes. */
export function LanguagesDialog() {
  const open = useLanguagesStore((s) => s.open)
  return open ? <Languages /> : null
}

type Tab = 'words' | 'sounds' | 'notes'
const TABS: { id: Tab; label: string }[] = [
  { id: 'words', label: 'Dictionary' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'notes', label: 'Grammar and notes' },
]
/** Words shown to hear a language by. */
const SAMPLES = 8

const change = (fn: (project: Project) => Project, label: string, key?: string) => useProjectStore.getState().change(fn, { label, key })
const edit = (id: Id, fn: (language: Language) => Language, label: string, key?: string) => change((p) => changeLanguage(p, id, fn), label, key)

const onEnter = (keep: () => void) => (e: KeyboardEvent) => {
  if (e.key !== 'Enter') return
  e.preventDefault()
  keep()
}

/** The thesaurus's data once it's read; without it, only everyday English is known. */
function useWordData(): WordData | null {
  const [data, setData] = useState<WordData | null>(null)
  useEffect(() => {
    let gone = false
    loadWordData().then((d) => !gone && setData(d), () => {})
    return () => void (gone = true)
  }, [])
  return data
}

/** Words not to make up: English ones, ones a language has, and the codex's names. */
function refuser(project: Project, data: WordData | null): (word: string) => boolean {
  const taken = new Set([
    ...(project.languages ?? []).flatMap((l) => l.words.map((w) => w.word.toLowerCase())),
    ...Object.values(project.codex).flatMap((e) => [e.name, ...e.aliases]).flatMap((n) => n.toLowerCase().split(/\s+/)),
  ])
  return (word) => taken.has(word.toLowerCase()) || isEnglishWord(word, data)
}

function Languages() {
  const close = useLanguagesStore((s) => s.close)
  const chosen = useLanguagesStore((s) => s.languageId)
  const languages = useProjectStore((s) => s.project.languages) ?? []
  const [adding, setAdding] = useState(false)
  const [tab, setTab] = useState<Tab>('words')
  const data = useWordData()
  const language = languages.find((l) => l.id === chosen) ?? languages[0]

  return (
    <Dialog title="Languages" onClose={close} width={720} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="langs">
        {!language || adding ? (
          <NewLanguage data={data} first={!language} onDone={() => setAdding(false)} />
        ) : (
          <>
            <LanguageHead key={`head:${language.id}`} language={language} languages={languages} onNew={() => setAdding(true)} />
            <div className="langs-tabs" role="group" aria-label="Show">
              {TABS.map((t) => (
                <button key={t.id} className={tab === t.id ? 'toggle--on' : ''} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            {tab === 'words' && <Dictionary key={`words:${language.id}`} language={language} data={data} />}
            {tab === 'sounds' && <Sounds key={`sounds:${language.id}`} language={language} data={data} />}
            {tab === 'notes' && (
              <label>
                Word order, endings, how it’s said, who speaks it
                <textarea
                  className="langs-notes"
                  rows={12}
                  value={language.notes}
                  placeholder="The doing word comes last. Names take -en when spoken to."
                  onChange={(e) => edit(language.id, (l) => ({ ...l, notes: e.target.value }), 'change a language', `language:${language.id}:notes`)}
                />
              </label>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}

/** Name a new language and choose what it sounds like. */
function NewLanguage({ data, first, onDone }: { data: WordData | null; first: boolean; onDone: () => void }) {
  const [name, setName] = useState('')
  const [set, setSet] = useState(SOUND_SETS[0].id)
  const [tried, setTried] = useState(false)
  const problem = languageNameProblem(useProjectStore((s) => s.project.languages) ?? [], name)
  const add = () => {
    setTried(true)
    if (problem) return
    const language = newLanguage(name, set)
    change((p) => addLanguage(p, language), 'add a language')
    useLanguagesStore.setState({ languageId: language.id })
    onDone()
  }
  return (
    <form
      className="langs-new"
      onSubmit={(e) => {
        e.preventDefault()
        add()
      }}
    >
      {first && <p className="muted langs-note">Give a people their own words. The sounds you choose make words that belong together, and what they mean shows when you point at one in your prose.</p>}
      <div className="langs-pair">
        <label>
          Its name
          <input autoFocus value={name} placeholder="The marsh tongue" onChange={(e) => setName(e.target.value)} aria-invalid={tried && !!problem} aria-describedby="langs-new-problem" />
        </label>
        <label>
          Sounds
          <Select value={set} options={SOUND_SETS.map((s) => ({ value: s.id, label: s.label }))} onChange={setSet} ariaLabel="What it sounds like" />
        </label>
      </div>
      {tried && problem && <p id="langs-new-problem" className="langs-problem" role="alert">{problem}</p>}
      <Samples sounds={SOUND_SETS.find((s) => s.id === set)!.sounds} data={data} />
      <p className="muted langs-note">You can change the sounds afterwards.</p>
      <div className="langs-row">
        <button type="submit" className="primary">Add the language</button>
        {!first && <button type="button" onClick={onDone}>Cancel</button>}
      </div>
    </form>
  )
}

/** A few words made of these sounds, to hear them by. */
function Samples({ sounds, data }: { sounds: LanguageSounds; data: WordData | null }) {
  const [round, setRound] = useState(0)
  const words = useMemo(() => makeWords(sounds, SAMPLES, { refuse: (w) => isEnglishWord(w, data) }), [sounds, data, round]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="langs-samples">
      <span className="muted">Words like</span>
      <span className="langs-sample-words" aria-live="polite">{words.length ? words.join(', ') : 'none yet: it needs a vowel and a syllable shape'}</span>
      <button type="button" className="icon-btn" onClick={() => setRound(round + 1)} aria-label="Other words" data-tip="Other words">
        <Icon name="refresh" size={14} />
      </button>
    </div>
  )
}

/** Which language, its name, a new one, and taking it out. */
function LanguageHead({ language, languages, onNew }: { language: Language; languages: Language[]; onNew: () => void }) {
  const [name, setName] = useState(language.name)
  const [shown, setShown] = useState(language.name)
  if (shown !== language.name) {
    setShown(language.name)
    setName(language.name)
  }
  const problem = languageNameProblem(languages, name, language.id)
  const keep = () => {
    if (problem) return setName(language.name)
    if (name.trim() !== language.name) edit(language.id, (l) => ({ ...l, name: name.trim() }), 'rename a language')
  }
  const remove = async () => {
    const n = language.words.length
    const ok = await askDelete({
      title: `Remove ${language.name}?`,
      message: `${n ? `Its dictionary goes with it (${n === 1 ? 'one word' : `${n} words`}). ` : ''}Your prose keeps its words.`,
      confirmLabel: 'Remove',
      danger: true,
    })
    if (ok) change((p) => changeLanguage(p, language.id, () => null), 'remove a language')
  }
  return (
    <div className="langs-row">
      {languages.length > 1 && (
        <Select value={language.id} options={languages.map((l) => ({ value: l.id, label: l.name }))} onChange={(id) => useLanguagesStore.setState({ languageId: id, ask: null })} ariaLabel="Language" />
      )}
      <input className="langs-name" value={name} onChange={(e) => setName(e.target.value)} onBlur={keep} onKeyDown={onEnter(keep)} aria-label="The language's name" aria-invalid={!!problem} data-tip={problem ?? undefined} />
      <button onClick={onNew}>New language</button>
      <button className="icon-btn" aria-label={`Remove ${language.name}`} data-tip="Remove this language" onClick={() => void remove()}>
        <Icon name="close" size={14} />
      </button>
    </div>
  )
}

/** The sounds and syllable shapes new words are made of. */
function Sounds({ language, data }: { language: Language; data: WordData | null }) {
  const s = language.sounds
  const set = (patch: Partial<LanguageSounds>) => edit(language.id, (l) => ({ ...l, sounds: { ...l.sounds, ...patch } }), 'change a language’s sounds')
  const counts = Array.from({ length: SYLLABLES_MAX }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))
  return (
    <>
      <p className="muted langs-note">Put a space between sounds; one can be several letters. Those that come first are used most. Words you already have stay as they are.</p>
      <SoundField label="Consonants" value={s.consonants} parse={parseSounds} keep={(consonants) => set({ consonants })} />
      <div className="langs-pair langs-pair--even">
        <SoundField label="Vowels" value={s.vowels} parse={parseSounds} keep={(vowels) => set({ vowels })} />
        <SoundField label="Endings" value={s.endings} parse={parseSounds} keep={(endings) => set({ endings })} />
      </div>
      <div className="langs-pair">
        <SoundField label="Syllable shapes: C a consonant, V a vowel, F an ending" value={s.shapes} parse={parseShapes} keep={(shapes) => set({ shapes })} />
        <div className="langs-syllables">
          <span>Syllables in a word</span>
          <span className="langs-row">
            <Select value={String(s.syllables[0])} options={counts} onChange={(v) => set({ syllables: [Number(v), Math.max(Number(v), s.syllables[1])] })} ariaLabel="Fewest syllables" />
            <span className="langs-to">to</span>
            <Select value={String(s.syllables[1])} options={counts} onChange={(v) => set({ syllables: [Math.min(Number(v), s.syllables[0]), Number(v)] })} ariaLabel="Most syllables" />
          </span>
        </div>
      </div>
      <Samples sounds={s} data={data} />
    </>
  )
}

/** One list of sounds, kept on Enter or leaving the field. */
function SoundField({ label, value, parse, keep }: { label: string; value: string[]; parse: (text: string) => string[]; keep: (value: string[]) => void }) {
  const text = value.join(' ')
  const [typed, setTyped] = useState(text)
  const [shown, setShown] = useState(text)
  if (shown !== text) {
    setShown(text)
    setTyped(text)
  }
  const done = () => {
    const next = parse(typed)
    setTyped(next.join(' '))
    if (next.join(' ') !== text) keep(next)
  }
  return (
    <label>
      {label}
      <input className="langs-sounds" value={typed} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={onEnter(done)} />
    </label>
  )
}

/** The words: adding one, filling in common ones, and the list. */
function Dictionary({ language, data }: { language: Language; data: WordData | null }) {
  const ask = useLanguagesStore((s) => s.ask)
  const project = useProjectStore((s) => s.project)
  const [group, setGroup] = useState('all')
  // A word that's there already opens on it.
  const [filter, setFilter] = useState(() => (ask?.word && lookUpWord([language], ask.word).length ? ask.word : ''))
  const [byMeaning, setByMeaning] = useState(false)
  const [status, setStatus] = useState('')
  const missing = missingMeanings(language, group)
  const { languages, chapters, chapterOrder } = project
  const uses = useMemo(() => wordUses(languages, chapterOrder.map((id) => docToText(chapters[id]?.content)).join('\n')), [languages, chapters, chapterOrder])

  const fill = () => {
    const words = makeWords(language.sounds, missing.length, { refuse: refuser(project, data) })
    if (!words.length) return setStatus('No words came of these sounds. Give it more under Sounds.')
    // The commonest meanings get the shortest words, near enough.
    edit(language.id, (l) => withWords(l, words.map((word, i) => ({ word, meaning: missing[i] }))), 'fill a dictionary')
    setStatus(words.length < missing.length ? `Made ${words.length} of ${missing.length}: more sounds would make more words.` : `Made ${words.length === 1 ? 'one word' : `${words.length} words`}.`)
  }

  const key = filter.trim().toLowerCase()
  const listed = language.words
    .filter((w) => !key || w.word.toLowerCase().includes(key) || w.meaning.toLowerCase().includes(key))
    .sort((a, b) => (byMeaning ? a.meaning.replace(/^to /, '').localeCompare(b.meaning.replace(/^to /, '')) : a.word.localeCompare(b.word)))

  return (
    <>
      <AddWord language={language} data={data} ask={ask?.word && key ? null : ask} onStatus={setStatus} />
      <div className="langs-row">
        <Select
          value={group}
          options={[{ value: 'all', label: 'All common meanings' }, ...COMMON_MEANINGS.map((g) => ({ value: g.id, label: g.label }))]}
          onChange={setGroup}
          ariaLabel="Common meanings to make words for"
        />
        <button disabled={!missing.length} onClick={fill}>
          {missing.length ? `Make ${missing.length === 1 ? 'the missing word' : `${missing.length} words`}` : 'It has them all'}
        </button>
        <span className="muted langs-status" role="status">{status}</span>
      </div>
      {language.words.length > 0 && (
        <>
          <div className="langs-row">
            <input className="langs-name" value={filter} placeholder="Find a word or a meaning" aria-label="Find a word or a meaning" onChange={(e) => setFilter(e.target.value)} />
            <Select value={byMeaning ? 'meaning' : 'word'} options={[{ value: 'word', label: 'By word' }, { value: 'meaning', label: 'By meaning' }]} onChange={(v) => setByMeaning(v === 'meaning')} ariaLabel="Order" />
          </div>
          <ul className="langs-list" aria-label={`Words of ${language.name}`}>
            {listed.map((w) => (
              <WordRow key={w.id} language={language} word={w} uses={uses.get(w.word.toLowerCase()) ?? 0} data={data} onStatus={setStatus} />
            ))}
            {!listed.length && <li className="muted langs-none">Nothing like that.</li>}
          </ul>
        </>
      )}
    </>
  )
}

/** A new word: its meaning, and a spelling typed or made up. From the page, it can go straight into the text. */
function AddWord({ language, data, ask, onStatus }: { language: Language; data: WordData | null; ask: LanguageAsk | null; onStatus: (text: string) => void }) {
  const close = useLanguagesStore((s) => s.close)
  const [word, setWord] = useState(ask?.word?.toLowerCase() ?? '')
  const [meaning, setMeaning] = useState(ask?.meaning ?? '')
  const meaningField = useRef<HTMLInputElement>(null)
  const make = () => makeWords(language.sounds, 1, { refuse: refuser(useProjectStore.getState().project, data) })[0] ?? ''
  const has = wordsFor(language, meaning, (m) => sameMeaning(m, data)).slice(0, 4)
  const taken = word.trim() ? lookUpWord([language], word)[0] : undefined

  const put = (text: string) => {
    if (ask?.replace?.(text)) close()
    else onStatus('That spot in the text has changed, so nothing was put in.')
  }
  const add = (andPut = false) => {
    if (!meaning.trim()) {
      onStatus('Say what it means first.')
      return meaningField.current?.focus()
    }
    const spelled = word.trim() || make()
    if (!spelled) return onStatus('No word came of these sounds. Give it more under Sounds.')
    edit(language.id, (l) => withWords(l, [{ word: spelled, meaning }]), 'add a word')
    if (andPut) return put(spelled)
    onStatus(`${spelled} means ${meaning.trim()}.`)
    setWord('')
    setMeaning('')
    meaningField.current?.focus()
  }

  return (
    <form
      className="langs-add"
      onSubmit={(e) => {
        e.preventDefault()
        add(!!ask?.replace)
      }}
    >
      <div className="langs-row">
        <input ref={meaningField} autoFocus value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="Meaning" aria-label="What the new word means" />
        <input className="langs-word" value={word} onChange={(e) => setWord(e.target.value)} placeholder="Word (blank makes one up)" aria-label="The new word" />
        <button type="button" className="icon-btn" onClick={() => setWord(make())} aria-label="Make up a word" data-tip="Make up a word">
          <Icon name="refresh" size={14} />
        </button>
        <button type="submit" className="primary">{ask?.replace ? 'Add and put it in' : 'Add'}</button>
        {ask?.replace && <button type="button" onClick={() => add()}>Only add</button>}
      </div>
      {(has.length > 0 || taken) && (
        <div className="langs-has muted">
          {taken && <span>“{taken.word.word}” is there already: {taken.word.meaning || 'no meaning yet'}.</span>}
          {has.map((w) => (
            <span key={w.id}>
              It has <b className="langs-word">{w.word}</b> for “{w.meaning}”. {ask?.replace && <button type="button" onClick={() => put(w.word)}>Put it in</button>}
            </span>
          ))}
        </div>
      )}
    </form>
  )
}

/** One word: both halves are typed over in place, kept on Enter or leaving the field. */
function WordRow({ language, word, uses, data, onStatus }: { language: Language; word: LanguageWord; uses: number; data: WordData | null; onStatus: (text: string) => void }) {
  const [spelled, setSpelled] = useState(word.word)
  const [meaning, setMeaning] = useState(word.meaning)
  const [shown, setShown] = useState(word)
  if (shown !== word) {
    setShown(word)
    setSpelled(word.word)
    setMeaning(word.meaning)
  }
  const times = uses === 1 ? 'once' : `${uses} times`
  const patch = (p: Partial<LanguageWord>) => edit(language.id, (l) => ({ ...l, words: l.words.map((w) => (w.id === word.id ? { ...w, ...p } : w)) }), 'change a word', `word:${word.id}`)
  const keepWord = () => {
    const next = spelled.trim()
    if (!next || next === word.word) return setSpelled(word.word)
    patch({ word: next })
    if (uses) onStatus(`Your prose still says ${word.word} (${times}). Find and replace can change it.`)
  }
  const remake = () => {
    const next = makeWords(language.sounds, 1, { refuse: refuser(useProjectStore.getState().project, data) })[0]
    if (next) patch({ word: next })
  }
  const remove = async () => {
    const ok = !uses || (await askDelete({ title: `Remove “${word.word}”?`, message: `It’s in your prose ${times}. The prose stays as it is, but the word’s meaning won’t show there any more.`, confirmLabel: 'Remove', danger: true }))
    if (ok) edit(language.id, (l) => ({ ...l, words: l.words.filter((w) => w.id !== word.id) }), 'remove a word')
  }
  return (
    <li className="langs-row langs-item">
      <input className="langs-word" value={spelled} onChange={(e) => setSpelled(e.target.value)} onBlur={keepWord} onKeyDown={onEnter(keepWord)} aria-label="Word" />
      <input
        value={meaning}
        onChange={(e) => setMeaning(e.target.value)}
        onBlur={() => meaning.trim() !== word.meaning && patch({ meaning: meaning.trim() })}
        onKeyDown={onEnter(() => patch({ meaning: meaning.trim() }))}
        placeholder="Meaning"
        aria-label={`What ${word.word} means`}
      />
      <span className="muted langs-uses" data-tip={uses ? `In your prose ${times}` : undefined}>{uses || ''}</span>
      <button className="icon-btn" disabled={uses > 0} onClick={remake} aria-label={`Make another word for ${word.meaning || word.word}`} data-tip={uses ? 'It’s in your prose: type over it to change it' : 'Make another word'}>
        <Icon name="refresh" size={14} />
      </button>
      <button className="icon-btn" onClick={() => void remove()} aria-label={`Remove ${word.word}`} data-tip="Remove this word">
        <Icon name="close" size={14} />
      </button>
    </li>
  )
}
