import { Fragment, lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { editorBridge } from '@/features/editor/editorBridge'
import { useAvatarStore, type AvatarMood } from '@/features/lunaris/avatarStore'
import type { Companion } from '@/features/lunaris/companion'
import { useActiveCompanion, useCompanionStore } from '@/features/lunaris/companionStore'
import { CompanionPortrait, LunarisAvatar } from '@/features/lunaris/LunarisAvatar'
import { liveWanted } from '@/features/lunaris/live/liveAvatar'
import { povContext } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { ProofreadPanel } from '@/features/proofread/ProofreadPanel'
import { ReadThroughPanel } from '@/features/readThrough/ReadThroughPanel'
import { WrapUpPanel } from '@/features/wrapUp/WrapUpPanel'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { docToText } from '@/lib/text/words'
import type { Id } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { localDay } from '@/features/stats/stats'
import { useStatsStore } from '@/features/stats/statsStore'
import { Icon, openContextMenu, useKeys, usePrefsStore, useSettingsStore } from '@/ui'
import { AI_ACTIONS } from './actions'
import { useAiStore, type ConversationTurn } from './aiStore'
import { noticeAsides, type Aside, type AsideStart } from './asides'
import { codexAt } from '@/features/codex/facts'
import { buildContext, linkedNotes, noteLabel } from './context/buildContext'
import { formatTokens } from './context/window'
import { ChatNoteLine } from './ChatNoteLine'
import { ActionsCard } from './ActionsCard'
import { answerPlainly, runAiAction, useComposerStore } from './askRequest'
import { HelpCard } from './HelpCard'
import { isHelp } from './requests'
import { splitActions } from './chatActions'
import { BookReadPanel, FindingsCard } from '@/features/bookRead/FindingsCard'
import { CharacterTurn, GoOn, RehearsalBar } from '@/features/rehearsal/RehearsalTurns'
import { castNames, useRehearsal } from '@/features/rehearsal/rehearse'
import { DraftTools } from '@/features/sceneDraft/DraftTools'
import { splitEdits } from './edits'
import { EditsCard } from './EditsCard'
import { referenceTargets, splitReferences, type ReferenceTarget } from './references'
import { SpottedNames } from './SpottedNames'
import { AnswerCard } from '@/features/sampleHunt/AnswerCard'
import { ASK_ANSWERS, isSampleStory } from '@/features/sampleHunt/planted'
import { ConnectOffer } from './setup/ConnectOffer'
import { useModelState } from './setup/modelReady'
import { runSavedPrompt } from '@/features/savedPrompts/runSavedPrompt'
import { calledPrompt, TEXT_MAX } from '@/features/savedPrompts/savedPrompts'
import { useSavedPromptsStore } from '@/features/savedPrompts/savedPromptsStore'
import { useSlashMenu } from '@/features/savedPrompts/SlashMenu'
import './ai.css'

/**
 * A reply's text with *mannerisms* set as quiet stage directions (italic,
 * muted), and codex entries and chapters it names as chips that jump to the card.
 */
function Speech({ text }: { text: string }) {
  const codex = useProjectStore((s) => s.project.codex)
  const chapters = useProjectStore((s) => s.project.chapters)
  const chapterOrder = useProjectStore((s) => s.project.chapterOrder)
  const targets = useMemo(
    () => referenceTargets({ codex, chapters, chapterOrder }),
    [codex, chapters, chapterOrder],
  )
  const parts = text.split(/(\*[^*\n]{2,80}\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        /^\*[^*\n]{2,80}\*$/.test(p) ? (
          <em key={i} className="ai-mannerism">
            {p.slice(1, -1)}
          </em>
        ) : (
          splitReferences(p, targets).map((part, j) => (part.ref ? <Reference key={`${i}-${j}`} text={part.text} target={part.ref} /> : part.text))
        ),
      )}
    </>
  )
}

