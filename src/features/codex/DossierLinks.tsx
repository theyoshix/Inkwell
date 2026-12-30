import { useDeferredValue, useEffect, useMemo, useState, type FocusEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { kindInfo, kindNoun, kindsOf, kindWithArticle } from '@/domain/kinds'
import { linkInfo, PLAIN_LINK } from '@/domain/linkKinds'
import { linksBetween } from '@/domain/links'
import { linksAt } from '@/domain/linkSteps'
import type { CodexEntry, Id, Project } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { useLitPairStore } from '@/features/canvas/litPairStore'
import { findAppearances } from '@/features/canvas/storyMap'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon, openContextMenu, openMenuBelow, SearchPick, usePrefsStore, type PickGroup, type PickOption } from '@/ui'
import { ArtSlice } from './EntryArt'
import { linkToNewEntry } from './entryActions'
import { linkTargets, type LinkTarget } from './linkTargets'
import { otherOf, type Other } from './otherCard'
import { PairView, type LinkForm } from './PairView'
import { relationshipMenu } from './relationshipActions'
import { inOrder, pairChapters, sortTies, tieFits, tiesOf, tieSummary, type Tie, type TieSort } from './ties'
import { useTieDrag, type TieHandle } from './useTieDrag'
import './links.css'

const SORTS: { id: TieSort; label: string }[] = [
  { id: 'order', label: 'Your order' },
  { id: 'together', label: 'Most together' },
  { id: 'kind', label: 'By kind of link' },
]
/** From this many people on, there's a field to find one. */
const MANY = 8

/**
 * An entry's links: one portrait (or row, or tile) for each person, place or chapter it's
 * linked with, saying its top link and how many more there are. One opens
 * into the two of them: every link fanned out, and where they meet in the
 * story (PairView). "+ Link to…" searches every entry and chapter, makes the
 * entry when there's nobody by that name yet, and goes on to ask what links
 * them. In your own order, a row or tile can be picked up and put somewhere
 * else (useTieDrag). Links that change over the story read as they stand at `asOf`.
 */
