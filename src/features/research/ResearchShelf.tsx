import { useState, type ClipboardEvent, type DragEvent, type KeyboardEvent } from 'react'
import { attachmentsOf, cleanUrl, linkSite, researchOf, shelfItems, type ResearchFilter } from '@/domain/research'
import type { Id, ResearchItem } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askText, EmptyState, Icon, openMenuBelow, Select, showMessage } from '@/ui'
import {
  addResearchItem,
  addResearchLink,
  attachResearchTo,
  chooseResearchImage,
  deleteResearch,
  detachResearchFrom,
  editResearch,
  openResearchLink,
  researchImageFromFile,
} from './researchActions'
import { useResearchStore } from './researchStore'
import { researchTargets, targetName } from './targets'
import './research.css'

/** The filter as a Select value: "all", "loose", or an entry's or chapter's id. */
const filterValue = (f: ResearchFilter) => (f.type === 'for' ? f.id : f.type)

/**
 * The research shelf, shown in place of the chapters: quotes, pictures and
 * links kept for the book, each attached to the entries and chapters it's
 * for. Pictures can be dropped or pasted onto it. Kept beside the codex, not
 * in it, and never sent to the companion.
 */
export function ResearchShelf() {
  const { filter, query, adding, close, setFilter, setQuery, setAdding } = useResearchStore()
  const project = useProjectStore((s) => s.project)
  const [dropping, setDropping] = useState(false)

  // A filter on something since deleted shows everything.
  const shownFilter: ResearchFilter = filter.type === 'for' && !targetName(project, filter.id) ? { type: 'all' } : filter
  const forId = shownFilter.type === 'for' ? shownFilter.id : null
  const items = shelfItems(project, shownFilter, query)
  const total = researchOf(project).length
  // New items are attached to what the shelf is showing.
  const attachTo = forId ? [forId] : []
  const targets = researchTargets(project)

  const addImages = (files: Iterable<File>) => {
    for (const file of files) if (file.type.startsWith('image/')) void researchImageFromFile(file, attachTo)
  }
  const onDrop = (e: DragEvent) => {
    setDropping(false)
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    addImages(e.dataTransfer.files)
  }
  const onPaste = (e: ClipboardEvent) => {
    // Typing fields paste text as usual; a picture pasted anywhere else goes on the shelf.
    if ((e.target as HTMLElement).closest('input, textarea')) return
    const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    addImages(files)
  }

  const empty =
    total === 0 ? (
      <EmptyState title="Nothing on the shelf yet" compact>
        Keep quotes, pictures and links here, and attach them to the characters, places and chapters they’re for. Drop or paste a picture to add it.
      </EmptyState>
    ) : query.trim() ? (
      <p className="research-empty muted">Nothing here mentions “{query.trim()}”.</p>
    ) : forId ? (
      <p className="research-empty muted">Nothing attached to {targetName(project, forId)} yet. What you add now is attached to it.</p>
    ) : (
      <p className="research-empty muted">Everything on the shelf is attached to something.</p>
    )

  return (
    <nav
      className={dropping ? 'research-panel research-panel--drop' : 'research-panel'}
      aria-label="Research"
      data-area="research"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.preventDefault()
          if (adding) setAdding(null)
          else close()
        }
      }}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        setDropping(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
      }}
      onDrop={onDrop}
      onPaste={onPaste}
    >
      <div className="binder-head">
        <span>Research</span>
        <button className="icon-btn" onClick={close} aria-label="Close Research" data-tip="Back to chapters" data-tip-keys="Esc">
          ×
        </button>
      </div>

      <div className="research-tools">
        <div className="research-add" role="group" aria-label="Add to the shelf">
          <button aria-pressed={adding === 'quote'} onClick={() => setAdding(adding === 'quote' ? null : 'quote')}>
            + Quote
          </button>
          <button aria-pressed={adding === 'link'} onClick={() => setAdding(adding === 'link' ? null : 'link')}>
            + Link
          </button>
          <button onClick={() => void chooseResearchImage(attachTo)} data-tip="Or drop or paste a picture onto the shelf">
            + Picture
          </button>
        </div>
        <div className="research-find">
          <Select
            value={filterValue(shownFilter)}
            options={[{ value: 'all', label: 'Everything' }, { value: 'loose', label: 'Not attached' }, ...targets]}
            onChange={(v) => setFilter(v === 'all' || v === 'loose' ? { type: v } : { type: 'for', id: v })}
            ariaLabel="Show research for"
            className="research-filter"
          />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Look for…" aria-label="Look for words in the research" />
        </div>
      </div>

      {adding === 'quote' && <QuoteForm attachTo={attachTo} onDone={() => setAdding(null)} />}
      {adding === 'link' && <LinkForm attachTo={attachTo} onDone={() => setAdding(null)} />}

      <div className="research-list-wrap">
        {items.length === 0 ? (
          empty
        ) : (
          <ul className="research-list" aria-label={forId ? `Research for ${targetName(project, forId)}` : 'Research'}>
            {items.map((item) => (
              <ResearchCard key={item.id} item={item} />
            ))}
          </ul>
        )}
      </div>
      {total > 0 && (
        <p className="research-count muted" role="status">
          {items.length === total ? `${total} on the shelf` : `${items.length} of ${total} shown`}
        </p>
      )}
    </nav>
  )
}

