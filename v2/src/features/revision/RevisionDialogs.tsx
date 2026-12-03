import { useEffect, useRef, useState } from 'react'
import type { Id, RevisionPass } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { createProvider, modelErrorText } from '@/features/ai/providers'
import { useAvatarStore } from '@/features/lunaris/avatarStore'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askDelete, askText, Dialog, EmptyState } from '@/ui'
import {
  addItem,
  addPasses,
  deleteItem,
  deletePass,
  editItem,
  movePass,
  newPass,
  passList,
  passProgress,
  passState,
  renamePass,
  setPassDone,
  STARTER_PASSES,
  toggleItem,
} from './passes'
import { changePasses, useRevisionStore } from './revisionStore'
import { parsePassSuggestions, passMessages, type PassSuggestion } from './suggestPasses'
import './revision.css'

/** The revision dialogs (mounted once in the app): the passes, or one chapter's checklist. */
export function RevisionDialogs() {
  const open = useRevisionStore((s) => s.open)
  if (!open) return null
  return open.kind === 'passes' ? <PassesDialog /> : <ChapterChecklist key={open.chapterId} chapterId={open.chapterId} />
}

/**
 * The open chapter's progress through the passes, in its header: "Passes 1/4"
 * (passes done of all). Shows nothing until there are passes.
 */
export function PassesButton({ chapterId }: { chapterId: Id }) {
  const passes = useProjectStore((s) => s.project.passes)
  const chapter = useProjectStore((s) => s.project.chapters[chapterId])
  if (!passes?.length || !chapter) return null
  const done = passes.filter((p) => passState(p, chapter).done).length
  return (
    <button
      className={done === passes.length ? 'revision-chip revision-chip--done' : 'revision-chip'}
      onClick={() => useRevisionStore.getState().showChapter(chapterId)}
      data-tip="This chapter's revision checklist"
    >
      Passes {done}/{passes.length}
    </button>
  )
}

/** One chapter's checklist: every pass, each item a tick box. */
function ChapterChecklist({ chapterId }: { chapterId: Id }) {
  const project = useProjectStore((s) => s.project)
  const close = useRevisionStore((s) => s.close)
  const chapter = project.chapters[chapterId]
  const passes = passList(project)
  if (!chapter) return null
  const number = project.chapterOrder.indexOf(chapterId) + 1

  return (
    <Dialog
      title={`Revision: ${chapter.title}`}
      onClose={close}
      width={480}
      initialFocus="action"
      actions={
        <>
          <button onClick={() => useRevisionStore.getState().showPasses()}>Edit passes…</button>
          <button className="primary" onClick={close}>
            Done
          </button>
        </>
      }
    >
      {passes.length === 0 ? (
        <EmptyState title="No revision passes yet" compact action={{ label: 'Set up passes', onClick: () => useRevisionStore.getState().showPasses() }}>
          A pass is one round of revision with a short checklist, worked through chapter by chapter.
        </EmptyState>
      ) : (
        <div className="revision-checklist" aria-label={`Revision checklist for chapter ${number}`}>
          {passes.map((pass) => {
            const state = passState(pass, chapter)
            const ticked = new Set(chapter.passes?.[pass.id]?.checked ?? [])
            return (
              <section key={pass.id} className="revision-pass">
                <h3 className={state.done ? 'revision-pass-name revision-pass-name--done' : 'revision-pass-name'}>
                  {pass.name || 'Untitled pass'}
                  {state.total > 0 && (
                    <span className="revision-count">
                      {state.checked}/{state.total}
                    </span>
                  )}
                </h3>
                {pass.items.length ? (
                  pass.items.map((item) => (
                    <label key={item.id} className="revision-item">
                      <input type="checkbox" checked={ticked.has(item.id)} onChange={() => changePasses((p) => toggleItem(p, chapterId, pass.id, item.id), 'tick a revision item')} />
                      <span>{item.text}</span>
                    </label>
                  ))
                ) : (
                  <label className="revision-item">
                    <input type="checkbox" checked={state.done} onChange={(e) => changePasses((p) => setPassDone(p, chapterId, pass.id, e.target.checked), 'mark a pass done')} />
                    <span>Done in this chapter</span>
                  </label>
                )}
              </section>
            )
          })}
        </div>
      )}
    </Dialog>
  )
}

