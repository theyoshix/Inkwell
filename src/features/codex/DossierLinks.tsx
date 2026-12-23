import { useState } from 'react'
import { entryLabel, kindInfo, kindNoun, kindsOf, kindWithArticle } from '@/domain/kinds'
import { linkKindInfo, type LinkKindInfo } from '@/domain/linkKinds'
import type { CodexEntry, Id, Relationship } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon, openContextMenu, openMenuBelow, SearchPick, type PickGroup, type PickOption } from '@/ui'
import { linkToNewEntry } from './entryActions'
import { linkTargets, type LinkTarget } from './linkTargets'
import { createRelationship, relationshipMenu, renameRelationship } from './relationshipActions'

/**
 * An entry's links: the other card's face and name, and what the link says.
 * Its label can be changed right there; the rest is in the row's ⋯ menu (or a
 * right-click). "+ Link to…" searches every entry and chapter, and makes the
 * entry when there's nobody by that name yet.
 */
export function DossierLinks({ entry, onOpenEntry }: { entry: CodexEntry; onOpenEntry: (id: Id) => void }) {
  const relationships = useProjectStore((s) => s.project.relationships)
  const [linking, setLinking] = useState(false)
  const mine = relationships.filter((r) => r.from === entry.id || r.to === entry.id)

  const find = (query: string): PickGroup[] => {
    const { project } = useProjectStore.getState()
    const { entries, chapters, fresh } = linkTargets(project, entry.id, query)
    const offer = (t: LinkTarget): PickOption => ({
      id: t.id,
      label: t.label,
      hint: t.linked ? 'already linked' : t.entry ? kindNoun(kindInfo(project, t.entry.kind)) : 'chapter',
      icon: t.entry ? <CardFace kind={t.entry.kind} name={t.entry.name || '?'} image={t.entry.image ? project.images?.[t.entry.image] : undefined} size={18} /> : <span className="link-num">{t.index! + 1}</span>,
      disabled: t.linked,
      onPick: () => void createRelationship(entry.id, t.id),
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
          onPick: () => void linkToNewEntry(entry.id, fresh, k.id),
        })),
      },
    ]
  }

  return (
    <section className="dossier-section" aria-label="Links">
      <h3>Links</h3>
      {mine.length > 0 && (
        <ul className="links">
          {mine.map((r) => (
            <LinkRow key={r.id} rel={r} otherId={r.from === entry.id ? r.to : r.from} onOpenEntry={onOpenEntry} />
          ))}
        </ul>
      )}
      <SearchPick
        className="dossier-quiet dossier-add"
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

/** One link: who or what it's with (click to go there), its kind's line, and its label. */
function LinkRow({ rel, otherId, onOpenEntry }: { rel: Relationship; otherId: Id; onOpenEntry: (id: Id) => void }) {
  const other = useProjectStore((s) => s.project.codex[otherId])
  const image = useProjectStore((s) => (other?.image ? s.project.images?.[other.image] : undefined))
  const chapter = useProjectStore((s) => s.project.chapters[otherId])
  const number = useProjectStore((s) => s.project.chapterOrder.indexOf(otherId) + 1)
  const note = useProjectStore((s) => s.project.notes?.[otherId])
  const kinds = useProjectStore((s) => s.project.kinds)
  const linkKinds = useProjectStore((s) => s.project.linkKinds)
  const words = note?.text.trim().replace(/\s+/g, ' ') ?? ''
  const name = other ? entryLabel({ kinds }, other) : chapter ? chapter.title.trim() || 'Untitled' : note ? (words ? `“${words.slice(0, 40)}${words.length > 40 ? '…' : ''}”` : 'A note') : '?'
  const go = other ? () => onOpenEntry(otherId) : chapter ? () => useWorkspaceStore.getState().openChapter(otherId) : null
  return (
    <li className="link" onContextMenu={(e) => openContextMenu(e, relationshipMenu(rel))}>
      {other ? <CardFace kind={other.kind} name={other.name || '?'} image={image} size={22} /> : <span className="link-num" aria-hidden>{chapter ? number : '✎'}</span>}
      {go ? (
        <button className="dossier-quiet link-name" onClick={go} data-tip={other ? `Open ${name}` : `Open chapter ${number}`}>
          {name}
        </button>
      ) : (
        <span className="link-name">{name}</span>
      )}
      {rel.kind && <LinkKindMark info={linkKindInfo({ linkKinds }, rel.kind)} />}
      <button
        className={rel.label ? 'dossier-quiet link-label' : 'dossier-quiet link-label link-label--none'}
        aria-label={rel.label ? `${rel.label}: change what the link with ${name} says` : `Say what links them with ${name}`}
        data-tip={rel.label ? 'Change the label' : 'Say what links them'}
        onClick={() => void renameRelationship(rel)}
      >
        {rel.label || '+ label'}
      </button>
      <button className="icon-btn link-more" aria-label={`More for the link with ${name}`} aria-haspopup="menu" data-tip="Its label, its kind, or remove it" onClick={(e) => openMenuBelow(e.currentTarget, relationshipMenu(rel))}>
        <Icon name="more" size={14} />
      </button>
    </li>
  )
}

/** A link's kind beside its label: its line, named for hover and screen readers. */
function LinkKindMark({ info }: { info: LinkKindInfo }) {
  return (
    <span className="link-kind" role="img" aria-label={`${info.label} link`} data-tip={`${info.label} (change it in the link's menu)`}>
      <LineSwatch info={info} />
    </span>
  )
}
