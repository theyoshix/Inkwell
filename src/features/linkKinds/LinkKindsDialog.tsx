import { useRef, useState, type KeyboardEvent } from 'react'
import { addLinkKind, LINE_STYLES, linkKindLabelProblem, linkKindsOf, linksOfKind, newLinkKind, removeLinkKind, updateLinkKind, type LinkKindInfo } from '@/domain/linkKinds'
import type { CustomLinkKind, LineStyle } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { linkColorCss } from '@/features/canvas/linkStyle'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete, Dialog, Icon, Select } from '@/ui'
import { useLinkKindsStore } from './linkKindsStore'
import '@/features/kinds/kinds.css'
import './linkColor.css'

/** The link kinds editor: the built-in kinds, and the book's own (name, color, line). */
export function LinkKindsDialog() {
  const open = useLinkKindsStore((s) => s.open)
  return open ? <LinkKinds /> : null
}

const change = (fn: Parameters<ReturnType<typeof useProjectStore.getState>['change']>[0], label: string, key?: string) =>
  useProjectStore.getState().change(fn, { label, key })

function LinkKinds() {
  const close = useLinkKindsStore((s) => s.close)
  const forLink = useLinkKindsStore((s) => s.forLink)
  const linkKinds = useProjectStore((s) => s.project.linkKinds) ?? []
  const linkKindColors = useProjectStore((s) => s.project.linkKindColors)
  const forThisLink = useProjectStore((s) => !!forLink && s.project.relationships.some((r) => r.id === forLink))
  const [label, setLabel] = useState('')
  const [tried, setTried] = useState(false)
  const problem = linkKindLabelProblem({ linkKinds }, label)
  const field = useRef<HTMLInputElement>(null)

  const add = () => {
    setTried(true)
    if (problem) return
    const kind = newLinkKind(label)
    change((p) => {
      const next = addLinkKind(p, kind)
      // Opened from a link's menu: it becomes the new kind.
      return forLink ? { ...next, relationships: next.relationships.map((r) => (r.id === forLink ? { ...r, kind: kind.id } : r)) } : next
    }, 'add a kind of link')
    setLabel('')
    setTried(false)
    if (forLink) useLinkKindsStore.setState({ forLink: null })
    // Ready for the next one (the button pressed may be the one the keyboard was on).
    field.current?.focus()
  }

  return (
    <Dialog title="Link kinds" onClose={close} width={560} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="kinds">
        <p className="kinds-note muted">
          Kinds sort the links between cards: each is drawn in its own color and line, and the canvas’s Show menu can hide any of them. A link’s menu
          sets its kind.
        </p>

        <section aria-label="Your kinds of link">
          <h3 className="kinds-head">Your kinds</h3>
          {linkKinds.length === 0 ? (
            <p className="muted kinds-empty">None yet. Add one below: a debt, an oath, a secret shared, whatever the book needs.</p>
          ) : (
            <ul className="kinds-list">
              {linkKinds.map((k) => (
                <LinkKindRow key={k.id} kind={k} />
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
              placeholder="A new kind, e.g. Debt"
              aria-label="New kind of link's name"
              aria-invalid={tried && !!problem}
              aria-describedby="link-kinds-add-note"
            />
            <button type="submit" className="primary">
              {forThisLink ? 'Add, and give it to this link' : 'Add kind'}
            </button>
          </form>
          {tried && problem && (
            <p id="link-kinds-add-note" className="kinds-problem" role="alert">
              {problem}
            </p>
          )}
        </section>

        <section aria-label="Built in">
          <h3 className="kinds-head">Built in</h3>
          <ul className="kinds-builtin">
            {linkKindsOf({ linkKindColors }).map((k) => (
              <li key={k.id}>
                <LineSwatch info={k} />
                <span className="kinds-builtin-name">{k.label}</span>
                <span className="muted">{LINE_STYLES.find((s) => s.id === k.line)?.label}</span>
                <KindColor kind={k} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Dialog>
  )
}

/** The button that shows a kind's color and opens the picker for it. */
function KindColor({ kind }: { kind: Pick<LinkKindInfo, 'id' | 'label' | 'color'> }) {
  return (
    <button type="button" className="link-color" aria-label={`${kind.label}'s color`} aria-haspopup="dialog" data-tip="Choose its color" onClick={() => useLinkKindsStore.getState().showColor({ kind: kind.id })}>
      <span style={{ background: linkColorCss(kind.color) }} />
    </button>
  )
}

/** One of the book's kinds of link: its name (kept on Enter or leaving the field), color, line, and removing it. */
function LinkKindRow({ kind }: { kind: CustomLinkKind }) {
  const [label, setLabel] = useState(kind.label)
  // Changed from outside (undo, redo): show what it is now.
  const [shown, setShown] = useState(kind)
  if (shown !== kind) {
    setShown(kind)
    setLabel(kind.label)
  }
  const linkKinds = useProjectStore((s) => s.project.linkKinds)
  const problem = linkKindLabelProblem({ linkKinds }, label, kind.id)
  const key = `link-kind:${kind.id}`

  const keepLabel = () => {
    if (problem) return setLabel(kind.label)
    if (label.trim() !== kind.label) change((p) => updateLinkKind(p, kind.id, { label: label.trim() }), 'rename a kind of link', key)
  }
  const remove = async () => {
    const count = linksOfKind(useProjectStore.getState().project, kind.id)
    const ok = await askDelete({
      title: `Remove the kind “${kind.label}”?`,
      message: count ? `${count === 1 ? 'Its one link becomes' : `Its ${count} links become`} plain links; nothing else is lost.` : 'No links are of this kind.',
      confirmLabel: 'Remove',
      danger: true,
    })
    if (ok) change((p) => removeLinkKind(p, kind.id), 'remove a kind of link')
  }

  return (
    <li className="kinds-row link-kinds-row">
      <LineSwatch info={kind} />
      <div className="kinds-row-main">
        <div className="kinds-row-line">
          <input
            className="kinds-name"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={keepLabel}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              keepLabel()
            }}
            aria-label="Kind of link's name"
            aria-invalid={!!problem}
            data-tip={problem ?? undefined}
          />
          <KindColor kind={kind} />
          <Select<LineStyle>
            value={kind.line}
            options={LINE_STYLES.map((s) => ({ value: s.id, label: s.label }))}
            onChange={(line) => change((p) => updateLinkKind(p, kind.id, { line }), 'change a kind of link', key)}
            ariaLabel={`${kind.label}'s line`}
          />
          <button className="icon-btn" aria-label={`Remove the kind ${kind.label}`} data-tip="Remove this kind" onClick={() => void remove()}>
            <Icon name="close" size={14} />
          </button>
        </div>
      </div>
    </li>
  )
}
