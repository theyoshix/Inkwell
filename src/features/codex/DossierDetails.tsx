import { useRef, useState, type KeyboardEvent } from 'react'
import { kindInfo, kindPlural } from '@/domain/kinds'
import { chapterLabel } from '@/domain/series'
import type { CodexEntry, FactChange, Id } from '@/domain/types'
import { BornRow } from '@/features/calendar/BornRow'
import { useProjectStore } from '@/features/project/projectStore'
import { askText, openMenuBelow, SearchPick, type MenuEntry, type PickGroup } from '@/ui'
import { DossierFold } from './DossierFold'
import { detailIdeas } from './dossier'
import { patchEntry } from './entryActions'
import { changeAt, changeFrom, changesOf, entryAt, removeChange, renameField, setFactAt } from './facts'
import { chapterShort } from './strip'
import type { ChapterPick } from './useChapterPick'

/** A value cut to fit a menu. */
const brief = (value: string) => {
  const text = value.trim().replace(/\s+/g, ' ')
  return text.length > 32 ? `${text.slice(0, 31)}…` : text || '—'
}

/**
 * An entry's details, as they stand at the chapter picked on the strip above:
 * a name and a value to a row. Enter goes from one value to the next, and from
 * the last to a new detail, so a character can be filled in without the mouse.
 *
 * A detail can change from a chapter on (its name's menu, or the tag on the
 * value being typed when a chapter has been picked). Editing it where a change
 * holds edits that change; under the value is the chapter it holds since.
 */
