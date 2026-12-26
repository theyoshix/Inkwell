import { useState } from 'react'
import { newId } from '@/domain/types'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { askConfirm, Dialog, EmptyState, Select, Switch } from '@/ui'
import { NAME_MAX, nameProblem, PROMPT_SCOPES, TEXT_MAX, type PromptScope } from './savedPrompts'
import { useSavedPromptsStore, type PromptDraft } from './savedPromptsStore'
import './savedPrompts.css'

/** Saved prompts (Story → Saved prompts), when open: the list, or one being written. */
export function SavedPromptsDialog() {
  const open = useSavedPromptsStore((s) => s.open)
  const draft = useSavedPromptsStore((s) => s.draft)
  if (!open) return null
  return draft ? <PromptForm key={draft.id ?? 'new'} start={draft} /> : <PromptList />
}

const BLANK: PromptDraft = { name: '', text: '', on: 'chapter' }

function PromptList() {
  const { prompts, setDraft, close } = useSavedPromptsStore()
  const name = useActiveCompanion().name
  return (
    <Dialog
      title="Saved prompts"
      onClose={close}
      width={560}
      initialFocus="action"
      actions={
        <>
          <button onClick={close}>Close</button>
          <button className="primary" onClick={() => setDraft(BLANK)}>
            New prompt
          </button>
        </>
      }
    >
      {prompts.length > 0 ? (
        <>
          <p className="muted saved-prompts-note">Say or type a prompt’s name to {name} to ask it, or type / to see them all. They’re in the command palette too.</p>
          <ul className="saved-prompts" aria-label="Your prompts">
            {prompts.map((p) => (
              <li key={p.id}>
                <button onClick={() => setDraft(p)}>
                  <span className="saved-prompts-name">{p.name}</span>
                  <span className="saved-prompts-text">{p.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState title="No saved prompts yet">Write down something you often ask {name}, and give it a name. After that, the name is all you have to say.</EmptyState>
      )}
    </Dialog>
  )
}

function PromptForm({ start }: { start: PromptDraft }) {
  const { prompts, save, remove, setDraft, close } = useSavedPromptsStore()
  const companion = useActiveCompanion().name
  const [draft, setLocal] = useState(start)
  const [tried, setTried] = useState(false)
  const change = (patch: Partial<PromptDraft>) => setLocal((d) => ({ ...d, ...patch }))
  const problem = nameProblem(draft.name, prompts, draft.id) ?? (draft.text.trim() ? null : `Write what to ask ${companion}.`)
  const submit = () => {
    setTried(true)
    if (problem) return
    const { draft: prose, ...rest } = draft
    save({ ...rest, id: draft.id ?? newId('pr'), name: draft.name.trim(), text: draft.text.trim(), ...(prose && { draft: true }) })
    setDraft(null)
  }
  const drop = async () => {
    if (!draft.id || !(await askConfirm({ title: `Delete “${start.name}”?`, message: 'This can’t be undone.', confirmLabel: 'Delete', danger: true }))) return
    remove(draft.id)
    setDraft(null)
  }
  return (
    <Dialog
      title={draft.id ? 'Edit prompt' : 'New prompt'}
      onClose={close}
      width={560}
      actions={
        <>
          {draft.id && <button onClick={() => void drop()}>Delete…</button>}
          <button onClick={() => setDraft(null)}>Back</button>
          <button className="primary" onClick={submit}>
            Save
          </button>
        </>
      }
    >
      <label>
        Name
        <input value={draft.name} maxLength={NAME_MAX} placeholder="Punch up" onChange={(e) => change({ name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label>
        What to ask {companion}
        <textarea rows={5} value={draft.text} maxLength={TEXT_MAX} placeholder="Find the flattest sentences and suggest sharper ones, keeping my voice." onChange={(e) => change({ text: e.target.value })} />
      </label>
      <label>
        Works on
        <Select<PromptScope> value={draft.on} options={[...PROMPT_SCOPES]} onChange={(on) => change({ on })} ariaLabel="What the prompt works on" />
      </label>
      <Switch label="Answer with prose I can put in the chapter, and nothing else" checked={!!draft.draft} onChange={(on) => change({ draft: on })} />
      {tried && problem && (
        <p className="saved-prompts-problem" role="alert">
          {problem}
        </p>
      )}
    </Dialog>
  )
}