export function DossierLinks({ entry, asOf, onOpenEntry }: { entry: CodexEntry; asOf: Id | null; onOpenEntry: (id: Id) => void }) {
  // The prose changes as you type elsewhere: the links can wait for a pause.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const view = usePrefsStore((s) => s.linksAs)
  const sort = usePrefsStore((s) => s.linksSort)
  const [open, setOpen] = useState<Id[]>([])
  const [adding, setAdding] = useState<({ to: Id } & LinkForm) | null>(null)
  const [linking, setLinking] = useState(false)
  const [query, setQuery] = useState('')

  // Its line on the canvas goes dark again when these links close or change.
  useEffect(() => () => useLitPairStore.getState().light(null), [entry.id])

  const apps = useMemo(() => findAppearances(project), [project])
  const ties = useMemo(() => tiesOf({ relationships: linksAt(project, asOf) }, entry.id).flatMap((tie) => {
    const other = otherOf(project, tie.otherId)
    return other ? [{ tie, other, together: other.entry ? pairChapters(project, apps, entry.id, other.id).filter((c) => c.who === 'both').length : 0 }] : []
  }), [project, apps, entry.id, asOf])
  const many = ties.length >= MANY
  const found = many && query.trim() ? ties.filter((t) => tieFits(project, t.tie, t.other.name, query)) : ties
  const infoOf = new Map(ties.map((t) => [t.other.id, t]))
  const groups = sortTies(project, inOrder(found.map((t) => t.tie), entry.linkOrder), sort, (id) => infoOf.get(id)?.together ?? 0)

  // Their places are only all there to see in your own order, with nobody searched for.
  const movable = sort === 'order' && ties.length > 1 && found === ties
  const { list, dragging, handle } = useTieDrag(
    groups.flatMap((g) => g.ties.map((t) => t.otherId)),
    view !== 'list',
    movable ? (linkOrder) => useProjectStore.getState().change((p) => (p.codex[entry.id] ? { ...p, codex: { ...p.codex, [entry.id]: { ...p.codex[entry.id], linkOrder } } } : p), { label: 'reorder links' }) : null,
  )

  /** Open somebody's links. Portraits and tiles open one at a time, so the grid doesn't jump about. */
  const show = (id: Id) => setOpen((was) => (view !== 'list' ? [id] : [...was.filter((o) => o !== id), id]))
  const fold = (id: Id) => {
    setOpen((was) => was.filter((o) => o !== id))
    if (adding?.to === id) setAdding(null)
  }

  /** Link with a card picked from the search, then ask what links them. */
  const linkWith = (id: Id) => {
    const store = useProjectStore.getState()
    const there = linksBetween(store.project, entry.id, id).length > 0
    const made = there ? null : store.addRelationship(entry.id, id, '')
    setAdding({ to: id, ...(made && { unsaid: made }) })
    setQuery('')
    show(id)
  }
  const find = (typed: string): PickGroup[] => {
    const { project } = useProjectStore.getState()
    const { entries, chapters, fresh } = linkTargets(project, entry.id, typed)
    const offer = (t: LinkTarget): PickOption => ({
      id: t.id,
      label: t.label,
      hint: t.linked ? 'linked: add another' : t.entry ? kindNoun(kindInfo(project, t.entry.kind)) : 'chapter',
      icon: t.entry ? <CardFace kind={t.entry.kind} name={t.entry.name || '?'} image={t.entry.image ? project.images?.[t.entry.image] : undefined} size={18} /> : <span className="link-num">{t.index! + 1}</span>,
      onPick: () => linkWith(t.id),
    })
    return [
      { options: entries.map(offer) },
      { options: chapters.map(offer) },
      {
        heading: `New: “${fresh}”`,
        options: fresh === null ? [] : kindsOf(project).map((k) => ({
          id: `new:${k.id}`,
          label: `As ${k.id === 'location' ? 'a place' : kindWithArticle(k)}`,
          icon: <span className={`kind-swatch kind-swatch--${k.id}`} />,
          onPick: () => {
            const id = linkToNewEntry(entry.id, fresh, k.id)
            const made = linksBetween(useProjectStore.getState().project, entry.id, id)[0]
            setAdding({ to: id, unsaid: made?.id })
            show(id)
          },
        })),
      },
    ]
  }

  const one = (tie: Tie) => {
    const info = infoOf.get(tie.otherId)!
    const { other } = info
    const isOpen = open.includes(other.id)
    const go = other.entry ? () => onOpenEntry(other.id) : other.number ? () => useWorkspaceStore.getState().openChapter(other.id) : null
    const toggle = () => (isOpen ? fold(other.id) : show(other.id))
    const inside = isOpen && (
      <PairView entry={entry} other={other} tie={tie} project={project} apps={apps} asOf={asOf} adding={adding?.to === other.id ? adding : null} onAdd={(form) => setAdding(form && { to: other.id, ...form })} onGo={go} />
    )
    // One link: its own menu. Several: which one is meant shows once they're open.
    const menu = (e: ReactMouseEvent) => {
      if (tie.links.length > 1) {
        e.preventDefault()
        return show(other.id)
      }
      const ask = (form: LinkForm) => () => {
        show(other.id)
        setAdding({ to: other.id, ...form })
      }
      openContextMenu(e, relationshipMenu(tie.links[0], { another: ask({}), change: ask({ change: tie.links[0].id }), asOf }))
    }
    const props = { from: entry.id, tie, other, project, together: info.together, open: isOpen, onToggle: toggle, onMenu: menu, handle: handle(other.id), children: inside }
    return view === 'list' ? <TieRow {...props} key={other.id} /> : view === 'tiles' ? <TieTile {...props} key={other.id} /> : <TiePortrait {...props} key={other.id} />
  }

  return (
    <section className="dossier-section" aria-label="Links">
      <div className="links-head">
        <h3>Links</h3>
        {ties.length > 0 && (
          <div className="links-tools">
            {ties.length > 1 && (
              <button
                className="dossier-quiet links-sort"
                aria-haspopup="menu"
                data-tip={movable ? 'Drag them into the order you want, or pick another' : 'Order, open all, fold all'}
                onClick={(e) =>
                  openMenuBelow(e.currentTarget, [
                    ...SORTS.map((s) => ({ label: s.label, checked: s.id === sort, onSelect: () => usePrefsStore.getState().set({ linksSort: s.id }) })),
                    // The others open one at a time.
                    ...(view === 'list'
                      ? [
                          { kind: 'separator' as const },
                          { label: 'Open all', onSelect: () => setOpen(ties.map((t) => t.other.id)) },
                          { label: 'Fold all', disabled: open.length === 0, onSelect: () => setOpen([]) },
                        ]
                      : []),
                  ])
                }
              >
                {SORTS.find((s) => s.id === sort)?.label}
                <Icon name="chevronDown" size={12} />
              </button>
            )}
            <div className="links-views" role="group" aria-label="Show links as">
              {([['faces', 'faces', 'Portraits'], ['list', 'rows', 'A list'], ['tiles', 'tiles', 'Tiles']] as const).map(([id, icon, label]) => (
                <button
                  key={id}
                  className="icon-btn"
                  aria-label={label}
                  aria-pressed={view === id}
                  data-tip={label}
                  onClick={() => {
                    if (id !== 'list') setOpen((was) => was.slice(-1))
                    usePrefsStore.getState().set({ linksAs: id })
                  }}
                >
                  <Icon name={icon} size={14} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {many && (
        <input
          className="links-find"
          value={query}
          placeholder={`Find among ${ties.length}: a name, or a link`}
          aria-label="Find a link"
          spellCheck={false}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || !query) return
            e.stopPropagation()
            setQuery('')
          }}
        />
      )}
      {many && found.length === 0 && <p className="dossier-empty">Nobody by that name, and no link that says that.</p>}
      {groups.map((g) => (
        <div key={g.kind?.id ?? 'all'} role={g.kind ? 'group' : undefined} aria-label={g.kind?.label}>
          {g.kind && (
            <p className="links-kind" aria-hidden>
              <LineSwatch info={g.kind} />
              {g.kind.id === PLAIN_LINK ? 'Plain' : g.kind.label}
            </p>
          )}
          <ul
            // One group, unless they're sorted by kind, when they can't be moved.
            ref={g.kind ? undefined : list}
            className={[view === 'list' ? 'tie-rows' : view === 'tiles' ? 'tie-tiles' : 'tie-tiles tie-portraits', movable && 'ties--movable', dragging && 'ties--dragging'].filter(Boolean).join(' ')}
            // A picture in a row isn't what's dragged.
            onDragStart={(e) => e.preventDefault()}
          >
            {g.ties.map(one)}
          </ul>
        </div>
      ))}
      <SearchPick
        className={view === 'tiles' && ties.length > 0 ? 'dossier-quiet links-add--tile' : 'dossier-quiet dossier-add'}
        label="+ Link to…"
        tip="Or drag from a point on the card to another card"
        ariaLabel="Link this entry to"
        placeholder="A name or a chapter, old or new"
        open={linking}
        onOpenChange={setLinking}
        find={find}
      />
    </section>
  )
}

interface TieProps {
  /** The entry whose links these are. */
  from: Id
  tie: Tie
  other: Other
  project: Project
  /** How many chapters they share. */
  together: number
  open: boolean
  onToggle: () => void
  onMenu: (e: ReactMouseEvent) => void
  /** For picking it up. */
  handle: TieHandle
  /** The two of them, while it's open. */
  children: ReactNode
}

function Face({ other, project, size }: { other: Other; project: Project; size: number }) {
  return other.entry ? (
    <CardFace kind={other.entry.kind} name={other.entry.name || '?'} image={other.entry.image ? project.images?.[other.entry.image] : undefined} size={size} />
  ) : (
    <span className="link-num" aria-hidden>
      {other.number || '✎'}
    </span>
  )
}

/** Pointed at, or reached with the keyboard, a row lights up the line between the two cards on the canvas. */
function lightsLine(from: Id, to: Id) {
  const { light } = useLitPairStore.getState()
  return {
    onPointerEnter: () => light([from, to]),
    onPointerLeave: () => light(null),
    onFocus: (e: FocusEvent) => e.target.matches(':focus-visible') && light([from, to]),
    onBlur: () => light(null),
  }
}

/** What picks a row up, for its button. The click at the end of a drag doesn't open it. */
function grabs({ onPointerDown, onKeyDown, wasDrag }: TieHandle, onToggle: () => void) {
  return { onPointerDown, onKeyDown, 'aria-keyshortcuts': onKeyDown && 'Shift+ArrowUp Shift+ArrowDown', onClick: () => !wasDrag() && onToggle() }
}

/** A row that can be picked up says so with a small grip while it's pointed at. */
function Grip({ handle }: { handle: TieHandle }) {
  return handle.onPointerDown ? (
    <span className="tie-grip" aria-hidden>
      <Icon name="grip" size={12} />
    </span>
  ) : null
}

/** The start of the note on a pair, shown on hover while it's folded. */
function noteHint(tie: Tie): string | undefined {
  const note = tie.links.find((r) => r.note)?.note?.trim()
  return note && (note.length > 160 ? `${note.slice(0, 159).trimEnd()}…` : note)
}

/** The lines of a tie's links, a few at most. */
function Lines({ tie, project }: { tie: Tie; project: Project }) {
  return (
    <span className="tie-lines">
      {tie.links.slice(0, 3).map((r) => (
        <LineSwatch key={r.id} info={linkInfo(project, r)} />
      ))}
    </span>
  )
}

/** Somebody it's linked with, as a row that folds open. */
function TieRow({ from, tie, other, project, open, onToggle, onMenu, handle, children }: TieProps) {
  return (
    <li className={['tie', open && 'tie--open', handle.held && 'tie--held'].filter(Boolean).join(' ')} data-tie={other.id} style={{ order: handle.order }} {...lightsLine(from, other.id)}>
      <button className="dossier-row tie-row" aria-expanded={open} data-tip={open || handle.held ? undefined : noteHint(tie)} {...grabs(handle, onToggle)} onContextMenu={onMenu}>
        <Grip handle={handle} />
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={13} />
        <Face other={other} project={project} size={22} />
        <span className="tie-name">{other.name}</span>
        {!open && <span className="tie-says">{tieSummary(project, tie)}</span>}
        {!open && <Lines tie={tie} project={project} />}
      </button>
      {children}
    </li>
  )
}

/** Somebody it's linked with, as a small portrait that opens across the whole row. */
function TiePortrait({ from, tie, other, project, open, onToggle, onMenu, handle, children }: TieProps) {
  const says = tieSummary(project, tie) || 'linked'
  return (
    <li className={['tie-tile', open && 'tie-tile--open', handle.held && 'tie--held'].filter(Boolean).join(' ')} data-tie={other.id} style={{ order: handle.order }} {...lightsLine(from, other.id)}>
      <button className="dossier-row tie-face" aria-expanded={open} data-tip={open || handle.held ? undefined : [`${other.name}: ${says}`, noteHint(tie)].filter(Boolean).join('\n')} {...grabs(handle, onToggle)} onContextMenu={onMenu}>
        <Grip handle={handle} />
        <Face other={other} project={project} size={open ? 28 : 46} />
        <span className="tie-name">{other.name}</span>
        {open ? <Icon name="chevronUp" size={13} /> : <span className="tie-says">{says}</span>}
      </button>
      {children}
    </li>
  )
}

/** Somebody it's linked with, as a tile that opens across the whole row. */
function TieTile({ from, tie, other, project, together, open, onToggle, onMenu, handle, children }: TieProps) {
  const art = !!other.entry?.art && !!project.images?.[other.entry.art]
  return (
    <li className={['tie-tile', open && 'tie-tile--open', handle.held && 'tie--held', art && 'tie-tile--art'].filter(Boolean).join(' ')} data-tie={other.id} style={{ order: handle.order }} {...lightsLine(from, other.id)}>
      <button className="dossier-row tie-face" aria-expanded={open} data-tip={open || handle.held ? undefined : noteHint(tie)} {...grabs(handle, onToggle)} onContextMenu={onMenu}>
        <Grip handle={handle} />
        {art && (
          <span className="tie-art">
            <ArtSlice entry={other.entry!} />
          </span>
        )}
        <span className="tie-who">
          <Face other={other} project={project} size={28} />
          <span className="tie-name">{other.name}</span>
          {open && <Icon name="chevronUp" size={13} />}
        </span>
        {!open && <span className="tie-says">{tieSummary(project, tie) || 'linked'}</span>}
        {!open && (
          <span className="tie-foot">
            <Lines tie={tie} project={project} />
            {together > 0 && (
              <span className="tie-count" data-tip={`Together in ${together} ${together === 1 ? 'chapter' : 'chapters'}`}>
                {together} ch
              </span>
            )}
          </span>
        )}
      </button>
      {children}
    </li>
  )
}