export function DossierDetails({ entry, view }: { entry: CodexEntry; view: ChapterPick }) {
  const chapters = useProjectStore((s) => s.project.chapters)
  const chapterOrder = useProjectStore((s) => s.project.chapterOrder)
  const bookId = useProjectStore((s) => s.project.id)
  const series = useProjectStore((s) => s.project.series)
  const dated = useProjectStore((s) => !!s.project.calendar)
  const [adding, setAdding] = useState(false)
  const values = useRef(new Map<string, HTMLTextAreaElement>())
  // A detail just added: its value takes the cursor as soon as it's there.
  const fresh = useRef<string | null>(null)
  // The value the cursor was last in, at which chapter, and what it said when it got there.
  const [typing, setTyping] = useState<{ name: string; asOf: Id | null; was: string } | null>(null)

  // In a series the story runs on through the books: changes in earlier ones hold here.
  const order = { id: bookId, chapterOrder, chapters, series }
  const { asOf, chosen, pick } = view
  const rows = Object.entries(entryAt(entry, order, asOf).fields)
  const changes = changesOf(entry, order)
  const latest = () => useProjectStore.getState().project.codex[entry.id]
  /** What a value said before it was typed over here (at another chapter it says something else). */
  const wasHere = (name: string, now: string) => (typing?.name === name && typing.asOf === asOf ? typing.was : now)

  /** Put the cursor at the end of a detail's value. */
  const goTo = (name: string) => {
    const field = values.current.get(name)
    field?.focus()
    field?.setSelectionRange(field.value.length, field.value.length)
  }
  const add = (name: string) => {
    const now = latest()
    if (!now) return
    fresh.current = name
    patchEntry(entry.id, { fields: { ...now.fields, [name]: '' } })
  }
  /** Have a detail read differently from a chapter on, and put the cursor in it. */
  const changeAtChapter = (name: string, chapterId: Id) => {
    const now = latest()
    if (!now) return
    patchEntry(entry.id, { changes: changeFrom(now, order, name, chapterId).changes })
    if (chapterId !== asOf) pick(chapterId)
    goTo(name)
  }
  /**
   * The same from the value being typed in. Written over already: what's there
   * now is how it reads from here on, and before that it's as it was.
   */
  const fromHere = (name: string) => {
    const now = latest()
    if (!now || !asOf) return
    const text = entryAt(now, order, asOf).fields[name]
    const before = setFactAt(now, order, name, asOf, wasHere(name, text))
    const { fields, changes: kept } = setFactAt(changeFrom(before, order, name, asOf), order, name, asOf, text)
    patchEntry(entry.id, { fields, changes: kept })
    goTo(name)
  }
  const onKeyDown = (e: KeyboardEvent, name: string) => {
    // Shift+Enter is a new line, as in the chat. (Enter also ends a word being composed.)
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    const names = rows.map(([n]) => n)
    const next = names[names.indexOf(name) + 1]
    if (next === undefined) setAdding(true)
    else goTo(next)
  }

  /** What to offer for a new detail's name. */
  const find = (query: string): PickGroup[] => {
    const { project } = useProjectStore.getState()
    const ideas = detailIdeas(project, entry, query)
    const offer = (name: string) => ({ id: name, label: name, onPick: () => add(name) })
    const { existing, fresh: typed } = ideas
    return [
      { options: existing === null ? [] : [{ id: existing, label: existing, hint: 'already here', onPick: () => goTo(existing) }] },
      { options: ideas.usual.map(offer) },
      { heading: `On other ${kindPlural(kindInfo(project, entry.kind))}`, options: ideas.elsewhere.slice(0, 8).map(offer) },
      { options: typed === null ? [] : [{ ...offer(typed), label: `Add “${typed}”` }] },
    ]
  }

  /** A detail's menu: how it changes over the story, then renaming and removing it. */
  const menu = (name: string, owner: Element): MenuEntry[] => {
    const mine = changes.filter((c) => c.field === name)
    const now = changeAt(entry, order, name, asOf)
    const where = (c: FactChange) => chapterLabel(order, c.chapterId) ?? 'a chapter'
    const byChapter = () =>
      chapterOrder.flatMap((id, i): MenuEntry[] =>
        chapters[id] ? [{ label: chapterShort(i, chapters[id].title), disabled: mine.some((c) => c.chapterId === id), onSelect: () => changeAtChapter(name, id) }] : [],
      )
    return [
      ...(mine.length
        ? ([
            { kind: 'heading', label: 'Over the story' },
            { label: `Start · ${brief(entry.fields[name])}`, checked: !now, onSelect: () => pick(null) },
            // A change in another book of the series: shown, but its chapter can't be picked from here.
            ...mine.map((c) => ({ label: `${where(c)} · ${brief(c.value)}`, checked: now?.id === c.id, disabled: !chapters[c.chapterId], onSelect: () => pick(c.chapterId) })),
            { kind: 'separator' },
          ] satisfies MenuEntry[])
        : []),
      // At the chapter picked, unless it changes there already: then at any other.
      asOf && now?.chapterId !== asOf
        ? { label: `Changes from ${chapterLabel(order, asOf)}`, onSelect: () => changeAtChapter(name, asOf) }
        : { label: 'Changes from a chapter…', disabled: chapterOrder.length === 0, onSelect: () => openMenuBelow(owner, [{ kind: 'heading', label: `${name} changes from` }, ...byChapter()]) },
      ...(now
        ? [
            {
              label: `Remove the change from ${where(now)}`,
              onSelect: () => {
                const e = latest()
                if (e) patchEntry(entry.id, { changes: removeChange(e, now.id).changes })
              },
            },
          ]
        : []),
      { kind: 'separator' },
      {
        label: 'Rename…',
        onSelect: async () => {
          const to = await askText({ title: 'Rename detail', label: 'Name', initial: name, confirmLabel: 'Rename' })
          const e = latest()
          if (!to || !e || to === name || to in e.fields) return
          // Keeps the order and the detail's changes.
          const { fields, changes: kept } = renameField(e, name, to)
          patchEntry(entry.id, { fields, changes: kept })
        },
      },
      {
        label: 'Remove',
        danger: true,
        onSelect: () => {
          const e = latest()
          if (!e) return
          const { fields, changes: kept } = renameField(e, name, null)
          patchEntry(entry.id, { fields, changes: kept })
        },
      },
    ]
  }

  const at = asOf ? chapterOrder.indexOf(asOf) : -1
  return (
    <DossierFold
      label="Details"
      pref="cardDetails"
      says={
        <>
          {rows.length || 'none yet'}
          {/* Only worth saying once it can matter: until something changes they read the same anywhere. */}
          {(changes.length > 0 || chosen) && <span className="detail-asof">{at === -1 ? 'at the start' : `as of ch ${at + 1}`}</span>}
        </>
      }
    >
      {(rows.length > 0 || dated) && (
        <dl className="details">
          <BornRow entry={entry} asOf={asOf} />
          {rows.map(([name, value]) => {
            const now = changeAt(entry, order, name, asOf)
            return (
              <div key={name} className="detail">
                <dt>
                  <button className="dossier-quiet detail-name" aria-haspopup="menu" data-tip="Change it from a chapter on, rename or remove" onClick={(e) => openMenuBelow(e.currentTarget, menu(name, e.currentTarget))}>
                    {name}
                  </button>
                </dt>
                <dd>
                  <textarea
                    ref={(el) => {
                      if (!el) return void values.current.delete(name)
                      values.current.set(name, el)
                      if (fresh.current !== name) return
                      fresh.current = null
                      el.focus()
                    }}
                    className="field-bare dossier-bare"
                    value={value}
                    rows={1}
                    placeholder="—"
                    aria-label={now ? `${name}, from ${chapterLabel(order, now.chapterId)}` : name}
                    onFocus={() => setTyping({ name, asOf, was: value })}
                    onKeyDown={(e) => onKeyDown(e, name)}
                    onChange={(e) => {
                      const now = latest()
                      if (now) patchEntry(entry.id, setFactAt(now, order, name, asOf, e.target.value))
                    }}
                  />
                  {now && <Since change={now} asOf={asOf} order={chapterOrder} label={chapterLabel(order, now.chapterId)} pick={pick} />}
                  {/* Typing here while looking at a chapter on purpose: a way to say it's so from this chapter on, not all along. */}
                  {chosen && asOf && now?.chapterId !== asOf && (
                    <button
                      className="detail-turn"
                      data-tip={`Before ch ${at + 1} it stays as it ${wasHere(name, value) !== value ? 'was' : 'is'}`}
                      // Keeps the cursor in the value.
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => fromHere(name)}
                    >
                      {wasHere(name, value) !== value ? 'only' : 'change'} from ch {at + 1} on
                    </button>
                  )}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
      <SearchPick
        className="dossier-quiet dossier-add"
        label="+ Add a detail"
        tip="Anything: a scar, a debt, a favourite song"
        ariaLabel="Name of the new detail"
        placeholder="A role, a goal, a scar…"
        open={adding}
        onOpenChange={setAdding}
        find={find}
      />
    </DossierFold>
  )
}

/** Under a value that comes from a change: the chapter it holds since (click to look at it), or that it changes right here. */
function Since({ change, asOf, order, label, pick }: { change: FactChange; asOf: Id | null; order: Id[]; label: string | null; pick: ChapterPick['pick'] }) {
  if (change.chapterId === asOf) return <span className="detail-since detail-since--here">changes here</span>
  const at = order.indexOf(change.chapterId)
  // Another book of the series: named, but not a place to go from here.
  if (at === -1) return <span className="detail-since">since {label ?? 'an earlier book'}</span>
  return (
    <button className="dossier-quiet detail-since" data-tip={`Look at ${label ?? 'that chapter'}`} onClick={() => pick(change.chapterId)}>
      since ch {at + 1}
    </button>
  )
}