/** Set up passes (from a common set, the companion, or by hand) and see every chapter's progress. */
function PassesDialog() {
  const project = useProjectStore((s) => s.project)
  const close = useRevisionStore((s) => s.close)
  const companion = useCompanionStore((s) => s.active())
  const passes = passList(project)
  const [suggestions, setSuggestions] = useState<PassSuggestion[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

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
      for await (const chunk of provider.streamChat({ messages: passMessages(now), signal: abort.current.signal, temperature: 0.6, maxTokens: 1500 })) reply += chunk
      const found = parsePassSuggestions(reply, now)
      setSuggestions(found)
      setStatus(found.length ? '' : 'No new passes came back. Try again.')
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

  const take = (list: PassSuggestion[]) => {
    changePasses((p) => addPasses(p, list.map((s) => newPass(s.name, s.items))), list.length === 1 ? 'add a revision pass' : 'add revision passes')
    setSuggestions((all) => all.filter((s) => !list.includes(s)))
  }
  const addNew = async () => {
    const name = (await askText({ title: 'New revision pass', label: 'What the pass is about', placeholder: 'e.g. Tension, or Voice', confirmLabel: 'Add' }))?.trim()
    if (name) changePasses((p) => addPasses(p, [newPass(name)]), 'add a revision pass')
  }

  const askButton = (
    <button onClick={() => void suggest()} disabled={busy} data-tip="From the book's title and chapter synopses">
      {busy ? 'Asking…' : passes.length ? `Ask ${companion.name} for more` : `Ask ${companion.name} to suggest passes`}
    </button>
  )

  return (
    <Dialog title="Revision passes" onClose={close} width={760} initialFocus="action" actions={<button className="primary" onClick={close}>Done</button>}>
      {passes.length === 0 ? (
        <EmptyState
          title="No revision passes yet"
          action={{ label: 'Start from a common set', onClick: () => changePasses((p) => addPasses(p, STARTER_PASSES.map((s) => newPass(s.name, s.items))), 'add revision passes') }}
        >
          A pass is one round of revision with one focus (structure, characters, a line edit) and a short checklist, worked through chapter by chapter.
        </EmptyState>
      ) : (
        <Progress />
      )}

      {suggestions.length > 0 && (
        <section className="revision-section">
          <h3>{companion.name} suggests</h3>
          <div className="revision-suggestions">
            {suggestions.map((s) => (
              <div key={s.name} className="revision-suggestion">
                <div className="revision-suggestion-head">
                  <strong>{s.name}</strong>
                  <span>
                    <button onClick={() => take([s])}>Add</button>
                    <button className="icon-btn" onClick={() => setSuggestions((all) => all.filter((x) => x !== s))} aria-label={`Dismiss ${s.name}`} data-tip="Dismiss">
                      ×
                    </button>
                  </span>
                </div>
                {s.items.length > 0 && (
                  <ul>
                    {s.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
          {suggestions.length > 1 && <button onClick={() => take(suggestions)}>Add all {suggestions.length}</button>}
        </section>
      )}

      {passes.length > 0 && (
        <section className="revision-section">
          <h3>Passes and checklists</h3>
          {passes.map((pass, i) => (
            <PassEditor key={pass.id} pass={pass} first={i === 0} last={i === passes.length - 1} />
          ))}
        </section>
      )}

      <div className="revision-foot">
        {passes.length > 0 && <button onClick={() => void addNew()}>+ New pass</button>}
        {askButton}
        {busy && <button onClick={() => abort.current?.abort()}>Stop</button>}
        {status && (
          <p className="revision-status" role="status">
            {status}
          </p>
        )}
      </div>
    </Dialog>
  )
}

/** Every chapter against every pass: ✓ when done, "2/3" part-way. Click a cell to mark it all done (or not). */
function Progress() {
  const project = useProjectStore((s) => s.project)
  const passes = passList(project)
  const chapters = project.chapterOrder.flatMap((id) => (project.chapters[id] ? [project.chapters[id]] : []))
  if (!chapters.length) return <p className="revision-status">Add chapters to track them through the passes.</p>
  const open = (id: Id) => {
    useRevisionStore.getState().close()
    useWorkspaceStore.getState().openChapter(id)
  }

  return (
    <section className="revision-section">
      <h3>Progress</h3>
      <div className="revision-grid-wrap">
        <table className="revision-grid">
          <thead>
            <tr>
              <th scope="col">Chapter</th>
              {passes.map((p) => {
                const { done, of } = passProgress(project, p)
                return (
                  <th key={p.id} scope="col" data-tip={`${p.name}: ${done} of ${of} chapters done`}>
                    <span className="revision-grid-pass">{p.name || 'Untitled pass'}</span>
                    <span className="revision-count">
                      {done}/{of}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {chapters.map((c, i) => (
              <tr key={c.id}>
                <th scope="row">
                  <button className="revision-grid-chapter" onClick={() => useRevisionStore.getState().showChapter(c.id)} data-tip="Open its checklist">
                    {i + 1} · {c.title}
                  </button>
                  <button className="icon-btn" onClick={() => open(c.id)} aria-label={`Write ${c.title}`} data-tip="Write">
                    →
                  </button>
                </th>
                {passes.map((p) => {
                  const s = passState(p, c)
                  const label = s.done ? 'Done' : s.total && s.checked ? `${s.checked} of ${s.total}` : 'Not started'
                  return (
                    <td key={p.id}>
                      <button
                        className={s.done ? 'revision-cell revision-cell--done' : s.checked ? 'revision-cell revision-cell--part' : 'revision-cell'}
                        onClick={() => changePasses((q) => setPassDone(q, c.id, p.id, !s.done), s.done ? 'reopen a pass' : 'mark a pass done')}
                        aria-label={`${c.title}, ${p.name}: ${label}. ${s.done ? 'Mark not done' : 'Mark done'}.`}
                        data-tip={`${label} · click to ${s.done ? 'reopen' : 'mark done'}`}
                      >
                        {s.done ? '✓' : s.checked ? `${s.checked}/${s.total}` : ''}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** One pass: its name and checklist, edited in place. */
function PassEditor({ pass, first, last }: { pass: RevisionPass; first: boolean; last: boolean }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const text = draft.trim()
    if (!text) return
    changePasses((p) => addItem(p, pass.id, text).project, 'add a checklist item')
    setDraft('')
  }
  const remove = async () => {
    if (await askDelete({ title: `Delete “${pass.name || 'Untitled pass'}”?`, message: 'Its checklist and every chapter’s progress in it go too.', confirmLabel: 'Delete', danger: true })) {
      changePasses((p) => deletePass(p, pass.id), 'delete a revision pass')
    }
  }

  return (
    <div className="revision-editor">
      <div className="revision-editor-head">
        <input
          className="revision-name"
          value={pass.name}
          placeholder="Name the pass"
          onChange={(e) => changePasses((p) => renamePass(p, pass.id, e.target.value), 'rename a pass', `pass:${pass.id}`)}
          aria-label="Pass name"
        />
        <button className="icon-btn" disabled={first} onClick={() => changePasses((p) => movePass(p, pass.id, -1), 'move a pass')} aria-label={`Move ${pass.name} earlier`} data-tip="Earlier">
          ↑
        </button>
        <button className="icon-btn" disabled={last} onClick={() => changePasses((p) => movePass(p, pass.id, 1), 'move a pass')} aria-label={`Move ${pass.name} later`} data-tip="Later">
          ↓
        </button>
        <button className="icon-btn" onClick={() => void remove()} aria-label={`Delete ${pass.name}`} data-tip="Delete the pass">
          ×
        </button>
      </div>
      <ul className="revision-items">
        {pass.items.map((item) => (
          <li key={item.id}>
            <input
              value={item.text}
              onChange={(e) => changePasses((p) => editItem(p, pass.id, item.id, e.target.value), 'edit a checklist item', `item:${item.id}`)}
              aria-label="Checklist item"
            />
            <button className="icon-btn" onClick={() => changePasses((p) => deleteItem(p, pass.id, item.id), 'delete a checklist item')} aria-label={`Delete “${item.text}”`} data-tip="Delete the item">
              ×
            </button>
          </li>
        ))}
        <li>
          <input
            value={draft}
            placeholder="+ Add something to check"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            onBlur={add}
            aria-label={`New item for ${pass.name}`}
          />
        </li>
      </ul>
    </div>
  )
}
