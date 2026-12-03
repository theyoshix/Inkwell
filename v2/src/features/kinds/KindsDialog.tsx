import { useRef, useState, type KeyboardEvent } from 'react'
import { addKind, BUILTIN_KINDS, entriesOfKind, FACE_SHAPES, kindLabelProblem, kindPlural, newKind, parseFields, removeKind, updateKind } from '@/domain/kinds'
import type { CustomKind, FaceShape, RegionColor } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { REGION_COLORS } from '@/features/canvas/regions'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete, Dialog, Icon, Select } from '@/ui'
import { useKindsStore } from './kindsStore'
import './kinds.css'

/** The codex kinds editor: the built-in kinds, and the book's own (name, tint, face, suggested details). */
export function KindsDialog() {
  const open = useKindsStore((s) => s.open)
  return open ? <Kinds /> : null
}

const change = (fn: Parameters<ReturnType<typeof useProjectStore.getState>['change']>[0], label: string, key?: string) =>
  useProjectStore.getState().change(fn, { label, key })

function Kinds() {
  const close = useKindsStore((s) => s.close)
  const forEntry = useKindsStore((s) => s.forEntry)
  const kinds = useProjectStore((s) => s.project.kinds) ?? []
  const entryName = useProjectStore((s) => (forEntry ? s.project.codex[forEntry]?.name.trim() : undefined))
  const [label, setLabel] = useState('')
  const [tried, setTried] = useState(false)
  const problem = kindLabelProblem({ kinds }, label)
  const field = useRef<HTMLInputElement>(null)

  const add = () => {
    setTried(true)
    if (problem) return
    const kind = newKind(label)
    change((p) => {
      const next = addKind(p, kind)
      // Opened from an entry's kind menu: it becomes the new kind.
      const entry = forEntry ? next.codex[forEntry] : undefined
      return entry ? { ...next, codex: { ...next.codex, [entry.id]: { ...entry, kind: kind.id } } } : next
    }, 'add a kind')
    setLabel('')
    setTried(false)
    if (forEntry) useKindsStore.setState({ forEntry: null })
    // Ready for the next one (the button pressed may be the one the keyboard was on).
    field.current?.focus()
  }

  return (
    <Dialog title="Codex kinds" onClose={close} width={600} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="kinds">
        <p className="kinds-note muted">
          Kinds sort the codex: each has its own tint, face shape and the details its entries are offered. Your own kinds work like the built-in ones
          that aren’t people.
        </p>

        <section aria-label="Your kinds">
          <h3 className="kinds-head">Your kinds</h3>
          {kinds.length === 0 ? (
            <p className="muted kinds-empty">None yet. Add one below: a spell, a ship, a creature, whatever the book needs.</p>
          ) : (
            <ul className="kinds-list">
              {kinds.map((k) => (
                <KindRow key={k.id} kind={k} />
              ))}
            </ul>
          )}
          <form
            className="kinds-add"
            onSubmit={(e) => {
              e.preventDefault()
              add()
            }}
          >
            <input
              ref={field}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="A new kind, e.g. Spell"
              aria-label="New kind's name"
              aria-invalid={tried && !!problem}
              aria-describedby="kinds-add-note"
            />
            <button type="submit" className="primary">
              {entryName ? `Add, and make ${entryName} one` : 'Add kind'}
            </button>
          </form>
          {tried && problem && (
            <p id="kinds-add-note" className="kinds-problem" role="alert">
              {problem}
            </p>
          )}
        </section>

        <section aria-label="Built in">
          <h3 className="kinds-head">Built in</h3>
          <ul className="kinds-builtin">
            {BUILTIN_KINDS.map((k) => (
              <li key={k.id}>
                <span className={`kind-swatch kind-swatch--${k.id}`} aria-hidden />
                <span className="kinds-builtin-name">{k.label}</span>
                <span className="muted">{k.fields.join(', ')}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Dialog>
  )
}

/** One of the book's kinds: its name and suggested details (kept on Enter or leaving the field), tint, face, and removing it. */
function KindRow({ kind }: { kind: CustomKind }) {
  const [label, setLabel] = useState(kind.label)
  const [fields, setFields] = useState(kind.fields.join(', '))
  // Changed from outside (undo, redo): show what it is now.
  const [shown, setShown] = useState(kind)
  if (shown !== kind) {
    setShown(kind)
    setLabel(kind.label)
    setFields(kind.fields.join(', '))
  }
  const kinds = useProjectStore((s) => s.project.kinds)
  const problem = kindLabelProblem({ kinds }, label, kind.id)
  const key = `kind:${kind.id}`

  const keepLabel = () => {
    if (problem) return setLabel(kind.label)
    if (label.trim() !== kind.label) change((p) => updateKind(p, kind.id, { label: label.trim() }), 'rename a kind', key)
  }
  const keepFields = () => {
    const next = parseFields(fields)
    setFields(next.join(', '))
    if (next.join('\n') !== kind.fields.join('\n')) change((p) => updateKind(p, kind.id, { fields: next }), 'change a kind', key)
  }
  const remove = async () => {
    const project = useProjectStore.getState().project
    const count = entriesOfKind(project, kind.id)
    const ok = await askDelete({
      title: `Remove the kind “${kind.label}”?`,
      message: count ? `${count === 1 ? 'Its one entry becomes' : `Its ${count} entries become`} Lore; nothing else is lost.` : 'No entries are of this kind.',
      confirmLabel: 'Remove',
      danger: true,
    })
    if (ok) change((p) => removeKind(p, kind.id), 'remove a kind')
  }
  const enterKeeps = (keep: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      keep()
    }
  }

  return (
    <li className="kinds-row">
      <CardFace kind={kind.id} name={label || '?'} size={30} />
      <div className="kinds-row-main">
        <div className="kinds-row-line">
          <input
            className="kinds-name"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={keepLabel}
            onKeyDown={enterKeeps(keepLabel)}
            aria-label="Kind's name"
            aria-invalid={!!problem}
            data-tip={problem ?? undefined}
          />
          <Select<RegionColor>
            value={kind.color}
            options={REGION_COLORS.map((c) => ({ value: c.id, label: c.label }))}
            onChange={(color) => change((p) => updateKind(p, kind.id, { color }), 'change a kind', key)}
            ariaLabel={`${kind.label}'s tint`}
          />
          <Select<FaceShape>
            value={kind.shape}
            options={FACE_SHAPES.map((s) => ({ value: s.id, label: s.label }))}
            onChange={(shape) => change((p) => updateKind(p, kind.id, { shape }), 'change a kind', key)}
            ariaLabel={`${kind.label}'s face shape`}
          />
          <button className="icon-btn" aria-label={`Remove the kind ${kind.label}`} data-tip="Remove this kind" onClick={() => void remove()}>
            <Icon name="close" size={14} />
          </button>
        </div>
        <input
          className="kinds-fields"
          value={fields}
          onChange={(e) => setFields(e.target.value)}
          onBlur={keepFields}
          onKeyDown={enterKeeps(keepFields)}
          placeholder="Details to suggest, e.g. Cost, Range, Who can cast it"
          aria-label={`Details to suggest for ${kindPlural(kind).toLowerCase()}`}
        />
      </div>
    </li>
  )
}
