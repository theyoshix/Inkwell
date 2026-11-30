import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { editorBridge } from '@/features/editor/editorBridge'
import { useAvatarStore, type AvatarMood } from '@/features/lunaris/avatarStore'
import type { Companion } from '@/features/lunaris/companion'
import { useActiveCompanion, useCompanionStore } from '@/features/lunaris/companionStore'
import { CompanionPortrait, LunarisAvatar } from '@/features/lunaris/LunarisAvatar'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { ProofreadPanel } from '@/features/proofread/ProofreadPanel'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { writeClipboardText } from '@/lib/platform/clipboard'
import { docToText } from '@/lib/text/words'
import { Icon, openContextMenu, useKeys, useSettingsStore } from '@/ui'
import { AI_ACTIONS } from './actions'
import { useAiStore, type ConversationTurn } from './aiStore'
import { buildContext } from './context/buildContext'
import { SpottedNames } from './SpottedNames'
import './ai.css'

/** A reply's text with *mannerisms* set as quiet stage directions (italic, muted). */
function Speech({ text }: { text: string }) {
  const parts = text.split(/(\*[^*\n]{2,80}\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        /^\*[^*\n]{2,80}\*$/.test(p) ? (
          <em key={i} className="ai-mannerism">
            {p.slice(1, -1)}
          </em>
        ) : (
          p
        ),
      )}
    </>
  )
}

