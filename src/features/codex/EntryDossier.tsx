import { useEffect, useRef, useState, type DragEvent, type HTMLAttributes, type ReactNode, type RefObject } from 'react'
import { entryLabel, kindInfo, kindsOf } from '@/domain/kinds'
import type { CodexEntry, Id } from '@/domain/types'
import { useAiStore } from '@/features/ai/aiStore'
import { cardImageFromFile, cardImageMenu } from '@/features/canvas/cardImages'
import { CardFace } from '@/features/canvas/cards'
import { useKindsStore } from '@/features/kinds/kindsStore'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { AttachedResearch } from '@/features/research/AttachedResearch'
import { openMenuBelow, Switch, type MenuEntry } from '@/ui'
import { ChapterStrip } from './ChapterStrip'
import { DossierDetails } from './DossierDetails'
import { DossierLinks } from './DossierLinks'
import { ArtSlice, EntryArt } from './EntryArt'
import { artFromFile, artMenu, chooseArt } from './artActions'
import { patchEntry } from './entryActions'
import { namesToText, textToNames } from './otherNames'
import { useChapterPick } from './useChapterPick'
import './dossier.css'

interface EntryDossierProps {
  entryId: Id
  /** `full` in the canvas panel, its foot always in reach; `compact` in a floating card, where the foot scrolls with the rest. */
  layout: 'full' | 'compact'
  /** What clicking another entry (a link) does: inspect it, or pin its card. */
  onOpenEntry: (id: Id) => void
  /** The buttons at the top right (pop out, more, close). */
  tools: ReactNode
  /** A way back, above the name, after following a link here. */
  trail?: ReactNode
  /** Makes the header a handle to drag the card by. */
  grab?: Pick<HTMLAttributes<HTMLElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'>
}

/**
 * An entry's dossier: who or what it is, at a glance. Its art across the top,
 * which scrolls away; a header that stays put (face, name, kind and other
 * names); then, scrolling under it, the summary in
 * the manuscript's face, where it is in the book chapter by chapter, its
 * details as they stand at the chapter picked there, its links and the
 * research attached to it; and a foot with the companion.
 *
 * One component, two layouts: `full` in the canvas panel, `compact` in a
 * floating card. Everything edits in place, and every edit is undoable.
 */
export function EntryDossier({ entryId, ...rest }: EntryDossierProps) {
  const entry = useProjectStore((s) => s.project.codex[entryId])
  // Another entry starts afresh: at the top, following the chapter you're in.
  return entry ? <Dossier key={entry.id} entry={entry} {...rest} /> : null
}

function Dossier({ entry, layout, onOpenEntry, tools, trail, grab }: Omit<EntryDossierProps, 'entryId'> & { entry: CodexEntry }) {
  const view = useChapterPick(entry)
  const foot = <DossierFoot entry={entry} />
  const art = useProjectStore((s) => !!entry.art && !!s.project.images?.[entry.art])
  // Whether the header has reached the top and has the rest passing under it.
  const [stuck, setStuck] = useState(false)
  const head = useRef<HTMLElement>(null)
  return (
    <div className={['dossier', `dossier--${layout}`, `dossier-kind--${entry.kind}`, art && 'dossier--art', stuck && 'dossier--stuck'].filter(Boolean).join(' ')}>
      <div
        className="dossier-scroll"
        onScroll={(e) => {
          const box = e.currentTarget
          setStuck(box.scrollTop > 0 && !!head.current && head.current.getBoundingClientRect().top - box.getBoundingClientRect().top < 1)
        }}
      >
        <DossierHead entry={entry} layout={layout} tools={tools} trail={trail} grab={grab} art={art} headRef={head} />
        <div className="dossier-body">
          <Summary entry={entry} />
          <ChapterStrip entry={entry} view={view} />
          <DossierDetails entry={entry} view={view} />
          <DossierLinks entry={entry} asOf={view.asOf} onOpenEntry={onOpenEntry} />
          <AttachedResearch targetId={entry.id} name={entry.name} />
          {layout === 'compact' && foot}
        </div>
      </div>
      {layout === 'full' && foot}
    </div>
  )
}

/**
 * The buttons (and the way back) along the top, the art behind them, then the
 * face (click to set its picture), the name in the display face, and a quiet
 * line with its kind and other names. An image dropped on it becomes the art,
 * or the face if it lands there.
 */