/** A name in a reply that's in the codex (or a chapter): click to show its card; hover for its summary. */
function Reference({ text, target }: { text: string; target: ReferenceTarget }) {
  const summary = useProjectStore((s) => (target.kind === 'chapter' ? s.project.chapters[target.id]?.synopsis : s.project.codex[target.id]?.summary))
  return (
    <button
      className={`ai-ref ai-ref--${target.kind}`}
      data-tip={summary ? summary.slice(0, 240) : 'Show on the canvas'}
      onClick={() => {
        const ws = useWorkspaceStore.getState()
        ws.showCanvas()
        ws.focusCard(target.id)
        if (target.kind !== 'chapter') ws.inspectEntry(target.id)
      }}
    >
      {text}
    </button>
  )
}

/** What the companion is doing, in plain words, under their name. */
function statusLine(mood: AvatarMood, failing: boolean, chapterTitle: string | undefined): string {
  if (mood === 'thinking') return 'Thinking…'
  if (mood === 'talking') return 'Writing…'
  if (failing) return "Can't reach your model"
  return chapterTitle ? `Reading “${chapterTitle}”` : 'Here with your story'
}

/** Live Lunaris (a test): the player loads only when it's turned on. */
const LiveStage = lazy(() => import('@/features/lunaris/live/LiveStage'))

/**
 * The companion window: who they are and what they're doing, what they can
 * see, the conversation (bubbles, and drafts set apart as cards you can put
 * into the chapter), and the composer, which offers actions on the selection
 * when there is one. Problems show up here, in their voice, with a way to fix
 * them; everything else about the companion and the model lives in Settings.
 */