/** What the companion is doing, in plain words, under their name. */
function statusLine(mood: AvatarMood, failing: boolean, chapterTitle: string | undefined): string {
  if (mood === 'thinking') return 'Thinking…'
  if (mood === 'talking') return 'Writing…'
  if (failing) return "Can't reach your model"
  return chapterTitle ? `Reading “${chapterTitle}” with you` : 'Here with your story'
}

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
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [turns])

  const project = useDeferredValue(useProjectStore((s) => s.project))
  const chapter = activeChapterId ? project.chapters[activeChapterId] : undefined
  const chapterTitle = view === 'write' ? chapter?.title : undefined
  // What they'd see if you asked now: the chapter you're in, plus the story notes it (and your selection) mention.
  const seeing = useMemo(() => {
    const ctx = buildContext({ codex: Object.values(project.codex), chapter, chapterText: chapter ? docToText(chapter.content) : '', selection })
    return ctx.included.map((e) => e.name)
  }, [project, chapter, selection])

  const last = turns[turns.length - 1]
  const failing = !!last?.error

  const portraitMenu = (e: React.MouseEvent) =>
    openContextMenu(e, [
      { label: 'Companion settings…', onSelect: () => useSettingsStore.getState().open('companion') },
      { label: 'Model settings…', onSelect: () => useSettingsStore.getState().open('model') },
    ])

  return (
    <aside className="ai-panel" aria-label={companion.name} style={{ '--companion': companion.color } as CSSProperties}>
      <header className="ai-head">
        <div className={`ai-presence ai-presence--${mood}`} onContextMenu={portraitMenu} data-tip={`${companion.name}: right-click for settings`}>
          <LunarisAvatar size={40} />
        </div>
        <div className="ai-head-text">
          <strong className="ai-name">{companion.name}</strong>
          <span aria-live="polite">{statusLine(mood, failing, chapterTitle)}</span>
        </div>
        <button className="icon-btn" data-tip="Start a new conversation" aria-label="Start a new conversation" disabled={turns.length === 0 || busy} onClick={clear}>
          <Icon name="refresh" size={16} />
        </button>
        <button className="icon-btn" data-tip={`Let ${companion.name} rest (they'll peek in at the edge)`} data-tip-keys={hideKeys} aria-label={`Hide ${companion.name}`} onClick={() => useWorkspaceStore.getState().toggleAiPanel()}>
          <Icon name="chevronRight" size={16} />
        </button>
      </header>

      <SeeingLine names={seeing} chapterTitle={chapter?.title} glintKey={last?.role === 'assistant' && !busy && last.contextUsed?.length ? last.id : undefined} />

      {view === 'write' && chapter && <SpottedNames chapter={chapter} />}

      <ProofreadPanel />

      <div className="ai-log" ref={logRef}>
        {turns.length === 0 && <EmptyState companion={companion} />}
        {turns.map((t, i) =>
          t.role === 'user' ? (
            <div key={t.id} className="ai-row ai-row--you">
              <div className="ai-bubble ai-bubble--you">{t.content}</div>
            </div>
          ) : (
            <CompanionTurn
              key={t.id}
              turn={t}
              companion={useCompanionStore.getState().all().find((c) => c.id === t.companionId) ?? companion}
              firstOfRun={turns[i - 1]?.role !== 'assistant'}
              streaming={busy && i === turns.length - 1}
              canInsert={view === 'write'}
            />
          ),
        )}
      </div>

      <Composer busy={busy} selection={selection} onSend={(text, prose) => void send(text, { proseOnly: prose })} onStop={stop} name={companion.name} />
    </aside>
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

/** The empty conversation: the companion's greeting and a few ways to start. */
function EmptyState({ companion }: { companion: Companion }) {
  const project = useProjectStore((s) => s.project)
  const send = useAiStore((s) => s.send)
  const character = Object.values(project.codex).find((e) => e.kind === 'character')
  const starters = [
    'Where could this chapter go next?',
    ...(character ? [`What does ${character.name} want most?`] : []),
    'What should I tighten in this chapter?',
  ]
  return (
    <>
      <div className="ai-row">
        {companion.look !== 'none' && <CompanionPortrait companion={companion} mood="happy" size={28} />}
        <div className="ai-turn-body">
          <span className="ai-sender">{companion.name}</span>
          <div className="ai-bubble ai-bubble--them">{companion.greeting}</div>
        </div>
      </div>
      <div className="ai-starters" aria-label="Ways to start">
        {starters.map((s) => (
          <button key={s} className="ai-chip" onClick={() => void send(s)}>
            {s}
          </button>
        ))}
      </div>
    </>
  )
}

/** One reply: the companion's face at the mood they sent it in, their name, then a bubble or a draft card. */
function CompanionTurn({ turn, companion, firstOfRun, streaming, canInsert }: { turn: ConversationTurn; companion: Companion; firstOfRun: boolean; streaming: boolean; canInsert: boolean }) {
  const [copied, setCopied] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const showFace = companion.look !== 'none'
  const draft = turn.prose && !turn.error
  return (
    <div className={`ai-row ${streaming ? 'ai-row--streaming' : ''}`}>
      {showFace && (firstOfRun ? <CompanionPortrait companion={companion} mood={streaming ? 'talking' : (turn.mood ?? 'idle')} size={28} /> : <span className="ai-face-gap" />)}
      <div className="ai-turn-body">
        {firstOfRun && <span className="ai-sender">{companion.name}</span>}
        {draft ? (
          <div className="ai-draft">
            <div className="ai-draft-text">{turn.content || '…'}</div>
            {!streaming && turn.content && (
              <div className="ai-draft-tools">
                <button disabled={!canInsert} data-tip={canInsert ? 'Replaces your selection, or goes in at the cursor' : 'Open a chapter to use this'} onClick={() => editorBridge.insertProse(turn.content)}>
                  Use in chapter
                </button>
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
            {turn.content ? <Speech text={turn.content} /> : '…'}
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
      </div>
    </div>
  )
}

/**
 * The composer. With text selected, a chip shows the passage and offers the
 * actions that use it (they ask for a draft or for feedback).
 */
function Composer({ busy, selection, onSend, onStop, name }: { busy: boolean; selection: string; onSend: (text: string, prose: boolean) => void; onStop: () => void; name: string }) {
  const [text, setText] = useState('')
  const view = useWorkspaceStore((s) => s.view)
  const proofreading = useProofreadStore((s) => s.status === 'running')
  const proofreadKeys = useKeys('lunaris.proofread')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const submit = () => {
    if (!text.trim() || busy) return
    onSend(text, false)
    setText('')
    // It grew with the message; back to one line.
    if (inputRef.current) inputRef.current.style.height = ''
  }
  const excerpt = selection.length > 60 ? `${selection.slice(0, 60).trim()}…` : selection
  return (
    <div className="ai-compose">
      {selection && (
        <div className="ai-selection" aria-label="Your selection">
          <span className="ai-chip ai-chip--quote" data-tip={selection.length > 60 ? selection.slice(0, 400) : undefined}>
            “{excerpt}”
          </span>
          {AI_ACTIONS.filter((a) => a.needsSelection).map((a) => (
            <button key={a.id} className="ai-chip" disabled={busy} onClick={() => onSend(a.prompt(selection), a.proseOnly)}>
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
          placeholder={`Ask ${name}…`}
          aria-label={`Message ${name}`}
          onChange={(e) => {
            setText(e.target.value)
            // Grow with the message, up to about six lines.
            e.target.style.height = 'auto'
            e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`
          }}
          onKeyDown={(e) => {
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
