import { useState, type KeyboardEvent } from 'react'
import type { OwnStructure, OwnStructureId, Project, StoryBeat, StructureId } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askConfirm, askDelete, askText, Dialog, Icon } from '@/ui'
import { STRUCTURES } from './builtins'
import { addBeat, addStructure, copyStructure, editBeat, newStructure, parseShare, removeBeat, removeStructure, renameStructure, sameStructure } from './ownStructures'
import { useStructureStore } from './structureStore'
import { beatName, setStructure, type Structure } from './structures'
import './structure.css'

const change = (fn: (p: Project) => Project, label: string, key?: string) => useProjectStore.getState().change(fn, { label, key })

/** Story structures: choose one to show beside the outline, or make and edit your own. */
export function StructuresDialog() {
  const open = useStructureStore((s) => s.open)
  const editing = useStructureStore((s) => s.editing)
  const structure = useProjectStore((s) => s.project.structure?.own?.find((o) => o.id === editing))
  if (!open) return null
  // One undone or removed while it was open: back to the list.
  return structure ? <Editor key={structure.id} structure={structure} /> : <StructureList />
}

/** Show a structure and go to the outline to see it. */
function use(id: StructureId) {
  change((p) => setStructure(p, id), 'show a structure')
  useWorkspaceStore.getState().showOutline()
  useStructureStore.getState().close()
}

/** Copy a structure into the writer's own and open it for editing. */
function copy(from: Structure) {
  let id: OwnStructureId | undefined
  change((p) => {
    const made = copyStructure(p, from)
    id = made.id
    return made.project
  }, 'copy a structure')
  if (id) useStructureStore.getState().edit(id)
}

function StructureList() {
  const own = useProjectStore((s) => s.project.structure?.own) ?? []
  const shown = useProjectStore((s) => s.project.structure?.template)
  const kept = useStructureStore((s) => s.kept).filter((k) => !own.some((s) => s.id === k.id))
  const { close, edit, forget } = useStructureStore.getState()

  const make = async () => {
    const name = (await askText({ title: 'New structure', label: 'Name', placeholder: 'e.g. My heist, or Dual timeline', confirmLabel: 'Make it' }))?.trim()
    if (!name) return
    const made = newStructure(name)
    change((p) => addBeat(addStructure(p, made), made.id), 'make a structure')
    edit(made.id)
  }
  const stopKeeping = async (s: OwnStructure) => {
    const ok = await askConfirm({ title: `Stop offering “${s.name}”?`, message: "It won't be offered in other books any more. Books already using it keep theirs.", confirmLabel: 'Stop offering it', danger: true })
    if (ok) forget(s.id)
  }

  return (
    <Dialog
      title="Story structures"
      onClose={close}
      width={680}
      initialFocus="action"
      actions={
        <>
          {shown && <button onClick={() => change((p) => setStructure(p, undefined), 'hide the structure')}>Show none</button>}
          <button className="primary" onClick={close}>
            Done
          </button>
        </>
      }
    >
      <p className="structure-hint">The one you use shows beside the outline, to place your chapters on. Switching keeps every placement.</p>

      <section className="structures-section" aria-label="Your own">
        <h3>Your own</h3>
        {own.length === 0 && kept.length === 0 && <p className="structure-hint">None yet. Start from nothing, or copy one below and change it.</p>}
        <ul className="structures-list">
          {own.map((s) => (
            <Row key={s.id} structure={s} shown={shown === s.id}>
              <button onClick={() => edit(s.id)}>Edit</button>
            </Row>
          ))}
          {kept.map((s) => (
            <Row key={s.id} structure={s} shown={false} note="Kept from another book" onUse={() => {
              change((p) => addStructure(p, s), 'use a structure')
              useWorkspaceStore.getState().showOutline()
              close()
            }}>
              <button className="icon-btn" onClick={() => void stopKeeping(s)} aria-label={`Stop offering ${s.name}`} data-tip="Stop offering it">
                <Icon name="close" size={14} />
              </button>
            </Row>
          ))}
        </ul>
        <button onClick={() => void make()}>+ New structure</button>
      </section>

      <section className="structures-section" aria-label="From Inkwell">
        <h3>From Inkwell</h3>
        <ul className="structures-list">
          {STRUCTURES.map((s) => (
            <Row key={s.id} structure={s} shown={shown === s.id}>
              <button onClick={() => copy(s)} data-tip="Make your own version to change">
                Copy
              </button>
            </Row>
          ))}
        </ul>
      </section>
    </Dialog>
  )
}

