import { useEffect, useRef, useState } from 'react'
import { editorBridge } from '@/features/editor/editorBridge'
import { LunarisAvatar } from '@/features/lunaris/LunarisAvatar'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { ProofreadPanel } from '@/features/proofread/ProofreadPanel'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { AI_ACTIONS } from './actions'
import { useAiStore } from './aiStore'
import { ProviderSettings } from './ProviderSettings'
import './ai.css'

/** Lunaris's panel: chat, one-click actions on the selection, and inserting replies. */
export function AiPanel() {
  const { turns, busy, send, stop, clear, provider } = useAiStore()
  const selection = useWorkspaceStore((s) => s.selection)
  const view = useWorkspaceStore((s) => s.view)
  const proofreading = useProofreadStore((s) => s.status === 'running')
  const [draft, setDraft] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [turns])

  const submit = () => {
    void send(draft)
    setDraft('')
  }

  return (
    <aside className="ai-panel" aria-label="Lunaris">
      <header className="ai-head">
        <LunarisAvatar size={40} />
        <div className="ai-head-text">
          <strong>Lunaris</strong>
          <span>{provider.model || 'no model set'}</span>
        </div>
        <button className="icon-btn" data-tip="Model settings" onClick={() => setSettingsOpen((o) => !o)}>⚙</button>
        <button className="icon-btn" data-tip="Clear conversation" onClick={clear}>⟲</button>
      </header>

      {settingsOpen && <ProviderSettings />}

      <div className="ai-selection">
        {selection
          ? <>Selected: <q>{selection.length > 120 ? selection.slice(0, 120) + '…' : selection}</q></>
          : <span className="muted">Select text in a chapter to use it with an action.</span>}
      </div>

      <div className="ai-actions">
        {AI_ACTIONS.map((a) => (
          <button
            key={a.id}
            disabled={busy || (a.needsSelection && !selection)}
            onClick={() => void send(a.prompt(selection), { proseOnly: a.proseOnly })}
          >
            {a.label}
          </button>
        ))}
        <button
          disabled={proofreading || view !== 'write'}
          onClick={() => void useProofreadStore.getState().run(selection ? 'selection' : 'chapter')}
          data-tip={selection ? 'Check the selected paragraphs for errors' : 'Check this chapter for errors'}
          data-tip-keys="F7"
        >
          Proofread
        </button>
      </div>

      <ProofreadPanel />

      <div className="ai-log" ref={logRef}>
        {turns.length === 0 && (
          <p className="muted">
            Ask about your story. Lunaris automatically gets the current chapter, your selection,
            and any characters, items or places they mention.
          </p>
        )}
        {turns.map((t) => (
          <div key={t.id} className={`ai-turn ai-turn--${t.role} ${t.error ? 'ai-turn--error' : ''}`}>
            <div className="ai-turn-text">{t.content || '…'}</div>
            {t.role === 'assistant' && t.content && !t.error && (
              <div className="ai-turn-tools">
                {t.contextUsed && t.contextUsed.length > 0 && (
                  <span className="muted" data-tip={`Story notes sent: ${t.contextUsed.join(', ')}`}>
                    Used {t.contextUsed.length} note{t.contextUsed.length === 1 ? '' : 's'}
                  </span>
                )}
                {view === 'write' && (
                  <button onClick={() => editorBridge.insertProse(t.content)}>Insert</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <form className="ai-compose" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <textarea
          rows={3}
          value={draft}
          placeholder="Ask Lunaris…  (Enter to send, Shift+Enter for new line)"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
          }}
        />
        {busy ? <button type="button" onClick={stop}>Stop</button> : <button type="submit">Send</button>}
      </form>
    </aside>
  )
}