function DossierHead({ entry, layout, tools, trail, grab, art, headRef }: Pick<EntryDossierProps, 'layout' | 'tools' | 'trail' | 'grab'> & { entry: CodexEntry; art: boolean; headRef: RefObject<HTMLElement | null> }) {
  const image = useProjectStore((s) => (entry.image ? s.project.images?.[entry.image] : undefined))
  const kinds = useProjectStore((s) => s.project.kinds)
  const info = kindInfo({ kinds }, entry.kind)
  const who = entryLabel({ kinds }, entry)
  const kindMenu = (): MenuEntry[] => [
    ...kindsOf({ kinds }).map((k): MenuEntry => ({ label: k.label, checked: k.id === entry.kind, icon: <span className={`kind-swatch kind-swatch--${k.id}`} />, onSelect: () => patchEntry(entry.id, { kind: k.id }) })),
    { kind: 'separator' },
    { label: 'New kind…', onSelect: () => useKindsStore.getState().show(entry.id) },
  ]

  const drop = (e: DragEvent) => {
    const file = e.dataTransfer.files[0]
    if (!file) return
    e.preventDefault()
    void ((e.target as Element).closest('.dossier-face') ? cardImageFromFile(entry.id, file) : artFromFile(entry.id, file))
  }

  return (
    <div className={grab ? 'dossier-top dossier-top--grab' : 'dossier-top'} {...grab} onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()} onDrop={drop}>
      <div className="dossier-bar">
        {trail && <div className="dossier-trail">{trail}</div>}
        {art ? (
          <button className="dossier-art-btn" aria-haspopup="menu" aria-label={`${who}'s art`} data-tip="Move, change or remove the art" onClick={(e) => openMenuBelow(e.currentTarget, artMenu(entry.id))}>
            Art
          </button>
        ) : (
          <button className="dossier-quiet dossier-art-btn" data-tip="A picture across the top (or drop one here)" onClick={() => void chooseArt(entry.id)}>
            + Add art
          </button>
        )}
        <div className="dossier-tools">{tools}</div>
      </div>
      {art && <EntryArt entry={entry} />}
      <header className="dossier-head" ref={headRef}>
        {art && <ArtSlice entry={entry} className="dossier-head-art" />}
        <button
          className="dossier-face"
          aria-label={image ? `Change ${who}'s picture` : `Add a picture for ${who}`}
          data-tip={image ? 'Change or remove the picture' : 'Add a picture (or drop one on the card)'}
          onClick={(e) => openMenuBelow(e.currentTarget, cardImageMenu(entry.id))}
        >
          {/* A picture is worth seeing; a letter needs less room. */}
          <CardFace kind={entry.kind} name={entry.name || '?'} image={image} size={!image ? 38 : layout === 'full' ? 56 : 48} />
        </button>
        <textarea
          className="field-bare dossier-bare dossier-name"
          rows={1}
          value={entry.name}
          placeholder="Name"
          aria-label="Name"
          spellCheck={false}
          // One name, however many lines it takes up: Enter is done.
          onChange={(e) => patchEntry(entry.id, { name: e.target.value.replace(/\s*\n\s*/g, ' ') })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
            e.preventDefault()
            e.currentTarget.blur()
          }}
        />
        <div className="dossier-line">
          <button className="dossier-quiet dossier-kind" aria-haspopup="menu" data-tip="Change what this is" onClick={(e) => openMenuBelow(e.currentTarget, kindMenu())}>
            {info.label}
          </button>
          <OtherNames entry={entry} />
        </div>
      </header>
    </div>
  )
}

/**
 * The entry's other names, as a line to type in ("Mi, the lantern-keeper").
 * Kept once it's left, or on Enter, so a half-typed name isn't looked for in
 * the story; Escape puts it back.
 */
function OtherNames({ entry }: { entry: CodexEntry }) {
  // What's being typed; null while it isn't.
  const [draft, setDraft] = useState<string | null>(null)
  const typed = useRef<string | null>(null)
  const change = (text: string | null) => {
    typed.current = text
    setDraft(text)
  }
  const keep = () => {
    if (typed.current === null) return
    const names = textToNames(typed.current)
    change(null)
    if (names.join('\n') !== entry.aliases.join('\n')) patchEntry(entry.id, { aliases: names })
  }
  // Another card opened while typing: what was typed still counts.
  const keepLast = useRef(keep)
  useEffect(() => {
    keepLast.current = keep
  })
  useEffect(() => () => keepLast.current(), [])

  return (
    <textarea
      className="field-bare dossier-bare dossier-also"
      rows={1}
      value={draft ?? namesToText(entry.aliases)}
      placeholder="also known as…"
      aria-label="Other names, with commas between them"
      data-tip="Nicknames, titles: wherever the story uses one, it counts as them"
      spellCheck={false}
      onChange={(e) => change(e.target.value.replace(/\n/g, ' '))}
      onBlur={keep}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return
        e.preventDefault()
        e.stopPropagation()
        if (e.key === 'Escape') change(null)
        e.currentTarget.blur()
      }}
    />
  )
}

/** The summary: prose about the story, so it's set in the manuscript's face, on the panel itself. */
function Summary({ entry }: { entry: CodexEntry }) {
  return (
    <textarea
      className="field-bare dossier-bare dossier-summary"
      rows={1}
      value={entry.summary}
      placeholder={entry.kind === 'character' ? 'Who they are, in a line or two.' : 'What this is, in a line or two.'}
      aria-label="Summary"
      onChange={(e) => patchEntry(entry.id, { summary: e.target.value })}
    />
  )
}

/** Asking the companion about the entry, and whether they always have it at hand. */
function DossierFoot({ entry }: { entry: CodexEntry }) {
  const companion = useActiveCompanion()
  const busy = useAiStore((s) => s.busy)
  const name = entry.name.trim()
  const ask = () => {
    const ws = useWorkspaceStore.getState()
    if (!ws.aiPanelOpen) ws.toggleAiPanel()
    // Naming them brings their card into what the companion sees.
    void useAiStore.getState().send(`What do we know about ${name}?`)
  }
  return (
    <footer className="dossier-foot">
      <button className="dossier-quiet" onClick={ask} disabled={busy || !name} aria-label={`Ask ${companion.name} about ${name || 'this'}`} data-tip={`Ask what the story says about ${name || 'them'}`}>
        Ask {companion.name}
      </button>
      <span data-tip={`${companion.name} is given this entry with everything you ask, not only when it comes up`}>
        <Switch label="Always share" checked={!!entry.pinned} onChange={(pinned) => patchEntry(entry.id, { pinned })} />
      </span>
    </footer>
  )
}