export function AiPanel() {
  const { turns, busy, send, stop, clear } = useAiStore()
  const companion = useActiveCompanion()
  const mood = useAvatarStore((s) => s.mood)
  const view = useWorkspaceStore((s) => s.view)
  const activeChapterId = useWorkspaceStore((s) => s.activeChapterId)
  const selection = useWorkspaceStore((s) => s.selection)
  const hideKeys = useKeys('lunaris.togglePanel')
  const live = liveWanted(usePrefsStore((s) => s.liveCompanion), companion.look)
  const logRef = useRef<HTMLDivElement>(null)

  // Follows what's being said, but stays put when something further up changes (the note, a card).
  const last = turns[turns.length - 1]
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [last])

  const project = useDeferredValue(useProjectStore((s) => s.project))
  const chapter = activeChapterId ? project.chapters[activeChapterId] : undefined
  const chapterTitle = view === 'write' ? chapter?.title : undefined
  // What they'd see if you asked now: the chapter you're in, plus the story notes it (and your selection) mention.
  const shareNotes = usePrefsStore((s) => s.companionNotes)
  const seeing = useMemo(() => {
    const notes = shareNotes && activeChapterId ? linkedNotes(project, activeChapterId) : undefined
    const ctx = buildContext({ codex: codexAt(project, activeChapterId), kinds: project.kinds, chapter, pov: chapter && povContext(chapter, project.codex), chapterText: chapter ? docToText(chapter.content) : '', selection, notes })
    return [...ctx.included.map((e) => e.name), ...ctx.includedNotes.map(noteLabel)]
  }, [project, chapter, selection, shareNotes, activeChapterId])

  const failing = !!last?.error
  const rehearsal = useRehearsal()

  const portraitMenu = (e: React.MouseEvent) =>
    openContextMenu(e, [
      { label: 'Companion settings…', onSelect: () => useSettingsStore.getState().open('companion') },
      { label: 'Model settings…', onSelect: () => useSettingsStore.getState().open('model') },
    ])

  return (
    <aside className="ai-panel" aria-label={companion.name} data-area="companion" style={{ '--companion': companion.color } as CSSProperties}>
      <header className="ai-head">
        <div className={`ai-presence ai-presence--${mood}`} onContextMenu={portraitMenu} data-tip={`${companion.name}: right-click for settings`}>
          <LunarisAvatar size={40} />
        </div>
        <div className="ai-head-text">
          <strong className="ai-name">{companion.name}</strong>
          <span aria-live="polite">{rehearsal && !failing ? 'Listening to the rehearsal' : statusLine(mood, failing, chapterTitle)}</span>
        </div>
        <button className="icon-btn" data-tip="Start a new conversation" aria-label="Start a new conversation" disabled={turns.length === 0 || busy} onClick={clear}>
          <Icon name="refresh" size={16} />
        </button>
        <button className="icon-btn" data-tip={`Let ${companion.name} rest (they'll peek in at the edge)`} data-tip-keys={hideKeys} aria-label={`Hide ${companion.name}`} onClick={() => useWorkspaceStore.getState().toggleAiPanel()}>
          <Icon name="chevronRight" size={16} />
        </button>
      </header>

      {live && (
        <Suspense fallback={null}>
          <LiveStage mood={mood} />
        </Suspense>
      )}

      {rehearsal ? (
        <RehearsalBar />
      ) : (
        <SeeingLine names={seeing} chapterTitle={chapter?.title} glintKey={last?.role === 'assistant' && !busy && last.contextUsed?.length ? last.id : undefined} />
      )}

      {view === 'write' && chapter && <SpottedNames chapter={chapter} />}
      {view === 'write' && activeChapterId && <AsideLine key={activeChapterId} chapterId={activeChapterId} name={companion.name} />}

      <ProofreadPanel />
      <ReadThroughPanel />
      <BookReadPanel />
      <WrapUpPanel />

      <div className="ai-log" ref={logRef}>
        {turns.length === 0 && <EmptyState companion={companion} />}
        {turns.map((t, i) => {
          const shown = t.role === 'user' ? (
            <div className="ai-row ai-row--you">
              <div className="ai-bubble ai-bubble--you" onContextMenu={(e) => askedMenu(e, t)}>
                {t.attachedChapter && (
                  <span className="ai-attached">
                    With “{t.attachedChapter.title}”{t.attachedChapter.share < 1 && `: only the first ${Math.max(1, Math.floor(t.attachedChapter.share * 100))}%, which is what fits your model`}
                  </span>
                )}
                {t.attached && (
                  <span className="ai-attached" data-tip={t.attached.length > 80 ? t.attached.slice(0, 400) : undefined}>
                    “{t.attached.length > 80 ? `${t.attached.slice(0, 80).trim()}…` : t.attached}”
                  </span>
                )}
                {t.content}
              </div>
            </div>
          ) : t.speaker ? (
            <CharacterTurn
              turn={t}
              speaker={t.speaker}
              firstOfRun={turns[i - 1]?.role !== 'assistant' || turns[i - 1]?.speaker?.id !== t.speaker.id}
              streaming={busy && i === turns.length - 1}
              latest={!busy && i === turns.length - 1}
              canInsert={view === 'write'}
            />
          ) : (
            <CompanionTurn
              turn={t}
              companion={useCompanionStore.getState().all().find((c) => c.id === t.companionId) ?? companion}
              firstOfRun={turns[i - 1]?.role !== 'assistant' || !!turns[i - 1]?.speaker}
              streaming={busy && i === turns.length - 1}
              latest={!busy && i === turns.length - 1}
              canInsert={view === 'write'}
            />
          )
          return (
            <Fragment key={t.id}>
              {shown}
              {typeof t.note === 'string' && <ChatNoteLine turnId={t.id} note={t.note} name={companion.name} />}
            </Fragment>
          )
        })}
      </div>

      <Composer busy={busy} selection={selection} onSend={(text, passage) => void send(text, { passage })} onStop={stop} name={companion.name} />
    </aside>
  )
}

/** Right-click on something you asked: copy it, or keep it as a saved prompt. */
function askedMenu(e: React.MouseEvent, turn: ConversationTurn) {
  openContextMenu(e, [
    { label: 'Copy', onSelect: () => void writeClipboardText(turn.content) },
    { label: 'Save as a prompt…', onSelect: () => useSavedPromptsStore.getState().show({ name: '', text: turn.content.slice(0, TEXT_MAX), on: turn.attachedChapter ? 'chapter' : turn.attached ? 'selection' : 'none' }) },
  ])
}

/** How long typing has to pause before the companion may speak up. */
const ASIDE_PAUSE_MS = 20_000
/** At most this many asides while the app is open. */
const ASIDES_PER_SESSION = 3
let asidesThisSession = 0

