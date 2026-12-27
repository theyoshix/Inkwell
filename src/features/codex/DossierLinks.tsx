import { useDeferredValue, useMemo, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { kindInfo, kindNoun, kindsOf, kindWithArticle } from '@/domain/kinds'
import { linkInfo, PLAIN_LINK } from '@/domain/linkKinds'
import { linksBetween } from '@/domain/links'
import type { CodexEntry, Id, Project } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { findAppearances } from '@/features/canvas/storyMap'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon, openContextMenu, openMenuBelow, SearchPick, usePrefsStore, type PickGroup, type PickOption } from '@/ui'
import { ArtSlice } from './EntryArt'
import { linkToNewEntry } from './entryActions'
import { linkTargets, type LinkTarget } from './linkTargets'
import { otherOf, type Other } from './otherCard'
import { PairView } from './PairView'
import { relationshipMenu } from './relationshipActions'
import { pairChapters, sortTies, tieFits, tiesOf, tieSummary, type Tie, type TieSort } from './ties'
import './links.css'

const SORTS: { id: TieSort; label: string }[] = [
  { id: 'order', label: 'Your order' },
  { id: 'together', label: 'Most together' },
  { id: 'kind', label: 'By kind of link' },
]
/** From this many people on, there's a field to find one. */
const MANY = 8

/**
 * An entry's links: one row (or tile) for each person, place or chapter it's
 * linked with, saying its top link and how many more there are. One opens
 * into the two of them: every link fanned out, and where they meet in the
 * story (PairView). "+ Link to…" searches every entry and chapter, makes the
 * entry when there's nobody by that name yet, and goes on to ask what links
 * them.
 */
export function DossierLinks({ entry, onOpenEntry }: { entry: CodexEntry; onOpenEntry: (id: Id) => void }) {
  // The prose changes as you type elsewhere: the links can wait for a pause.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const view = usePrefsStore((s) => s.linksView)
  const sort = usePrefsStore((s) => s.linksSort)
  const [open, setOpen] = useState<Id[]>([])
  const [adding, setAdding] = useState<{ to: Id; unsaid?: Id } | null>(null)
  const [linking, setLinking] = useState(false)
  const [query, setQuery] = useState('')

  const apps = useMemo(() => findAppearances(project), [project])
  const ties = useMemo(() => tiesOf(project, entry.id).flatMap((tie) => {
    const other = otherOf(project, tie.otherId)
    return other ? [{ tie, other, together: other.entry ? pairChapters(project, apps, entry.id, other.id).filter((c) => c.who === 'both').length : 0 }] : []
  }), [project, apps, entry.id])
  const many = ties.length >= MANY
  const found = many && query.trim() ? ties.filter((t) => tieFits(project, t.tie, t.other.name, query)) : ties
  const infoOf = new Map(ties.map((t) => [t.other.id, t]))
  const groups = sortTies(project, found.map((t) => t.tie), sort, (id) => infoOf.get(id)?.together ?? 0)

  /** Open somebody's links. Tiles open one at a time, so the grid doesn't jump about. */
  const show = (id: Id) => setOpen((was) => (view === 'tiles' ? [id] : [...was.filter((o) => o !== id), id]))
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
      <PairView entry={entry} other={other} tie={tie} project={project} apps={apps} adding={adding?.to === other.id ? adding : null} onAdd={(on) => setAdding(on ? { to: other.id } : null)} onGo={go} />
    )
    // One link: its own menu. Several: which one is meant shows once they're open.
    const menu = (e: ReactMouseEvent) => {
      if (tie.links.length > 1) {
        e.preventDefault()
        return show(other.id)
      }
      openContextMenu(e, relationshipMenu(tie.links[0], () => {
        show(other.id)
        setAdding({ to: other.id })
      }))
    }
    const props = { tie, other, project, together: info.together, open: isOpen, onToggle: toggle, onMenu: menu, children: inside }
    return view === 'tiles' ? <TieTile {...props} key={other.id} /> : <TieRow {...props} key={other.id} />
  }

  return (
    <section className="dossier-section" aria-label="Links">
      <div className="links-head">
        <h3>Links</h3>
        {ties.length > 0 && (
          <div className="links-tools">
            {ties.length > 2 && (
              <button
                className="dossier-quiet links-sort"
                aria-haspopup="menu"
                data-tip="Order, open all, fold all"
                onClick={(e) =>
                  openMenuBelow(e.currentTarget, [
                    ...SORTS.map((s) => ({ label: s.label, checked: s.id === sort, onSelect: () => usePrefsStore.getState().set({ linksSort: s.id }) })),
                    // Tiles open one at a time.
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
              {([['list', 'rows', 'A list'], ['tiles', 'tiles', 'Tiles']] as const).map(([id, icon, label]) => (
                <button
                  key={id}
                  className="icon-btn"
                  aria-label={label}
                  aria-pressed={view === id}
                  data-tip={label}
                  onClick={() => {
                    if (id === 'tiles') setOpen((was) => was.slice(-1))
                    usePrefsStore.getState().set({ linksView: id })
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
          <ul className={view === 'tiles' ? 'tie-tiles' : 'tie-rows'}>{g.ties.map(one)}</ul>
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
  tie: Tie
  other: Other
  project: Project
  /** How many chapters they share. */
  together: number
  open: boolean
  onToggle: () => void
  onMenu: (e: ReactMouseEvent) => void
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
function TieRow({ tie, other, project, open, onToggle, onMenu, children }: TieProps) {
  return (
    <li className={open ? 'tie tie--open' : 'tie'}>
      <button className="dossier-row tie-row" aria-expanded={open} data-tip={open ? undefined : noteHint(tie)} onClick={onToggle} onContextMenu={onMenu}>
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

/** Somebody it's linked with, as a tile that opens across the whole row. */
function TieTile({ tie, other, project, together, open, onToggle, onMenu, children }: TieProps) {
  const art = !!other.entry?.art && !!project.images?.[other.entry.art]
  return (
    <li className={['tie-tile', open && 'tie-tile--open', art && 'tie-tile--art'].filter(Boolean).join(' ')}>
      <button className="dossier-row tie-face" aria-expanded={open} data-tip={open ? undefined : noteHint(tie)} onClick={onToggle} onContextMenu={onMenu}>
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