/** Ctrl+Enter (Cmd+Enter) sends a form from a multi-line field. */
const submitOnCtrlEnter = (submit: () => void) => (e: KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    submit()
  }
}

/** A new quote: the words, and where they're from. */
function QuoteForm({ attachTo, onDone }: { attachTo: Id[]; onDone: () => void }) {
  const [text, setText] = useState('')
  const [source, setSource] = useState('')
  const add = () => {
    if (!text.trim()) return
    addResearchItem({ kind: 'quote', text, source, attachedTo: attachTo })
    onDone()
  }
  return (
    <form
      className="research-form"
      aria-label="New quote"
      onSubmit={(e) => {
        e.preventDefault()
        add()
      }}
    >
      <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={submitOnCtrlEnter(add)} placeholder="The quote" aria-label="The quote" rows={3} />
      <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Where it’s from (optional)" aria-label="Where it’s from" />
      <div className="research-form-actions">
        <button type="button" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={!text.trim()}>
          Add quote
        </button>
      </div>
    </form>
  )
}

/** A new link: its address, and a title if the site's own name won't do. */
function LinkForm({ attachTo, onDone }: { attachTo: Id[]; onDone: () => void }) {
  const [address, setAddress] = useState('')
  const [title, setTitle] = useState('')
  const [tried, setTried] = useState(false)
  const bad = !!address.trim() && !cleanUrl(address)
  const add = () => {
    setTried(true)
    if (addResearchLink(address, title, attachTo)) onDone()
  }
  return (
    <form
      className="research-form"
      aria-label="New link"
      onSubmit={(e) => {
        e.preventDefault()
        add()
      }}
    >
      <input
        autoFocus
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Address, e.g. en.wikipedia.org/wiki/Lighthouse"
        aria-label="The link's address"
        aria-invalid={tried && bad}
        aria-describedby="research-link-note"
        spellCheck={false}
      />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" aria-label="The link's title" />
      {tried && bad && (
        <p id="research-link-note" className="research-problem" role="alert">
          That isn’t a web address. Links start with http:// or https://, or a site’s name such as example.com.
        </p>
      )}
      <div className="research-form-actions">
        <button type="button" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={!address.trim()}>
          Add link
        </button>
      </div>
    </form>
  )
}

/**
 * A field that edits an item's text in place: kept on leaving it (or Enter in
 * a one-line field), so an edit is one undo step and spaces typed at the end
 * survive until then.
 */
function ItemField({ value, onKeep, multiline, ...rest }: { value: string; onKeep: (v: string) => void; multiline?: boolean; placeholder: string; 'aria-label': string; className: string }) {
  const [draft, setDraft] = useState(value)
  // Changed from outside (undo, redo): show what it is now.
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setDraft(value)
  }
  const keep = () => {
    if (draft.trim() !== value) onKeep(draft)
    setDraft(draft.trim())
  }
  // Bare: skins leave it unboxed, so it reads as text until it's used.
  const className = `${rest.className} field-bare`
  if (multiline) {
    return <textarea {...rest} className={className} value={draft} rows={1} onChange={(e) => setDraft(e.target.value)} onBlur={keep} />
  }
  return (
    <input
      {...rest}
      className={className}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={keep}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          keep()
        }
      }}
    />
  )
}