/**
 * An aside: one short line from the companion under "Seeing", after a pause
 * in your typing, about what you're writing (a target reached, someone missing
 * for a while; see asides.ts). Each kind speaks at most once per visit to a
 * chapter (the component is keyed by chapter), a few times a session, and
 * never while they're answering you. Names in it are chips like in replies.
 */
function AsideLine({ chapterId, name }: { chapterId: Id; name: string }) {
  const content = useProjectStore((s) => s.project.chapters[chapterId]?.content)
  const [aside, setAside] = useState<Aside | null>(null)
  // How things stood when you opened the chapter, and what's been said since.
  const [visit] = useState(() => {
    const { project } = useProjectStore.getState()
    const start: AsideStart = {
      chapterWords: project.chapters[chapterId]?.wordCount ?? 0,
      todayWords: project.writingLog?.[localDay()] ?? 0,
      sittingWords: useStatsStore.getState().sessionWords,
    }
    return { start, said: new Set<Aside['kind']>(), opened: content }
  })

  // Each edit restarts the wait; once typing has paused long enough, look for one thing worth saying.
  useEffect(() => {
    if (content === visit.opened) return
    const timer = setTimeout(() => {
      const prefs = usePrefsStore.getState()
      if (!prefs.asides || asidesThisSession >= ASIDES_PER_SESSION || useAiStore.getState().busy) return
      const { project } = useProjectStore.getState()
      const next = noticeAsides(project, chapterId, visit.start, localDay(), findAppearances(project), useStatsStore.getState().sessionWords).find(
        (a) => !prefs.asidesOff.includes(a.kind) && !visit.said.has(a.kind),
      )
      if (!next) return
      visit.said.add(next.kind)
      asidesThisSession++
      setAside(next)
    }, ASIDE_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [content, chapterId, visit])

  if (!aside) return null
  return (
    <div className="ai-aside" role="status">
      <span className="ai-aside-who">{name}</span>
      <span className="ai-aside-text">
        <Speech text={aside.text} />
      </span>
      <button
        className="ai-aside-reply"
        data-tip="Talk about it: it joins the conversation"
        onClick={() => {
          useAiStore.getState().addAside(aside.text, aside.followUps)
          setAside(null)
          requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.ai-input textarea')?.focus())
        }}
      >
        Reply
      </button>
      <button className="icon-btn ai-aside-close" aria-label="Dismiss" data-tip="Dismiss" onClick={() => setAside(null)}>
        <Icon name="close" size={13} />
      </button>
    </div>
  )
}

/** One quiet line: what the companion can see. Hover for the list; it glints when a reply used them. */
function SeeingLine({ names, chapterTitle, glintKey }: { names: string[]; chapterTitle?: string; glintKey?: string }) {
  const items = [...(chapterTitle ? [chapterTitle] : []), ...names]
  if (items.length === 0) return <div className="ai-seeing ai-seeing--empty">Open a chapter and I'll read along.</div>
  const [first, ...rest] = items
  return (
    <div key={glintKey} className={glintKey ? 'ai-seeing ai-seeing--glint' : 'ai-seeing'} data-tip={`Sees: ${items.join(', ')}`}>
      <span className="ai-seeing-label">Seeing</span> <span className="ai-seeing-first">{first}</span>
      {rest.length > 0 && <span className="ai-seeing-more"> + {rest.length} more</span>}
    </div>
  )
}

/** The empty conversation: the companion's greeting and a few ways to start, or, with no model to answer, a way to connect one. */
function EmptyState({ companion }: { companion: Companion }) {
  const project = useProjectStore((s) => s.project)
  const send = useAiStore((s) => s.send)
  const model = useModelState()
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  // Somebody from the open chapter; with none open, anybody.
  const character = useMemo(() => {
    const people = chapterId && project.chapters[chapterId] ? (findAppearances(project).byChapter[chapterId] ?? []).map((id) => project.codex[id]) : Object.values(project.codex)
    return people.find((e) => e?.kind === 'character' && e.name.trim())
  }, [project, chapterId])
  const sample = isSampleStory(project)
  const starters = sample
    ? ['Read the whole book', 'Proofread chapter 7', ASK_ANSWERS]
    : ['Where could this chapter go next?', ...(character ? [`What does ${character.name} want most?`] : []), 'What should I tighten in this chapter?']
  return (
    <>
      <div className="ai-row">
        {companion.look !== 'none' && <CompanionPortrait companion={companion} mood="happy" size={28} />}
        <div className="ai-turn-body">
          <span className="ai-sender">{companion.name}</span>
          <div className="ai-bubble ai-bubble--them">{companion.greeting}</div>
        </div>
      </div>
      {sample && <p className="ai-sample-note">This is a sample story, with ten mistakes hidden in it on purpose: five in the story, and five in the wording of chapter 7. See how many your model finds.</p>}
      {model.is === 'ready' && (
        <div className="ai-starters" aria-label="Ways to start">
          {starters.map((s) => (
            <button key={s} className="ai-chip" onClick={() => answerPlainly(s) || void send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {model.is !== 'ready' && model.is !== 'looking' && <ConnectOffer state={model} />}
    </>
  )
}

const THINKING = <span className="ai-thinking">Thinking…</span>

/** One reply: the companion's face at the mood they sent it in, their name, then a bubble or a draft card. */
function CompanionTurn({ turn, companion, firstOfRun, streaming, latest, canInsert }: { turn: ConversationTurn; companion: Companion; firstOfRun: boolean; streaming: boolean; latest: boolean; canInsert: boolean }) {
  const [copied, setCopied] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const showFace = companion.look !== 'none'
  const rehearsal = useRehearsal()
  const draft = turn.prose && !turn.error
  // Blocks of proposed edits and actions are reviewed on their cards, not read as text.
  const said = (() => {
    if (draft || turn.error) return { text: turn.content, coming: '' }
    const edits = splitEdits(turn.content)
    const actions = splitActions(edits.text)
    return { text: actions.text, coming: turn.doing ?? (edits.pending ? 'Writing up the edits…' : actions.pending ? 'Getting that ready…' : streaming && turn.thinking && actions.text ? 'Thinking…' : '') }
  })()
  return (
    <div className={`ai-row ${streaming ? 'ai-row--streaming' : ''}`}>
      {showFace && (firstOfRun ? <CompanionPortrait companion={companion} mood={streaming ? 'talking' : (turn.mood ?? 'idle')} size={28} /> : <span className="ai-face-gap" />)}
      <div className="ai-turn-body">
        {firstOfRun && <span className="ai-sender">{companion.name}</span>}
        {draft ? (
          <div className="ai-draft">
            <div className="ai-draft-text">{turn.content || (turn.thinking ? THINKING : '…')}</div>
            {!streaming && turn.content && (
              <div className="ai-draft-tools">
                {turn.draftOf ? (
                  <DraftTools text={turn.content} draftOf={turn.draftOf} />
                ) : turn.edits?.length ? null : (
                  <button disabled={!canInsert} data-tip={canInsert ? 'Goes in at the cursor, or after what you’ve selected. Nothing is replaced' : 'Open a chapter to use this'} onClick={() => editorBridge.insertProse(turn.content)}>
                    Add at the cursor
                  </button>
                )}
                <button
                  onClick={() =>
                    void writeClipboardText(turn.content).then((ok) => {
                      setCopied(ok)
                      setTimeout(() => setCopied(false), 1500)
                    })
                  }
                >
                  <Icon name="copy" size={14} />
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={`ai-bubble ai-bubble--them ${turn.error ? 'ai-bubble--error' : ''}`}>
            {said.text ? <Speech text={said.text} /> : !said.coming && (turn.thinking ? THINKING : '…')}
            {said.coming && <span className="ai-edits-coming">{said.coming}</span>}
            {turn.error && (
              <span className="ai-fix">
                <button onClick={() => useSettingsStore.getState().open('model')}>Open model settings</button>
                {turn.errorDetail && (
                  <button className="ai-fix-detail" aria-expanded={showDetail} onClick={() => setShowDetail((v) => !v)}>
                    {showDetail ? 'Hide details' : 'Details'}
                  </button>
                )}
              </span>
            )}
            {turn.error && showDetail && turn.errorDetail && <pre className="ai-error-detail">{turn.errorDetail}</pre>}
          </div>
        )}
        {!streaming && turn.cut && (
          <p className="ai-usage muted" data-tip="Its context window holds the conversation, the story notes and the reply together. Load the model with a larger one for longer replies.">
            It stops short: the model ran out of room.
            {latest && !turn.prose && (
              <button className="ai-chip" onClick={() => void useAiStore.getState().send('Go on from exactly where you stopped.')}>
                Go on
              </button>
            )}
          </p>
        )}
        {turn.bookRead && <FindingsCard name={companion.name} />}
        {turn.answers && <AnswerCard />}
        {turn.help && <HelpCard name={companion.name} />}
        {!streaming && turn.usage && <UsageNote usage={turn.usage} />}
        {!streaming && turn.edits?.length ? <EditsCard turn={{ ...turn, edits: turn.edits }} name={companion.name} /> : null}
        {!streaming && turn.actions?.length ? <ActionsCard turn={{ ...turn, actions: turn.actions }} name={companion.name} /> : null}
        {/* Taken for a request by mistake: one click sends the message as it was. */}
        {latest && turn.asked && turn.actions?.every((a) => a.status !== 'done') && (
          <div className="ai-starters ai-suggestions">
            <button className="ai-chip" onClick={() => useAiStore.getState().askInstead(turn.id)} data-tip={`Send “${turn.asked.slice(0, 80)}” to your model as a message`}>
              Just ask {companion.name}
            </button>
          </div>
        )}
        {latest && turn.rehearsal && turn.rehearsal.id === rehearsal?.id && rehearsal.cast.length > 1 && <GoOn begin />}
        {/* Follow-ups an aside offers, while it's the latest thing said. */}
        {latest && !!turn.suggestions?.length && (
          <div className="ai-starters ai-suggestions" aria-label="Ways to go on">
            {turn.suggestions.map((s) => (
              <button key={s} className="ai-chip" onClick={() => answerPlainly(s) || void useAiStore.getState().send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/** Share of the window from which a request's size is worth mentioning. */
const USAGE_NOTE_AT = 0.7

/**
 * A quiet line under a reply when its request was tight for the model's
 * window: how much it used, and how many older messages were left out to fit.
 */
function UsageNote({ usage }: { usage: NonNullable<ConversationTurn['usage']> }) {
  if (!usage.dropped && !usage.over && usage.tokens < usage.window * USAGE_NOTE_AT) return null
  const parts = [`Used about ${formatTokens(usage.tokens)} of the model's ${formatTokens(usage.window)} tokens`]
  if (usage.dropped) parts.push(`left out the ${usage.dropped === 1 ? 'oldest message' : `${usage.dropped} oldest messages`} to fit`)
  if (usage.over) parts.push('still more than fits, so the model may not see all of it')
  return (
    <p className="ai-usage muted" data-tip="Settings → Model → Context window. A larger window (set in LM Studio or Ollama, then here) lets more in.">
      {parts.join('; ')}.
    </p>
  )
}

/** Ways to ask that take turns as the message box's hint, one each time it's empty again. */
const HINTS = ['', 'Summarize this chapter', 'Read this to me', 'Proofread this chapter', 'Add a note: …', 'Open chapter 2', 'What can you do?', 'Draft this scene', 'Continue this chapter']
let hintsShown = 0

/**
 * The composer. With text selected, a chip shows the passage and offers the
 * actions that use it (they ask for a draft or for feedback).
 */
function Composer({ busy, selection, onSend, onStop, name }: { busy: boolean; selection: string; onSend: (text: string, passage?: string) => void; onStop: () => void; name: string }) {
  const [text, setText] = useState('')
  const [hint, setHint] = useState(() => HINTS[hintsShown++ % HINTS.length])
  const view = useWorkspaceStore((s) => s.view)
  const proofreading = useProofreadStore((s) => s.status === 'running')
  const proofreadKeys = useKeys('lunaris.proofread')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const note = useSavedPromptsStore((s) => s.note)
  // It's about what was selected or open then (but not cleared by this opening: it may be why it opened).
  const noted = useRef(`${view} ${selection}`)
  useEffect(() => {
    if (noted.current === `${view} ${selection}`) return
    noted.current = `${view} ${selection}`
    useSavedPromptsStore.getState().setNote('')
  }, [selection, view])
  // A line of Help was clicked: it goes in the box, to send or change.
  useEffect(
    () =>
      useComposerStore.subscribe(({ fill }) => {
        if (!fill) return
        useComposerStore.setState({ fill: '' })
        setText(fill)
        inputRef.current?.focus()
      }),
    [],
  )
  const clearText = () => {
    setText('')
    setHint(HINTS[hintsShown++ % HINTS.length])
    // It grew with the message; back to one line.
    if (inputRef.current) inputRef.current.style.height = ''
  }
  // In a rehearsal the box talks to the characters: saved prompts and the selection's actions wait.
  const rehearsal = useRehearsal()
  const names = useProjectStore((s) => (rehearsal ? castNames(s.project, rehearsal.cast) : ''))
  const slash = useSlashMenu(rehearsal ? '' : text, clearText)
  const submit = () => {
    if (!text.trim() || busy) return
    // Help is always Inkwell's own answer, never the model's.
    if (isHelp(text)) {
      answerPlainly(text)
      clearText()
      return
    }
    // A message that's only a saved prompt's name asks that prompt.
    const call = !rehearsal && calledPrompt(text, useSavedPromptsStore.getState().prompts)
    if (call) {
      if (runSavedPrompt(call)) clearText()
      return
    }
    // One that's only a request Inkwell knows is done here, with a card to undo it.
    if (answerPlainly(text)) {
      clearText()
      return
    }
    // A typed message carries the selection with it (the chip above shows what's sent).
    onSend(text, selection || undefined)
    clearText()
  }
  const excerpt = selection.length > 60 ? `${selection.slice(0, 60).trim()}…` : selection
  return (
    <div className="ai-compose">
      {selection && !rehearsal && (
        <div className="ai-selection" aria-label="Your selection">
          <span className="ai-chip ai-chip--quote" data-tip={`Sent with your message${selection.length > 60 ? `: ${selection.slice(0, 400)}` : ''}. Ask for changes (“tighten this”) and you get edits to review.`}>
            “{excerpt}”
          </span>
          {AI_ACTIONS.filter((a) => a.needsSelection).map((a) => (
            <button key={a.id} className="ai-chip" disabled={busy} onClick={() => runAiAction(a, selection)}>
              {a.label}
            </button>
          ))}
          <button
            className="ai-chip"
            disabled={proofreading || view !== 'write'}
            data-tip="Check the selected paragraphs for errors"
            data-tip-keys={proofreadKeys}
            onClick={() => void useProofreadStore.getState().run('selection')}
          >
            Proofread
          </button>
        </div>
      )}
      {slash.menu}
      {note && <p className="saved-prompts-missing" role="status">{note}</p>}
      <form
        className="ai-input"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <textarea
          ref={inputRef}
          className="field-bare"
          rows={1}
          value={text}
          placeholder={rehearsal ? (rehearsal.cast.length > 1 ? 'Say what happens…' : `Say something to ${names}…`) : hint ? `Try “${hint}”` : `Ask ${name}, or say “Help”…`}
          aria-label={rehearsal ? (rehearsal.cast.length > 1 ? `Direct ${names}` : `Talk to ${names}`) : `Message ${name}`}
          // F6 lands here first: talking to her is what her panel is for.
          data-area-start
          onChange={(e) => {
            setText(e.target.value)
            if (note) useSavedPromptsStore.getState().setNote('')
            // Grow with the message, up to about six lines.
            e.target.style.height = 'auto'
            e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`
          }}
          {...slash.aria}
          onKeyDown={(e) => {
            if (slash.onKey(e)) return
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
        />
        {busy ? (
          <button type="button" className="icon-btn ai-send" onClick={onStop} aria-label="Stop" data-tip="Stop">
            <Icon name="stop" size={16} />
          </button>
        ) : (
          <button type="submit" className="icon-btn ai-send" disabled={!text.trim()} aria-label="Send" data-tip="Send" data-tip-keys="Enter (Shift+Enter: new line)">
            <Icon name="send" size={16} />
          </button>
        )}
      </form>
    </div>
  )
}
