import { useDeferredValue, useMemo, useState } from 'react'
import { kindInfo, kindNoun, kindsOf } from '@/domain/kinds'
import type { CodexEntry, Id } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { CardFace } from '@/features/canvas/cards'
import { cardImageMenu } from '@/features/canvas/cardImages'
import { findAppearances } from '@/features/canvas/storyMap'
import { useDialogueStore } from '@/features/dialogue/dialogueStore'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useKindsStore } from '@/features/kinds/kindsStore'
import { useRenameStore } from '@/features/rename/renameStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askDelete, askText, openMenuBelow, Select, Switch, type MenuEntry } from '@/ui'
import { appearancesOf, suggestedFields } from './dossier'
import { createRelationship, relationshipMenu, renameRelationship } from './relationshipActions'
import './dossier.css'


/**
 * An entry's dossier: who or what it is, at a glance. The face and name, its
 * kind and other names; the summary in the manuscript's face; its details;
 * every chapter it appears in (click to go to the first mention); its links;
 * then the companion pin, "Ask about", and Delete.
 *
 * One component, two layouts: `full` in the canvas inspector, `compact` in a
 * floating card. Everything edits in place, and every edit is undoable.
 *
 * @param onOpenEntry - What clicking another entry (a link) does: inspect it, or pin its card.
 */
export function EntryDossier({ entryId, layout, onOpenEntry }: { entryId: Id; layout: 'full' | 'compact'; onOpenEntry: (id: Id) => void }) {
  const entry = useProjectStore((s) => s.project.codex[entryId])
  if (!entry) return null
  return (
    <div className={`dossier dossier--${layout}`}>
      <DossierHeader entry={entry} size={layout === 'full' ? 72 : 52} />
      <Summary entry={entry} />
      <Details entry={entry} />
      <WhereTheyAppear entry={entry} />
      <Links entry={entry} onOpenEntry={onOpenEntry} />
      <DossierFooter entry={entry} />
    </div>
  )
}

/** Change an entry, starting from its latest version (it may have changed since this render). */
function patchEntry(id: Id, patch: Partial<CodexEntry>) {
  const latest = useProjectStore.getState().project.codex[id]
  if (latest) useProjectStore.getState().upsertCodexEntry({ ...latest, ...patch })
}