/** One item on the shelf: its content, editable in place; what it's attached to; and its menu. */
function ResearchCard({ item }: { item: ResearchItem }) {
  const project = useProjectStore((s) => s.project)
  const image = item.image ? project.images?.[item.image] : undefined
  const attached = attachmentsOf(project, item)
  const offered = researchTargets(project).filter((t) => !attached.includes(t.value))

  const changeAddress = async () => {
    const next = await askText({ title: 'Change the address', label: 'Address', initial: item.url ?? '', confirmLabel: 'Change' })
    if (next === null) return
    const url = cleanUrl(next)
    if (!url) await showMessage({ title: 'Not a web address', message: `“${next.trim()}” isn’t one, so the link is as it was. Links start with http:// or https://, or a site’s name such as example.com.` })
    else if (url !== item.url) editResearch(item.id, { url })
  }
  const menu = () => [
    ...(item.kind === 'link' && item.url
      ? [
          { label: 'Open in your browser', onSelect: () => void openResearchLink(item.url!) },
          { label: 'Change the address…', onSelect: () => void changeAddress() },
          { kind: 'separator' as const },
        ]
      : []),
    { label: 'Remove from the shelf', danger: true, onSelect: () => deleteResearch(item.id) },
  ]

  return (
    <li className={`research-item research-item--${item.kind}`}>
      {item.kind === 'quote' && (
        <>
          <ItemField className="research-quote" multiline value={item.text} onKeep={(text) => editResearch(item.id, { text })} placeholder="The quote" aria-label="Quote" />
          <ItemField className="research-source" value={item.source ?? ''} onKeep={(source) => editResearch(item.id, { source })} placeholder="Where it’s from" aria-label="Where it’s from" />
        </>
      )}
      {item.kind === 'link' && item.url && (
        <>
          <button className="research-open" onClick={() => void openResearchLink(item.url!)} data-tip={`Open ${item.url} in your browser`}>
            <span className="research-site">{linkSite(item.url)}</span>
            <Icon name="popout" size={13} />
          </button>
          <ItemField className="research-title" value={item.text} onKeep={(text) => editResearch(item.id, { text })} placeholder="Title" aria-label="Link title" />
        </>
      )}
      {item.kind === 'image' && (
        <>
          {image ? <img className="research-image" src={image} alt={item.text || 'Research picture'} /> : <p className="muted">The picture is missing.</p>}
          <ItemField className="research-caption" value={item.text} onKeep={(text) => editResearch(item.id, { text })} placeholder="Caption" aria-label="Caption" />
        </>
      )}

      <div className="research-item-foot">
        <ul className="research-chips" aria-label="Attached to">
          {attached.map((id) => (
            <li key={id} className="research-chip">
              <button
                className="research-chip-name"
                onClick={() => openTarget(id)}
                aria-disabled={(!project.codex[id] && !project.chapters[id]) || undefined}
                data-tip={project.codex[id] ? 'Show on the canvas' : project.chapters[id] ? 'Open the chapter' : 'In another book of the series'}
              >
                {targetName(project, id)}
              </button>
              <button className="research-chip-off" onClick={() => detachResearchFrom(item.id, id)} aria-label={`Detach from ${targetName(project, id)}`} data-tip="Detach">
                ×
              </button>
            </li>
          ))}
        </ul>
        {offered.length > 0 && (
          <Select value="" placeholder="+ Attach" options={offered} onChange={(id) => attachResearchTo(item.id, id)} ariaLabel="Attach to an entry or chapter" className="research-attach" />
        )}
        <button className="icon-btn" aria-label={`More for this ${item.kind}`} data-tip="Open, change or remove" onClick={(e) => openMenuBelow(e.currentTarget, menu())}>
          ⋯
        </button>
      </div>
    </li>
  )
}

/** Go to an entry (its card, in the inspector) or open a chapter. */
function openTarget(id: Id) {
  const ws = useWorkspaceStore.getState()
  const { codex, chapters } = useProjectStore.getState().project
  if (codex[id]) {
    ws.showCanvas()
    ws.focusCard(id)
    ws.inspectEntry(id)
  } else if (chapters[id]) ws.openChapter(id)
  // Another book's chapter: nothing to open from here.
}