/** One structure in the list: its name, what it's for, its beats on request, and Use. */
function Row({ structure, shown, note, onUse, children }: { structure: Structure; shown: boolean; note?: string; onUse?: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const count = structure.beats.length
  const name = structure.name.trim() || 'Untitled structure'
  return (
    <li className={shown ? 'structures-row structures-row--shown' : 'structures-row'}>
      <div className="structures-row-line">
        <div className="structures-row-text">
          <strong>{name}</strong>
          {(structure.about || note) && <span className="structure-hint">{structure.about ?? note}</span>}
        </div>
        <button className="structures-beats-toggle" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={`${count} beats of ${name}`}>
          {count} {count === 1 ? 'beat' : 'beats'}
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={13} />
        </button>
        {children}
        {shown ? <span className="structures-shown">In use</span> : <button onClick={onUse ?? (() => use(structure.id))} aria-label={`Use ${name}`}>Use</button>}
      </div>
      {open && (
        <ol className="structures-beats">
          {structure.beats.map((b) => (
            <li key={b.id}>
              <span className="structures-at">{Math.round(b.at * 100)}%</span>
              <span>
                <strong>{beatName(b)}</strong> {b.about}
              </span>
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}

/** One of the writer's own structures: its name and beats, edited in place. */
function Editor({ structure }: { structure: OwnStructure }) {
  const kept = useStructureStore((s) => s.kept.find((k) => k.id === structure.id))
  const { close, show, keep, forget } = useStructureStore.getState()
  const id = structure.id
  // The beat just added gets the cursor.
  const [added, setAdded] = useState<string | null>(null)

  const add = () => {
    change((p) => addBeat(p, id), 'add a beat')
    const before = new Set(structure.beats.map((b) => b.id))
    const now = useProjectStore.getState().project.structure?.own?.find((s) => s.id === id)
    setAdded(now?.beats.find((b) => !before.has(b.id))?.id ?? null)
  }
  const remove = async () => {
    const ok = await askDelete({
      title: `Delete “${structure.name.trim() || 'Untitled structure'}”?`,
      message: `The structure goes from this book, with the chapters placed on it. The chapters themselves stay.${kept ? ' The copy kept for other books stays too.' : ''}`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    change((p) => removeStructure(p, id), 'delete a structure')
    show()
  }

  return (
    <Dialog
      title="Edit structure"
      onClose={close}
      width={680}
      actions={
        <>
          <button onClick={show}>All structures</button>
          <button className="primary" onClick={close}>
            Done
          </button>
        </>
      }
    >
      <input
        className="structures-name"
        value={structure.name}
        placeholder="Untitled structure"
        aria-label="Structure's name"
        onChange={(e) => change((p) => renameStructure(p, id, e.target.value), 'rename a structure', `structure:${id}`)}
      />
      <p className="structure-hint">Beats stay in the order they fall. Change a beat’s percentage (how far through the book it comes) to move it.</p>
      <ol className="structures-edit" aria-label="Beats">
        {structure.beats.map((b) => (
          <BeatRow key={b.id} structureId={id} beat={b} focus={b.id === added} />
        ))}
      </ol>
      <button onClick={add}>+ Add beat</button>

      <div className="structures-foot">
        {!kept ? (
          <button onClick={() => keep(structure)} data-tip="Saves a copy on this computer, offered in every book">
            Keep for other books
          </button>
        ) : sameStructure(kept, structure) ? (
          <span className="structure-hint">
            Kept for other books. <button onClick={() => forget(id)}>Stop</button>
          </span>
        ) : (
          <button onClick={() => keep(structure)} data-tip="Other books are offered the version as it is now">
            Update the copy for other books
          </button>
        )}
        <button className="structures-delete" onClick={() => void remove()}>
          Delete…
        </button>
      </div>
    </Dialog>
  )
}

/** One beat being edited. Its place is kept on Enter or leaving the field, so the row doesn't jump while it's typed. */
function BeatRow({ structureId, beat, focus }: { structureId: OwnStructureId; beat: StoryBeat; focus: boolean }) {
  const saved = String(Math.round(beat.at * 1000) / 10)
  const [share, setShare] = useState(saved)
  const [shown, setShown] = useState(saved)
  if (shown !== saved) {
    setShown(saved)
    setShare(saved)
  }
  const edit = (patch: Partial<Omit<StoryBeat, 'id'>>) => change((p) => editBeat(p, structureId, beat.id, patch), 'edit a beat', `beat:${beat.id}`)
  const keepShare = () => {
    const at = parseShare(share)
    if (at === null || at === beat.at) setShare(saved)
    else edit({ at })
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    keepShare()
  }
  const name = beatName(beat)
  return (
    <li className="structures-beat">
      <label className="structures-share">
        <input value={share} inputMode="decimal" onChange={(e) => setShare(e.target.value)} onBlur={keepShare} onKeyDown={onKeyDown} aria-label={`Where ${name} falls, in percent`} />%
      </label>
      <input value={beat.name} placeholder="Beat" autoFocus={focus} onChange={(e) => edit({ name: e.target.value })} aria-label="Beat's name" />
      <input value={beat.about} placeholder="What happens on it" onChange={(e) => edit({ about: e.target.value })} aria-label={`What happens on ${name}`} />
      <button className="icon-btn" onClick={() => change((p) => removeBeat(p, structureId, beat.id), 'remove a beat')} aria-label={`Remove ${name}`} data-tip="Remove this beat">
        <Icon name="close" size={14} />
      </button>
    </li>
  )
}