/** The face (click to set its picture), the name in the display face, its kind and other names. */
function DossierHeader({ entry, size }: { entry: CodexEntry; size: number }) {
  const image = useProjectStore((s) => (entry.image ? s.project.images?.[entry.image] : undefined))
  const [adding, setAdding] = useState(false)
  const kinds = useProjectStore((s) => s.project.kinds)
  const info = kindInfo({ kinds }, entry.kind)
  const kindMenu = (): MenuEntry[] => [
    ...kindsOf({ kinds }).map((k): MenuEntry => ({ label: k.label, checked: k.id === entry.kind, icon: <span className={`kind-swatch kind-swatch--${k.id}`} />, onSelect: () => patchEntry(entry.id, { kind: k.id }) })),
    { kind: 'separator' },
    { label: 'New kind…', onSelect: () => useKindsStore.getState().show(entry.id) },
  ]

  return (
    <header className="dossier-head">
      <button
        className="dossier-face"
        aria-label={image ? `Change ${entry.name}'s picture` : `Add a picture for ${entry.name}`}
        data-tip={image ? 'Change or remove the picture' : 'Add a picture (or drop one on the card)'}
        onClick={(e) => openMenuBelow(e.currentTarget, cardImageMenu(entry.id))}
      >
        <CardFace kind={entry.kind} name={entry.name || '?'} image={image} size={size} />
      </button>
      <div className="dossier-title">
        <input
          className="dossier-name"
          value={entry.name}
          placeholder={`Name this ${kindNoun(info)}`}
          aria-label="Name"
          spellCheck={false}
          onChange={(e) => patchEntry(entry.id, { name: e.target.value })}
        />
        <div className="dossier-tags">
          <button className={`dossier-kind dossier-kind--${entry.kind}`} aria-haspopup="menu" data-tip="Change what this is" onClick={(e) => openMenuBelow(e.currentTarget, kindMenu())}>
            {info.label}
          </button>
          {entry.aliases.map((alias) => (
            <span key={alias} className="dossier-alias" data-tip="Another name for them: mentions of it count too">
              {alias}
              <button
                aria-label={`Remove "${alias}"`}
                onClick={() => patchEntry(entry.id, { aliases: entry.aliases.filter((a) => a !== alias) })}
              >
                ×
              </button>
            </span>
          ))}
          {adding ? (
            <input
              className="dossier-alias-input"
              autoFocus
              placeholder="Another name"
              aria-label="Another name"
              onBlur={() => setAdding(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setAdding(false)
                if (e.key !== 'Enter') return
                const alias = e.currentTarget.value.trim()
                if (alias && !entry.aliases.includes(alias)) patchEntry(entry.id, { aliases: [...entry.aliases, alias] })
                setAdding(false)
              }}
            />
          ) : (
            <button className="dossier-add-alias" onClick={() => setAdding(true)} data-tip="Add another name (a nickname, a title)">
              + name
            </button>
          )}
          {/* Typing in the name field changes only the entry; this follows the name into the prose and the codex. */}
          {entry.name.trim() && (
            <button
              className="dossier-chip"
              onClick={() => useRenameStore.getState().show(entry.id)}
              data-tip={`Give ${entry.name.trim()} a new name in the story and the codex too, with a preview first`}
            >
              Rename everywhere…
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

/** The summary: prose about the story, so it's set in the manuscript's face. */
function Summary({ entry }: { entry: CodexEntry }) {
  return (
    <textarea
      className="dossier-summary"
      value={entry.summary}
      placeholder={`Who ${entry.kind === 'character' ? 'they are' : 'or what this is'}, in a line or two.`}
      aria-label="Summary"
      onChange={(e) => patchEntry(entry.id, { summary: e.target.value })}
    />
  )
}

/** Label and value rows, with the kind's usual details offered as one-click adds. */
function Details({ entry }: { entry: CodexEntry }) {
  const rows = Object.entries(entry.fields)
  const kinds = useProjectStore((s) => s.project.kinds)
  const suggestions = suggestedFields({ kinds }, entry)
  const addField = (name: string) => {
    const latest = useProjectStore.getState().project.codex[entry.id]
    if (latest && !(name in latest.fields)) patchEntry(entry.id, { fields: { ...latest.fields, [name]: '' } })
  }
  const fieldMenu = (key: string): MenuEntry[] => [
    {
      label: 'Rename…',
      onSelect: async () => {
        const name = await askText({ title: 'Rename detail', label: 'Name', initial: key, confirmLabel: 'Rename' })
        const latest = useProjectStore.getState().project.codex[entry.id]
        if (!name || !latest || name === key || name in latest.fields) return
        // Keep the order: rebuild with the new name in the old one's place.
        patchEntry(entry.id, { fields: Object.fromEntries(Object.entries(latest.fields).map(([k, v]) => [k === key ? name : k, v])) })
      },
    },
    {
      label: 'Remove',
      danger: true,
      onSelect: () => {
        const latest = useProjectStore.getState().project.codex[entry.id]
        if (!latest) return
        const { [key]: _gone, ...fields } = latest.fields
        patchEntry(entry.id, { fields })
      },
    },
  ]

  return (
    <section className="dossier-section" aria-label="Details">
      <h3>Details</h3>
      {rows.length > 0 && (
        <dl className="dossier-fields">
          {rows.map(([key, value]) => (
            <div key={key} className="dossier-field">
              <dt>
                <button onClick={(e) => openMenuBelow(e.currentTarget, fieldMenu(key))} data-tip="Rename or remove">
                  {key}
                </button>
              </dt>
              <dd>
                <textarea
                  value={value}
                  rows={1}
                  aria-label={key}
                  placeholder="—"
                  onChange={(e) => {
                    const latest = useProjectStore.getState().project.codex[entry.id]
                    if (latest) patchEntry(entry.id, { fields: { ...latest.fields, [key]: e.target.value } })
                  }}
                />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="dossier-suggest">
        {suggestions.map((s) => (
          <button key={s} className="dossier-chip" onClick={() => addField(s)}>
            + {s}
          </button>
        ))}
        <button
          className="dossier-chip"
          onClick={async () => {
            const name = await askText({ title: 'Add a detail', label: 'Name', placeholder: 'Anything: a scar, a debt, a favourite song', confirmLabel: 'Add' })
            if (name) addField(name)
          }}
        >
          + Other…
        </button>
      </div>
    </section>
  )
}

/** Each chapter they appear in, how often, and the line they first appear in; click to go there. */
function WhereTheyAppear({ entry }: { entry: CodexEntry }) {
  // The prose changes as you type elsewhere: look again once it settles.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const list = useMemo(() => appearancesOf(entry, project, findAppearances(project)), [entry, project])
  const open = (chapterId: Id, name: string) => {
    useWorkspaceStore.getState().openChapter(chapterId)
    useFindBarStore.getState().showMatch({ query: name, caseSensitive: false, wholeWord: true, chapterId, index: 0 })
  }
  return (
    <section className="dossier-section" aria-label="Where they appear">
      <h3>Where they appear</h3>
      {list.length === 0 ? (
        <p className="dossier-empty">Not in the prose yet. Once you write {entry.name || 'their name'}, the chapters show here.</p>
      ) : (
        <ol className="dossier-appearances">
          {list.map((a) => (
            <li key={a.chapterId}>
              <button onClick={() => open(a.chapterId, a.firstName)} data-tip="Open the chapter at the first mention">
                <span className="dossier-appear-head">
                  <span className="dossier-appear-num">{a.index + 1}</span>
                  <span className="dossier-appear-title">{a.title}</span>
                  <span className="dossier-appear-count">{a.count === 1 ? 'once' : `${a.count}×`}</span>
                </span>
                <span className="dossier-appear-line">{a.firstLine}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {entry.kind === 'character' && list.length > 0 && (
        <button className="dossier-dialogue" onClick={() => useDialogueStore.getState().show(entry.id)} data-tip="Every line they speak, to check their voice">
          Their dialogue
        </button>
      )}
    </section>
  )
}

/** Their links: the other card's face and name, the label, and a way to add one. */
function Links({ entry, onOpenEntry }: { entry: CodexEntry; onOpenEntry: (id: Id) => void }) {
  const relationships = useProjectStore((s) => s.project.relationships)
  const codex = useProjectStore((s) => s.project.codex)
  const chapters = useProjectStore((s) => s.project.chapters)
  const chapterOrder = useProjectStore((s) => s.project.chapterOrder)
  const images = useProjectStore((s) => s.project.images)
  const notes = useProjectStore((s) => s.project.notes)
  const kinds = useProjectStore((s) => s.project.kinds)
  const mine = relationships.filter((r) => r.from === entry.id || r.to === entry.id)
  const others = [
    ...Object.values(codex)
      .filter((e) => e.id !== entry.id)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => ({ value: e.id, label: `${e.name} (${kindNoun(kindInfo({ kinds }, e.kind))})` })),
    ...chapterOrder.filter((id) => chapters[id]).map((id, i) => ({ value: id, label: `Chapter ${i + 1}: ${chapters[id].title}` })),
  ]

  return (
    <section className="dossier-section" aria-label="Links">
      <h3>Links</h3>
      {mine.length === 0 && <p className="dossier-empty">None yet. Link from here, or drag between cards' points on the canvas.</p>}
      <ul className="dossier-links">
        {mine.map((r) => {
          const otherId = r.from === entry.id ? r.to : r.from
          const other = codex[otherId]
          const chapterIndex = chapterOrder.indexOf(otherId)
          const note = notes?.[otherId]
          const name = other?.name ?? chapters[otherId]?.title ?? (note ? `“${note.text.slice(0, 40)}${note.text.length > 40 ? '…' : ''}”` : '?')
          return (
            <li key={r.id} className="dossier-link">
              {other ? (
                <CardFace kind={other.kind} name={other.name} image={other.image ? images?.[other.image] : undefined} size={24} />
              ) : (
                <span className="dossier-link-mark" aria-hidden>{chapterIndex >= 0 ? chapterIndex + 1 : '✎'}</span>
              )}
              <button
                className="dossier-link-name"
                onClick={() => (other ? onOpenEntry(otherId) : chapterIndex >= 0 ? useWorkspaceStore.getState().openChapter(otherId) : undefined)}
                data-tip={other ? `Open ${other.name}` : chapterIndex >= 0 ? 'Open the chapter' : undefined}
              >
                {name}
              </button>
              <button className="dossier-link-label" onClick={() => void renameRelationship(r)} data-tip={r.label ? 'Change the label' : 'Add a label'}>
                {r.label || '+ label'}
              </button>
              <button className="icon-btn" aria-label={`More for the link with ${name}`} data-tip="Label or remove" onClick={(e) => openMenuBelow(e.currentTarget, relationshipMenu(r))}>
                ⋯
              </button>
            </li>
          )
        })}
      </ul>
      {others.length > 0 && <Select value="" placeholder="+ Link to…" options={others} onChange={(id) => void createRelationship(entry.id, id)} ariaLabel="Link this entry to another" />}
    </section>
  )
}

/** The companion pin, "Ask about", and Delete, out of the way at the bottom. */
function DossierFooter({ entry }: { entry: CodexEntry }) {
  const companion = useActiveCompanion()
  const busy = useAiStore((s) => s.busy)
  const ask = () => {
    const ws = useWorkspaceStore.getState()
    if (!ws.aiPanelOpen) ws.toggleAiPanel()
    // Naming them brings their card into what the companion sees.
    void useAiStore.getState().send(`What do we know about ${entry.name}?`)
  }
  return (
    <footer className="dossier-foot">
      <Switch label={`Always give ${companion.name} this entry`} checked={!!entry.pinned} onChange={(pinned) => patchEntry(entry.id, { pinned })} />
      <div className="dossier-actions">
        <button onClick={ask} disabled={busy || !entry.name.trim()} data-tip={`Ask ${companion.name} what the story says about ${entry.name || 'them'}`}>
          Ask {companion.name} about {entry.name ? (entry.kind === 'character' ? 'them' : 'it') : 'this'}
        </button>
        <button
          className="dossier-delete"
          onClick={async () => {
            const ok = await askDelete({
              title: `Delete ${entry.name || `this ${kindNoun(kindInfo(useProjectStore.getState().project, entry.kind))}`}?`,
              message: 'The entry and its links will be removed from the codex.',
              confirmLabel: 'Delete',
              danger: true,
            })
            if (ok) useProjectStore.getState().deleteCodexEntry(entry.id)
          }}
        >
          Delete
        </button>
      </div>
    </footer>
  )
}
